<?php

namespace App\Services;

use App\Models\LoyaltyPass;
use App\Models\Merchant;
use App\Models\Referral;
use App\Models\RewardRedemption;
use App\Models\Stand;
use App\Models\Transaction;

class AnalyticsService
{
    /**
     * Compute analytics strictly scoped to a single merchant.
     *
     * @return array<string, mixed>
     */
    public function getMerchantAnalytics(int $merchantId): array
    {
        $totalCustomers = LoyaltyPass::where('merchant_id', $merchantId)
            ->where('status', LoyaltyPass::STATUS_ACTIVE)
            ->count();

        $totalVisits = Transaction::where('merchant_id', $merchantId)
            ->whereIn('type', [Transaction::TYPE_EARN_POINTS, Transaction::TYPE_EARN_TAMPON])
            ->count();

        $totalRedemptions = RewardRedemption::where('merchant_id', $merchantId)->count();

        $pendingReferrals = Referral::where('merchant_id', $merchantId)
            ->where('status', Referral::STATUS_PENDING)
            ->count();

        $rewardedReferrals = Referral::where('merchant_id', $merchantId)
            ->where('status', Referral::STATUS_REWARDED)
            ->count();

        $birthdaysThisMonth = LoyaltyPass::where('merchant_id', $merchantId)
            ->where('status', LoyaltyPass::STATUS_ACTIVE)
            ->whereHas('customer', function ($q) {
                $q->whereMonth('date_of_birth', now()->month);
            })
            ->count();

        $inactive30Days = LoyaltyPass::where('merchant_id', $merchantId)
            ->where('status', LoyaltyPass::STATUS_ACTIVE)
            ->whereNotNull('last_visit_at')
            ->where('last_visit_at', '<=', now()->subDays(30))
            ->count();

        return [
            'total_customers' => $totalCustomers,
            'total_visits' => $totalVisits,
            'total_redemptions' => $totalRedemptions,
            'referrals' => [
                'pending' => $pendingReferrals,
                'rewarded' => $rewardedReferrals,
            ],
            'birthdays_this_month' => $birthdaysThisMonth,
            'inactive_30_days' => $inactive30Days,
        ];
    }

    /**
     * Compute global platform metrics for SUPER_ADMIN.
     *
     * @return array<string, mixed>
     */
    public function getGlobalOverview(): array
    {
        return [
            'merchants' => [
                'total' => Merchant::count(),
                'active' => Merchant::where('status', Merchant::STATUS_ACTIVE)->count(),
            ],
            'stands' => [
                'total' => Stand::count(),
                'available' => Stand::where('status', Stand::STATUS_AVAILABLE)->count(),
                'assigned' => Stand::where('status', Stand::STATUS_ASSIGNED)->count(),
                'inactive' => Stand::where('status', Stand::STATUS_INACTIVE)->count(),
            ],
            'total_passes' => LoyaltyPass::count(),
            'total_transactions' => Transaction::count(),
        ];
    }
}
