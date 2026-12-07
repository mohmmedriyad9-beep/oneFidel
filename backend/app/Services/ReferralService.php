<?php

namespace App\Services;

use App\Contracts\WalletProviderInterface;
use App\Models\LoyaltyPass;
use App\Models\LoyaltyProgram;
use App\Models\Referral;
use App\Models\Transaction;

class ReferralService
{
    public function __construct(
        private readonly WalletProviderInterface $walletProvider
    ) {}

    /**
     * Grant atomic sponsor & welcome rewards only upon the referred customer's first qualified purchase.
     * Must be executed inside an active database transaction.
     */
    public function processFirstPurchaseIfEligible(LoyaltyPass $referredPass, Transaction $qualifyingTransaction): ?Referral
    {
        $referral = Referral::where('referred_pass_id', $referredPass->id)
            ->where('status', Referral::STATUS_PENDING)
            ->lockForUpdate()
            ->first();

        if (!$referral) {
            return null;
        }

        $sponsorPass = LoyaltyPass::whereKey($referral->sponsor_pass_id)
            ->lockForUpdate()
            ->first();

        if (!$sponsorPass || $sponsorPass->customer_id === $referredPass->customer_id) {
            $referral->update(['status' => Referral::STATUS_REJECTED]);
            return null;
        }

        $program = $referredPass->loyaltyProgram;

        $this->applyReward(
            pass: $sponsorPass,
            program: $program,
            rewardValue: $referral->sponsor_reward_value,
            type: Transaction::TYPE_REFERRAL_SPONSOR,
            idempotencyKey: "ref_sponsor_{$referral->id}",
            referralId: $referral->id
        );

        $this->applyReward(
            pass: $referredPass,
            program: $program,
            rewardValue: $referral->welcome_reward_value,
            type: Transaction::TYPE_REFERRAL_WELCOME,
            idempotencyKey: "ref_welcome_{$referral->id}",
            referralId: $referral->id
        );

        $referral->update([
            'status' => Referral::STATUS_REWARDED,
            'qualifying_transaction_id' => $qualifyingTransaction->id,
            'rewarded_at' => now(),
        ]);

        $this->walletProvider->createOrUpdatePass($sponsorPass);
        $this->walletProvider->sendPassNotification(
            $sponsorPass,
            'Récompense de parrainage',
            "Félicitations ! Votre filleul a effectué son 1er achat. Votre carte a été créditée."
        );

        return $referral;
    }

    private function applyReward(
        LoyaltyPass $pass,
        LoyaltyProgram $program,
        int $rewardValue,
        string $type,
        string $idempotencyKey,
        int $referralId
    ): void {
        if ($rewardValue <= 0) {
            return;
        }

        $pointsDelta = 0;
        $stampsDelta = 0;

        if ($program->mode === LoyaltyProgram::MODE_POINTS) {
            $pointsDelta = $rewardValue;
            $pass->points_balance += $pointsDelta;
        } else {
            $target = $program->tampons_target ?? 8;
            $newStamps = min($target, $pass->stamps_count + $rewardValue);
            $stampsDelta = $newStamps - $pass->stamps_count;
            $pass->stamps_count = $newStamps;
        }

        $pass->save();

        Transaction::create([
            'merchant_id' => $pass->merchant_id,
            'loyalty_pass_id' => $pass->id,
            'performed_by_user_id' => null,
            'type' => $type,
            'points_delta' => $pointsDelta,
            'stamps_delta' => $stampsDelta,
            'points_balance_after' => $pass->points_balance,
            'stamps_count_after' => $pass->stamps_count,
            'idempotency_key' => $idempotencyKey,
            'metadata' => ['referral_id' => $referralId],
        ]);
    }
}
