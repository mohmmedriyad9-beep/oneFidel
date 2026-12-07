<?php

namespace App\Services;

use App\Contracts\WalletProviderInterface;
use App\Models\LoyaltyPass;
use App\Models\Merchant;
use App\Models\NotificationLog;
use App\Models\User;

class NotificationService
{
    public function __construct(
        private readonly WalletProviderInterface $walletProvider
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateSettings(Merchant $merchant, array $data): Merchant
    {
        $merchant->update($data);

        return $merchant->fresh();
    }

    /**
     * Send a promotional broadcast to all active pass holders of a merchant.
     */
    public function sendBroadcast(Merchant $merchant, User $actor, string $messageBody): NotificationLog
    {
        $passes = LoyaltyPass::where('merchant_id', $merchant->id)
            ->where('status', LoyaltyPass::STATUS_ACTIVE)
            ->get();

        $targetCount = $passes->count();
        $sentCount = 0;

        foreach ($passes as $pass) {
            $result = $this->walletProvider->sendPassNotification(
                pass: $pass,
                header: $merchant->name,
                body: $messageBody
            );

            if ($result['sent']) {
                $sentCount++;
            }
        }

        $status = match (true) {
            $targetCount === 0 => NotificationLog::STATUS_SENT,
            $sentCount === $targetCount => NotificationLog::STATUS_SENT,
            $sentCount > 0 => NotificationLog::STATUS_PARTIAL,
            default => NotificationLog::STATUS_FAILED,
        };

        return NotificationLog::create([
            'merchant_id' => $merchant->id,
            'sent_by_user_id' => $actor->id,
            'channel' => NotificationLog::CHANNEL_BROADCAST,
            'message_body' => $messageBody,
            'target_count' => $targetCount,
            'sent_count' => $sentCount,
            'status' => $status,
            'sent_at' => now(),
        ]);
    }

    /**
     * Send 30-day inactivity reminders with a 30-day cooldown per pass.
     */
    public function sendInactivityReminders(): int
    {
        $cutoff = now()->subDays(30);

        $passes = LoyaltyPass::with('merchant')
            ->where('status', LoyaltyPass::STATUS_ACTIVE)
            ->whereNotNull('last_visit_at')
            ->where('last_visit_at', '<=', $cutoff)
            ->where(function ($q) use ($cutoff) {
                $q->whereNull('last_inactivity_notified_at')
                    ->orWhere('last_inactivity_notified_at', '<=', $cutoff);
            })
            ->whereHas('merchant', fn ($q) => $q->where('status', Merchant::STATUS_ACTIVE))
            ->get();

        $totalNotified = 0;

        foreach ($passes->groupBy('merchant_id') as $merchantId => $merchantPasses) {
            $merchant = $merchantPasses->first()->merchant;
            $message = "Vous nous manquez chez {$merchant->name} ! Passez nous voir pour profiter de vos avantages fidélité.";
            $sentCount = 0;

            foreach ($merchantPasses as $pass) {
                $result = $this->walletProvider->sendPassNotification(
                    pass: $pass,
                    header: $merchant->name,
                    body: $message
                );

                if ($result['sent']) {
                    $pass->update(['last_inactivity_notified_at' => now()]);
                    $sentCount++;
                    $totalNotified++;
                }
            }

            NotificationLog::create([
                'merchant_id' => $merchantId,
                'sent_by_user_id' => null,
                'channel' => NotificationLog::CHANNEL_INACTIVITY,
                'message_body' => $message,
                'target_count' => $merchantPasses->count(),
                'sent_count' => $sentCount,
                'status' => $sentCount > 0 ? NotificationLog::STATUS_SENT : NotificationLog::STATUS_FAILED,
                'sent_at' => now(),
            ]);
        }

        return $totalNotified;
    }
}
