<?php

namespace App\Providers;

use App\Adapters\DemoGoogleWalletAdapter;
use App\Adapters\DemoOtpDriver;
use App\Contracts\OtpServiceInterface;
use App\Contracts\WalletProviderInterface;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(WalletProviderInterface::class, DemoGoogleWalletAdapter::class);
        $this->app->bind(OtpServiceInterface::class, DemoOtpDriver::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('api-authenticated', function (Request $request): array {
            $userId = (string) ($request->user()?->getAuthIdentifier() ?? 'guest');
            $ip = $request->ip() ?: 'unknown';

            return [
                Limit::perMinute(300)->by('api-user:' . $userId),
                Limit::perMinute(1800)->by('api-ip:' . $ip),
            ];
        });

        RateLimiter::for('public-read', fn (Request $request): array => [
            Limit::perMinute(300)->by('public-read-ip:' . ($request->ip() ?: 'unknown')),
        ]);

        RateLimiter::for('scanner-lookup', function (Request $request): array {
            $userId = (string) ($request->user()?->getAuthIdentifier() ?? 'guest');
            $ip = $request->ip() ?: 'unknown';

            return [
                Limit::perMinute(60)->by('scanner-lookup-user:' . $userId),
                Limit::perMinute(300)->by('scanner-lookup-ip:' . $ip),
            ];
        });

        RateLimiter::for('scanner-write', function (Request $request): array {
            $userId = (string) ($request->user()?->getAuthIdentifier() ?? 'guest');
            $ip = $request->ip() ?: 'unknown';

            return [
                Limit::perMinute(30)->by('scanner-write-user:' . $userId),
                Limit::perMinute(180)->by('scanner-write-ip:' . $ip),
            ];
        });

        RateLimiter::for('merchant-broadcast', function (Request $request): array {
            $merchantId = (string) ($request->user()?->merchant_id ?? 'unknown');
            $ip = $request->ip() ?: 'unknown';

            return [
                Limit::perMinutes(10, 3)->by('merchant-broadcast:' . $merchantId),
                Limit::perMinutes(10, 10)->by('broadcast-ip:' . $ip),
            ];
        });

        RateLimiter::for('commercial-onboarding', function (Request $request): array {
            $userId = (string) ($request->user()?->getAuthIdentifier() ?? 'guest');
            $ip = $request->ip() ?: 'unknown';

            return [
                Limit::perMinutes(60, 15)->by('commercial-onboarding-user:' . $userId),
                Limit::perMinutes(60, 60)->by('commercial-onboarding-ip:' . $ip),
            ];
        });

        RateLimiter::for('admin-bulk-write', function (Request $request): array {
            $userId = (string) ($request->user()?->getAuthIdentifier() ?? 'guest');
            $ip = $request->ip() ?: 'unknown';

            return [
                Limit::perMinute(10)->by('admin-bulk-user:' . $userId),
                Limit::perMinute(60)->by('admin-bulk-ip:' . $ip),
            ];
        });
    }
}
