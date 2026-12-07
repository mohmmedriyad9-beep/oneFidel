<?php

namespace App\Providers;

use App\Adapters\DemoGoogleWalletAdapter;
use App\Adapters\DemoOtpDriver;
use App\Contracts\OtpServiceInterface;
use App\Contracts\WalletProviderInterface;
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
        //
    }
}
