<?php

namespace App\Services;

use App\Contracts\WalletProviderInterface;
use App\Models\LoyaltyPass;
use App\Models\LoyaltyProgram;
use App\Models\RewardRedemption;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class LoyaltyEngineService
{
    public function __construct(
        private readonly ReferralService $referralService,
        private readonly WalletProviderInterface $walletProvider
    ) {}

    /**
     * Look up a customer pass scoped strictly to the actor's merchant.
     *
     * @return array<string, mixed>
     */
    public function lookupPass(string $passCode, User $actor): array
    {
        $pass = LoyaltyPass::with([
            'customer',
            'loyaltyProgram',
        ])
            ->where('merchant_id', $actor->merchant_id)
            ->where('pass_code', $passCode)
            ->firstOrFail();

        return $this->formatPassState($pass);
    }

    /**
     * Credit points (from amount_dh) or 1 tampon on a customer pass.
     *
     * @return array<string, mixed>
     */
    public function creditPass(
        string $passCode,
        User $actor,
        ?float $amountDh = null,
        ?string $idempotencyKey = null,
        int $pointsToUse = 0
    ): array {
        return DB::transaction(function () use ($passCode, $actor, $amountDh, $idempotencyKey, $pointsToUse) {
            if ($idempotencyKey) {
                $existingTx = Transaction::where('merchant_id', $actor->merchant_id)
                    ->where('idempotency_key', $idempotencyKey)
                    ->first();

                if ($existingTx) {
                    $existingPass = LoyaltyPass::with(['customer', 'loyaltyProgram'])
                        ->findOrFail($existingTx->loyalty_pass_id);
                    $metadata = $existingTx->metadata ?? [];

                    return array_merge($this->formatPassState($existingPass), [
                        'idempotent_replay' => true,
                        'transaction_id' => $existingTx->id,
                        'points_earned' => (int) ($metadata['points_earned'] ?? $existingTx->points_delta),
                        'points_spent' => (int) ($metadata['points_spent'] ?? 0),
                        'discount_dh' => (float) ($metadata['discount_dh'] ?? 0),
                        'net_amount_dh' => (float) ($metadata['net_amount_dh'] ?? $existingTx->amount_dh ?? 0),
                    ]);
                }
            }

            /** @var LoyaltyPass $pass */
            $pass = LoyaltyPass::with(['customer', 'loyaltyProgram'])
                ->where('merchant_id', $actor->merchant_id)
                ->where('pass_code', $passCode)
                ->lockForUpdate()
                ->firstOrFail();

            if ($pass->status !== LoyaltyPass::STATUS_ACTIVE) {
                throw ValidationException::withMessages([
                    'pass_code' => ['Cette carte de fidélité est suspendue.'],
                ]);
            }

            $program = $pass->loyaltyProgram;
            $pointsToUse = max(0, $pointsToUse);
            $discountDh = 0.0;
            $pointsEarned = 0;
            $netAmountDh = $amountDh;
            $redemption = null;

            if ($program->mode === LoyaltyProgram::MODE_POINTS) {
                if ($amountDh === null || $amountDh <= 0) {
                    throw ValidationException::withMessages([
                        'amount_dh' => ['Le montant de l’achat en DH est requis.'],
                    ]);
                }

                if ($pointsToUse > 0 && $pointsToUse > $pass->points_balance) {
                    throw ValidationException::withMessages([
                        'points_to_use' => ["Solde insuffisant ({$pass->points_balance} points disponibles)."],
                    ]);
                }

                $pointsPerDh = max(1, (int) ($program->points_per_dh ?? 10));
                $discountDh = round($pointsToUse / $pointsPerDh, 2);
                if ($discountDh > $amountDh) {
                    throw ValidationException::withMessages([
                        'points_to_use' => ['La réduction ne peut pas dépasser le montant de l’achat.'],
                    ]);
                }

                $netAmountDh = round($amountDh - $discountDh, 2);
                $pointsEarned = $program->calculatePoints($netAmountDh);
                if ($pointsEarned <= 0 && $pointsToUse <= 0) {
                    throw ValidationException::withMessages([
                        'amount_dh' => ["Montant insuffisant pour gagner des points (minimum {$program->points_dh_unit} DH)."],
                    ]);
                }

                if ($pointsToUse > 0) {
                    $pass->points_balance -= $pointsToUse;
                    $pass->save();

                    $redemptionTx = Transaction::create([
                        'merchant_id' => $pass->merchant_id,
                        'loyalty_pass_id' => $pass->id,
                        'performed_by_user_id' => $actor->id,
                        'type' => Transaction::TYPE_REDEEM_POINTS,
                        'amount_dh' => null,
                        'points_delta' => -$pointsToUse,
                        'stamps_delta' => 0,
                        'points_balance_after' => $pass->points_balance,
                        'stamps_count_after' => $pass->stamps_count,
                        'idempotency_key' => $idempotencyKey ? substr($idempotencyKey, 0, 89) . ':r' . substr(sha1($idempotencyKey), 0, 8) : null,
                        'metadata' => [
                            'purchase_amount_dh' => $amountDh,
                            'discount_dh' => $discountDh,
                            'points_spent' => $pointsToUse,
                        ],
                    ]);

                    $redemption = RewardRedemption::create([
                        'merchant_id' => $pass->merchant_id,
                        'loyalty_pass_id' => $pass->id,
                        'reward_id' => null,
                        'transaction_id' => $redemptionTx->id,
                        'redeemed_by_user_id' => $actor->id,
                        'mode' => LoyaltyProgram::MODE_POINTS,
                        'points_spent' => $pointsToUse,
                        'discount_dh' => $discountDh,
                    ]);
                }

                $pass->points_balance += $pointsEarned;
                $pass->last_visit_at = now();
                $pass->save();

                $tx = Transaction::create([
                    'merchant_id' => $pass->merchant_id,
                    'loyalty_pass_id' => $pass->id,
                    'performed_by_user_id' => $actor->id,
                    'type' => Transaction::TYPE_EARN_POINTS,
                    'amount_dh' => $netAmountDh,
                    'points_delta' => $pointsEarned,
                    'stamps_delta' => 0,
                    'points_balance_after' => $pass->points_balance,
                    'stamps_count_after' => $pass->stamps_count,
                    'idempotency_key' => $idempotencyKey,
                    'metadata' => [
                        'gross_amount_dh' => $amountDh,
                        'net_amount_dh' => $netAmountDh,
                        'discount_dh' => $discountDh,
                        'points_spent' => $pointsToUse,
                        'points_earned' => $pointsEarned,
                    ],
                ]);
            } else {
                if ($pointsToUse > 0) {
                    throw ValidationException::withMessages([
                        'points_to_use' => ['L’utilisation des points est disponible uniquement avec le programme POINTS.'],
                    ]);
                }

                $target = $program->tampons_target ?? 8;
                if ($pass->stamps_count >= $target) {
                    throw ValidationException::withMessages([
                        'pass_code' => ["Carte complète ({$pass->stamps_count}/{$target}). Veuillez confirmer \"Redeem Free Reward\" avant d'ajouter un nouveau tampon."],
                    ]);
                }

                $pass->stamps_count += 1;
                $pass->last_visit_at = now();
                $pass->save();

                $tx = Transaction::create([
                    'merchant_id' => $pass->merchant_id,
                    'loyalty_pass_id' => $pass->id,
                    'performed_by_user_id' => $actor->id,
                    'type' => Transaction::TYPE_EARN_TAMPON,
                    'amount_dh' => $amountDh,
                    'points_delta' => 0,
                    'stamps_delta' => 1,
                    'points_balance_after' => $pass->points_balance,
                    'stamps_count_after' => $pass->stamps_count,
                    'idempotency_key' => $idempotencyKey,
                ]);
            }

            $referral = $this->referralService->processFirstPurchaseIfEligible($pass, $tx);
            $pass->refresh();

            $this->walletProvider->createOrUpdatePass($pass);

            return array_merge($this->formatPassState($pass), [
                'transaction_id' => $tx->id,
                'referral_rewarded' => $referral !== null,
                'points_earned' => $pointsEarned,
                'points_spent' => $pointsToUse,
                'discount_dh' => $discountDh,
                'net_amount_dh' => $netAmountDh,
                'redemption_id' => $redemption?->id,
            ]);
        });
    }

    /**
     * Confirm a TAMPONS reward (resetting stamps to 0). POINTS discounts are applied with a purchase.
     *
     * @return array<string, mixed>
     */
    public function redeemReward(
        string $passCode,
        User $actor,
        ?string $idempotencyKey = null
    ): array {
        return DB::transaction(function () use ($passCode, $actor, $idempotencyKey) {
            if ($idempotencyKey) {
                $existingTx = Transaction::where('merchant_id', $actor->merchant_id)
                    ->where('idempotency_key', $idempotencyKey)
                    ->first();

                if ($existingTx) {
                    $existingPass = LoyaltyPass::with(['customer', 'loyaltyProgram'])
                        ->findOrFail($existingTx->loyalty_pass_id);

                    return array_merge($this->formatPassState($existingPass), [
                        'idempotent_replay' => true,
                        'transaction_id' => $existingTx->id,
                    ]);
                }
            }

            /** @var LoyaltyPass $pass */
            $pass = LoyaltyPass::with(['customer', 'loyaltyProgram'])
                ->where('merchant_id', $actor->merchant_id)
                ->where('pass_code', $passCode)
                ->lockForUpdate()
                ->firstOrFail();

            $program = $pass->loyaltyProgram;

            if ($program->mode !== LoyaltyProgram::MODE_TAMPONS) {
                throw ValidationException::withMessages([
                    'points_to_use' => ['Les points se convertissent en réduction au moment de l’achat.'],
                ]);
            }

            if (!$pass->canRedeemTamponFree()) {
                throw ValidationException::withMessages([
                    'pass_code' => ['Le nombre de tampons requis n’est pas encore atteint.'],
                ]);
            }

            $previousStamps = $pass->stamps_count;
            $pass->stamps_count = 0;
            $pass->completed_cycles_count += 1;
            $pass->last_visit_at = now();
            $pass->save();

            $tx = Transaction::create([
                'merchant_id' => $pass->merchant_id,
                'loyalty_pass_id' => $pass->id,
                'performed_by_user_id' => $actor->id,
                'type' => Transaction::TYPE_REDEEM_TAMPON_FREE,
                'points_delta' => 0,
                'stamps_delta' => -$previousStamps,
                'points_balance_after' => $pass->points_balance,
                'stamps_count_after' => 0,
                'idempotency_key' => $idempotencyKey,
            ]);

            $redemption = RewardRedemption::create([
                'merchant_id' => $pass->merchant_id,
                'loyalty_pass_id' => $pass->id,
                'reward_id' => null,
                'transaction_id' => $tx->id,
                'redeemed_by_user_id' => $actor->id,
                'mode' => LoyaltyProgram::MODE_TAMPONS,
                'points_spent' => 0,
                'discount_dh' => null,
                'cycle_number' => $pass->completed_cycles_count,
            ]);

            $this->walletProvider->createOrUpdatePass($pass);

            return array_merge($this->formatPassState($pass), [
                'transaction_id' => $tx->id,
                'redemption_id' => $redemption->id,
            ]);
        });
    }

    /**
     * @return array<string, mixed>
     */
    private function formatPassState(LoyaltyPass $pass): array
    {
        $program = $pass->loyaltyProgram;

        return [
            'pass_code' => $pass->pass_code,
            'status' => $pass->status,
            'customer_name' => $pass->customer->full_name,
            'mode' => $program->mode,
            'points_balance' => $pass->points_balance,
            'stamps_count' => $pass->stamps_count,
            'tampons_target' => $program->tampons_target,
            'tampon_reward_label' => $program->tampon_reward_label,
            'points_per_dh' => $program->points_per_dh ?? 10,
            'completed_cycles_count' => $pass->completed_cycles_count,
            'can_redeem_free_reward' => $pass->canRedeemTamponFree(),
        ];
    }
}
