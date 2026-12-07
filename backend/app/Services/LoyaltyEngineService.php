<?php

namespace App\Services;

use App\Contracts\WalletProviderInterface;
use App\Models\LoyaltyPass;
use App\Models\LoyaltyProgram;
use App\Models\Reward;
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
            'merchant.rewards' => fn ($q) => $q->where('is_active', true)->orderBy('points_required'),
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
        ?string $idempotencyKey = null
    ): array {
        return DB::transaction(function () use ($passCode, $actor, $amountDh, $idempotencyKey) {
            if ($idempotencyKey) {
                $existingTx = Transaction::where('merchant_id', $actor->merchant_id)
                    ->where('idempotency_key', $idempotencyKey)
                    ->first();

                if ($existingTx) {
                    $existingPass = LoyaltyPass::with(['customer', 'loyaltyProgram', 'merchant.rewards'])
                        ->findOrFail($existingTx->loyalty_pass_id);

                    return array_merge($this->formatPassState($existingPass), [
                        'idempotent_replay' => true,
                        'transaction_id' => $existingTx->id,
                    ]);
                }
            }

            /** @var LoyaltyPass $pass */
            $pass = LoyaltyPass::with(['customer', 'loyaltyProgram', 'merchant.rewards'])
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

            if ($program->mode === LoyaltyProgram::MODE_POINTS) {
                if ($amountDh === null || $amountDh <= 0) {
                    throw ValidationException::withMessages([
                        'amount_dh' => ['Le montant en DH est requis pour créditer des points.'],
                    ]);
                }

                $pointsEarned = $program->calculatePoints($amountDh);
                if ($pointsEarned <= 0) {
                    throw ValidationException::withMessages([
                        'amount_dh' => ["Montant insuffisant pour gagner des points (minimum {$program->points_dh_unit} DH)."],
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
                    'amount_dh' => $amountDh,
                    'points_delta' => $pointsEarned,
                    'stamps_delta' => 0,
                    'points_balance_after' => $pass->points_balance,
                    'stamps_count_after' => $pass->stamps_count,
                    'idempotency_key' => $idempotencyKey,
                ]);
            } else {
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
            ]);
        });
    }

    /**
     * Redeem a POINTS reward or confirm TAMPONS "Redeem Free Reward" (resetting stamps to 0).
     *
     * @return array<string, mixed>
     */
    public function redeemReward(
        string $passCode,
        User $actor,
        ?int $rewardId = null,
        ?string $idempotencyKey = null
    ): array {
        return DB::transaction(function () use ($passCode, $actor, $rewardId, $idempotencyKey) {
            if ($idempotencyKey) {
                $existingTx = Transaction::where('merchant_id', $actor->merchant_id)
                    ->where('idempotency_key', $idempotencyKey)
                    ->first();

                if ($existingTx) {
                    $existingPass = LoyaltyPass::with(['customer', 'loyaltyProgram', 'merchant.rewards'])
                        ->findOrFail($existingTx->loyalty_pass_id);

                    return array_merge($this->formatPassState($existingPass), [
                        'idempotent_replay' => true,
                        'transaction_id' => $existingTx->id,
                    ]);
                }
            }

            /** @var LoyaltyPass $pass */
            $pass = LoyaltyPass::with(['customer', 'loyaltyProgram', 'merchant.rewards'])
                ->where('merchant_id', $actor->merchant_id)
                ->where('pass_code', $passCode)
                ->lockForUpdate()
                ->firstOrFail();

            $program = $pass->loyaltyProgram;

            if ($program->mode === LoyaltyProgram::MODE_TAMPONS) {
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
            } else {
                if (!$rewardId) {
                    throw ValidationException::withMessages([
                        'reward_id' => ['Veuillez sélectionner une récompense à échanger.'],
                    ]);
                }

                $reward = Reward::where('merchant_id', $actor->merchant_id)
                    ->where('is_active', true)
                    ->findOrFail($rewardId);

                if ($pass->points_balance < $reward->points_required) {
                    throw ValidationException::withMessages([
                        'reward_id' => ["Solde insuffisant ({$pass->points_balance} pts sur {$reward->points_required} pts requis)."],
                    ]);
                }

                $pass->points_balance -= $reward->points_required;
                $pass->last_visit_at = now();
                $pass->save();

                $tx = Transaction::create([
                    'merchant_id' => $pass->merchant_id,
                    'loyalty_pass_id' => $pass->id,
                    'performed_by_user_id' => $actor->id,
                    'type' => Transaction::TYPE_REDEEM_POINTS,
                    'points_delta' => -$reward->points_required,
                    'stamps_delta' => 0,
                    'points_balance_after' => $pass->points_balance,
                    'stamps_count_after' => $pass->stamps_count,
                    'idempotency_key' => $idempotencyKey,
                    'metadata' => ['reward_id' => $reward->id, 'discount_dh' => $reward->discount_dh],
                ]);

                $redemption = RewardRedemption::create([
                    'merchant_id' => $pass->merchant_id,
                    'loyalty_pass_id' => $pass->id,
                    'reward_id' => $reward->id,
                    'transaction_id' => $tx->id,
                    'redeemed_by_user_id' => $actor->id,
                    'mode' => LoyaltyProgram::MODE_POINTS,
                    'points_spent' => $reward->points_required,
                    'discount_dh' => $reward->discount_dh,
                ]);
            }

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
            'completed_cycles_count' => $pass->completed_cycles_count,
            'can_redeem_free_reward' => $pass->canRedeemTamponFree(),
            'available_rewards' => $program->mode === LoyaltyProgram::MODE_POINTS
                ? $pass->merchant->rewards->map(fn ($r) => [
                    'id' => $r->id,
                    'title' => $r->title,
                    'points_required' => $r->points_required,
                    'discount_dh' => $r->discount_dh,
                    'eligible' => $pass->points_balance >= $r->points_required,
                ])->values()
                : [],
        ];
    }
}
