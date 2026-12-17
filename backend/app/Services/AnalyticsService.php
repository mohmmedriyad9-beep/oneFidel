<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\LoyaltyPass;
use App\Models\Merchant;
use App\Models\Referral;
use App\Models\RewardRedemption;
use App\Models\Stand;
use App\Models\Transaction;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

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
    public function getGlobalOverview(string $period = '30d'): array
    {
        $now = now();
        [$start, $end] = match ($period) {
            'today' => [$now->copy()->startOfDay(), $now->copy()],
            '7d' => [$now->copy()->subDays(6)->startOfDay(), $now->copy()],
            'year' => [$now->copy()->startOfYear(), $now->copy()],
            default => [$now->copy()->subDays(29)->startOfDay(), $now->copy()],
        };

        $purchaseTypes = [Transaction::TYPE_EARN_POINTS, Transaction::TYPE_EARN_TAMPON];
        $bucketExpression = $this->overviewBucketExpression($period);
        $bucketPoints = $this->overviewBuckets($period, $start, $now);
        $normalizeBucket = static function ($value) use ($period): string {
            if ($period === 'today') {
                return str_pad((string) (int) $value, 2, '0', STR_PAD_LEFT);
            }

            $value = (string) $value;
            return $period === 'year' ? substr($value, 0, 7) : substr($value, 0, 10);
        };
        $rowsToMap = static function ($rows) use ($normalizeBucket): array {
            $map = [];
            foreach ($rows as $row) {
                $map[$normalizeBucket($row->bucket)] = (int) $row->total;
            }
            return $map;
        };

        $purchaseCountMap = $rowsToMap(Transaction::query()
            ->whereBetween('created_at', [$start, $end])
            ->whereIn('type', $purchaseTypes)
            ->selectRaw("{$bucketExpression} as bucket, COUNT(*) as total")
            ->groupByRaw($bucketExpression)
            ->get());
        $customerCountMap = $rowsToMap(Customer::query()
            ->whereBetween('created_at', [$start, $end])
            ->selectRaw("{$bucketExpression} as bucket, COUNT(*) as total")
            ->groupByRaw($bucketExpression)
            ->get());

        $activityTrend = [];
        foreach ($bucketPoints as $point) {
            $activityTrend[] = [
                'label' => $point['label'],
                'transactions' => $purchaseCountMap[$point['key']] ?? 0,
                'new_customers' => $customerCountMap[$point['key']] ?? 0,
            ];
        }

        $periodPurchases = Transaction::query()
            ->whereBetween('created_at', [$start, $end])
            ->whereIn('type', $purchaseTypes);
        $todayPurchases = Transaction::query()
            ->whereDate('created_at', $now->toDateString())
            ->whereIn('type', $purchaseTypes);
        $recentCustomerIds = LoyaltyPass::query()
            ->where('status', LoyaltyPass::STATUS_ACTIVE)
            ->whereHas('customer')
            ->whereNotNull('last_visit_at')
            ->where('last_visit_at', '>=', $now->copy()->subDays(30))
            ->distinct()
            ->count('customer_id');
        $redemptionsInPeriod = RewardRedemption::query()->whereBetween('created_at', [$start, $end]);

        $merchantActivity = Transaction::query()
            ->whereBetween('created_at', [$start, $end])
            ->whereIn('type', $purchaseTypes)
            ->selectRaw('merchant_id, COUNT(*) as transactions')
            ->groupBy('merchant_id')
            ->orderByDesc('transactions')
            ->limit(5)
            ->get();
        $topMerchantIds = $merchantActivity->pluck('merchant_id')->all();
        $newPassCounts = [];
        $merchantRedemptionCounts = [];
        if ($topMerchantIds !== []) {
            $newPassCounts = LoyaltyPass::query()
                ->whereIn('merchant_id', $topMerchantIds)
                ->whereBetween('created_at', [$start, $end])
                ->selectRaw('merchant_id, COUNT(*) as total')
                ->groupBy('merchant_id')
                ->pluck('total', 'merchant_id')
                ->all();
            $merchantRedemptionCounts = RewardRedemption::query()
                ->whereIn('merchant_id', $topMerchantIds)
                ->whereBetween('created_at', [$start, $end])
                ->selectRaw('merchant_id, COUNT(*) as total')
                ->groupBy('merchant_id')
                ->pluck('total', 'merchant_id')
                ->all();
        }
        $merchantRecords = Merchant::withTrashed()->whereIn('id', $topMerchantIds)->get()->keyBy('id');
        $topMerchants = [];
        foreach ($merchantActivity as $row) {
            $merchant = $merchantRecords->get($row->merchant_id);
            $topMerchants[] = [
                'id' => $merchant?->id ?? ('missing-' . $row->merchant_id),
                'name' => $merchant?->name ?? 'Commerçant indisponible',
                'city' => $merchant?->city,
                'transactions' => (int) $row->transactions,
                'new_passes' => (int) ($newPassCounts[$row->merchant_id] ?? 0),
                'rewards_redeemed' => (int) ($merchantRedemptionCounts[$row->merchant_id] ?? 0),
            ];
        }

        return [
            'period' => $period,
            'total_passes' => LoyaltyPass::count(),
            'total_transactions' => Transaction::count(),
            'merchants' => [
                'total' => Merchant::count(),
                'active' => Merchant::where('status', Merchant::STATUS_ACTIVE)->count(),
                'inactive' => Merchant::where('status', Merchant::STATUS_INACTIVE)->count(),
                'suspended' => Merchant::where('status', Merchant::STATUS_SUSPENDED)->count(),
                'pending_activation' => Merchant::where('status', Merchant::STATUS_PENDING_ACTIVATION)->count(),
            ],
            'clients' => [
                'total' => Customer::count(),
                'new_this_month' => Customer::whereBetween('created_at', [$now->copy()->startOfMonth(), $now->copy()->endOfMonth()])->count(),
                'active_last_30_days' => $recentCustomerIds,
            ],
            'transactions' => [
                'period' => $periodPurchases->count(),
                'today' => $todayPurchases->count(),
            ],
            'stands' => [
                'total' => Stand::count(),
                'available' => Stand::where('status', Stand::STATUS_AVAILABLE)->count(),
                'assigned' => Stand::where('status', Stand::STATUS_ASSIGNED)->count(),
                'inactive' => Stand::where('status', Stand::STATUS_INACTIVE)->count(),
            ],
            'loyalty' => [
                'points_earned' => (int) Transaction::query()->whereBetween('created_at', [$start, $end])->where('points_delta', '>', 0)->sum('points_delta'),
                'points_spent' => (int) $redemptionsInPeriod->sum('points_spent'),
                'stamps_earned' => (int) Transaction::query()->whereBetween('created_at', [$start, $end])->where('stamps_delta', '>', 0)->sum('stamps_delta'),
                'rewards_redeemed' => (int) $redemptionsInPeriod->count(),
            ],
            'activity_trend' => $activityTrend,
            'top_merchants' => $topMerchants,
        ];
    }

    private function overviewBucketExpression(string $period): string
    {
        if ($period !== 'today') {
            return 'DATE(created_at)';
        }

        return match (DB::connection()->getDriverName()) {
            'sqlite' => "CAST(strftime('%H', created_at) AS INTEGER)",
            'pgsql' => 'CAST(EXTRACT(HOUR FROM created_at) AS INTEGER)',
            default => 'HOUR(created_at)',
        };
    }

    /** @return list<array{key: string, label: string}> */
    private function overviewBuckets(string $period, Carbon $start, Carbon $now): array
    {
        if ($period === 'today') {
            $buckets = [];
            for ($hour = 0; $hour <= (int) $now->format('G'); $hour++) {
                $key = str_pad((string) $hour, 2, '0', STR_PAD_LEFT);
                $buckets[] = ['key' => $key, 'label' => $key . 'h'];
            }
            return $buckets;
        }

        if ($period === 'year') {
            $buckets = [];
            $month = $start->copy()->startOfYear();
            for ($index = 0; $index < 12; $index++) {
                $buckets[] = [
                    'key' => $month->format('Y-m'),
                    'label' => $month->locale('fr')->translatedFormat('M'),
                ];
                $month->addMonth();
            }
            return $buckets;
        }

        $days = $period === '7d' ? 7 : 30;
        $buckets = [];
        for ($index = 0; $index < $days; $index++) {
            $date = $start->copy()->addDays($index);
            $buckets[] = ['key' => $date->toDateString(), 'label' => $date->format('d/m')];
        }
        return $buckets;
    }
}
