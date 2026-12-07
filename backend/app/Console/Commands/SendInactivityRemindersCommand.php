<?php

namespace App\Console\Commands;

use App\Services\NotificationService;
use Illuminate\Console\Command;

class SendInactivityRemindersCommand extends Command
{
    protected $signature = 'onefidel:send-inactivity-reminders';

    protected $description = 'Send 30-day inactivity reminders to eligible loyalty pass holders with cooldown';

    public function handle(NotificationService $notificationService): int
    {
        $count = $notificationService->sendInactivityReminders();
        $this->info("Inactivity reminders processed: {$count} pass(es) notified.");

        return self::SUCCESS;
    }
}
