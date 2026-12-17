<?php

use App\Http\Controllers\Api\V1\Admin\MerchantController;
use App\Http\Controllers\Api\V1\Admin\CommercialController;
use App\Http\Controllers\Api\V1\Commercial\MerchantController as CommercialMerchantController;
use App\Http\Controllers\Api\V1\Commercial\SettingsController as CommercialSettingsController;
use App\Http\Controllers\Api\V1\Admin\OverviewController;
use App\Http\Controllers\Api\V1\Admin\StandController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\Merchant\AnalyticsController;
use App\Http\Controllers\Api\V1\Merchant\CustomerController as MerchantCustomerController;
use App\Http\Controllers\Api\V1\Merchant\LoyaltyProgramController;
use App\Http\Controllers\Api\V1\Merchant\LocationSearchController;
use App\Http\Controllers\Api\V1\Merchant\MerchantSettingsController;
use App\Http\Controllers\Api\V1\Merchant\NotificationController;
use App\Http\Controllers\Api\V1\Merchant\ScannerController;
use App\Http\Controllers\Api\V1\Merchant\StaffController;
use App\Http\Controllers\Api\V1\Public\ActivationController;
use App\Http\Controllers\Api\V1\Public\CustomerPortalController;
use App\Http\Controllers\Api\V1\Public\StandController as PublicStandController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Health Check (Unversioned)
|--------------------------------------------------------------------------
*/
Route::get('/health', function () {
    try {
        DB::connection()->getPdo();
        $dbConnected = true;
    } catch (\Throwable $e) {
        $dbConnected = false;
    }

    return response()->json([
        'status' => 'ok',
        'app' => config('app.name'),
        'database' => [
            'driver' => config('database.default'),
            'connected' => $dbConnected,
        ],
    ]);
});

/*
|--------------------------------------------------------------------------
| API v1 — Security Boundaries
|--------------------------------------------------------------------------
*/
Route::prefix('v1')->group(function () {
    // 1. Public & Customer Routes (Zero-Login pass_token + OTP C1)
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::post('/auth/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1');
    Route::post('/auth/forgot-password/phone/request-otp', [AuthController::class, 'requestPasswordResetOtp'])->middleware('throttle:5,1');
    Route::post('/auth/forgot-password/phone/reset', [AuthController::class, 'resetPasswordWithPhoneOtp'])->middleware('throttle:10,1');
    Route::post('/auth/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:10,1');
    Route::get('/auth/verify-email/{user}/{hash}', [AuthController::class, 'verifyMerchantEmail'])
        ->middleware(['signed', 'throttle:10,1'])
        ->name('merchant.email.verify');
    Route::get('/auth/activate/{token}', [ActivationController::class, 'show']);
    Route::post('/auth/activate/{token}/send-otp', [ActivationController::class, 'sendOtp'])->middleware('throttle:5,1');
    Route::post('/auth/activate/{token}/verify-otp', [ActivationController::class, 'verifyOtp'])->middleware('throttle:10,1');
    Route::post('/auth/activate/{token}/complete', [ActivationController::class, 'complete'])->middleware('throttle:10,1');
    Route::get('/stands/{standCode}', [PublicStandController::class, 'show'])->middleware('throttle:public-read');
    Route::post('/stands/{standCode}/register', [PublicStandController::class, 'register'])->middleware('throttle:20,1');
    Route::post('/customer/otp/request', [CustomerPortalController::class, 'requestOtp'])->middleware('throttle:5,1');
    Route::post('/customer/otp/verify', [CustomerPortalController::class, 'verifyOtp'])->middleware('throttle:10,1');
    Route::get('/passes/{passToken}', [CustomerPortalController::class, 'showPass'])->middleware('throttle:public-read');
    Route::get('/passes/{passToken}/wallet-link', [CustomerPortalController::class, 'walletLink'])->middleware('throttle:public-read');

    // Protected Routes (Sanctum Bearer Token)
    Route::middleware(['auth:sanctum', 'throttle:api-authenticated'])->group(function () {
        // Common Auth
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);

        // 2. Merchant Scanner Boundary (MERCHANT_OWNER + MERCHANT_STAFF)
        Route::prefix('merchant/scan')->middleware('role:MERCHANT_OWNER,MERCHANT_STAFF')->group(function () {
            Route::post('/lookup', [ScannerController::class, 'lookup'])->middleware('throttle:scanner-lookup');
            Route::post('/credit', [ScannerController::class, 'credit'])->middleware('throttle:scanner-write');
            Route::post('/redeem', [ScannerController::class, 'redeem'])->middleware('throttle:scanner-write');
        });

        // 3. Merchant Owner Boundary (MERCHANT_OWNER only)
        Route::prefix('merchant')->middleware('role:MERCHANT_OWNER')->group(function () {
            Route::apiResource('/staff', StaffController::class)->except(['show']);
            Route::put('/working-hours', [StaffController::class, 'updateWorkingHours']);
            Route::get('/settings/profile', [MerchantSettingsController::class, 'show']);
            Route::post('/settings/profile', [MerchantSettingsController::class, 'update']);
            Route::put('/settings/password', [MerchantSettingsController::class, 'updatePassword']);
            Route::post('/settings/email/request-otp', [MerchantSettingsController::class, 'requestEmailOtp'])->middleware('throttle:5,1');
            Route::post('/settings/email/confirm-otp', [MerchantSettingsController::class, 'confirmEmailOtp'])->middleware('throttle:10,1');
            Route::post('/settings/phone/request-otp', [MerchantSettingsController::class, 'requestPhoneOtp'])->middleware('throttle:5,1');
            Route::post('/settings/phone/confirm-otp', [MerchantSettingsController::class, 'confirmPhoneOtp'])->middleware('throttle:10,1');
            Route::get('/loyalty-program', [LoyaltyProgramController::class, 'show']);
            Route::put('/loyalty-program', [LoyaltyProgramController::class, 'update']);
            Route::get('/customers', [MerchantCustomerController::class, 'index']);
            Route::get('/analytics', [AnalyticsController::class, 'index']);
            Route::get('/notifications/logs', [NotificationController::class, 'logs']);
            Route::get('/notifications/settings', [NotificationController::class, 'settings']);
            Route::put('/notifications/settings', [NotificationController::class, 'updateSettings']);
            Route::get('/notifications/location-search', LocationSearchController::class)->middleware('throttle:60,1');
            Route::post('/notifications/broadcast', [NotificationController::class, 'broadcast'])->middleware('throttle:merchant-broadcast');
        });

        // Commercial field team can onboard merchants using only their allocated stands.
        Route::prefix('commercial')->middleware('role:COMMERCIAL')->group(function () {
            Route::get('/settings/profile', [CommercialSettingsController::class, 'show']);
            Route::put('/settings/profile', [CommercialSettingsController::class, 'update']);
            Route::post('/settings/email/request-otp', [CommercialSettingsController::class, 'requestEmailOtp'])->middleware('throttle:5,1');
            Route::post('/settings/email/confirm-otp', [CommercialSettingsController::class, 'confirmEmailOtp'])->middleware('throttle:10,1');
            Route::put('/settings/password', [CommercialSettingsController::class, 'updatePassword']);
            Route::post('/settings/phone/request-otp', [CommercialSettingsController::class, 'requestPhoneOtp'])->middleware('throttle:5,1');
            Route::post('/settings/phone/confirm-otp', [CommercialSettingsController::class, 'confirmPhoneOtp'])->middleware('throttle:10,1');
            Route::get('/stands', [CommercialMerchantController::class, 'stands']);
            Route::get('/merchants', [CommercialMerchantController::class, 'index']);
            Route::post('/merchants', [CommercialMerchantController::class, 'store'])->middleware('throttle:commercial-onboarding');
            Route::post('/merchants/{merchant}/activation-link', [CommercialMerchantController::class, 'renewActivationLink']);
        });

        // 4. Super Admin Boundary (SUPER_ADMIN only)
        Route::prefix('admin')->middleware('role:SUPER_ADMIN')->group(function () {
            Route::get('/overview', [OverviewController::class, 'index']);
            Route::get('/stands', [StandController::class, 'index']);
            Route::post('/stands/batch', [StandController::class, 'storeBatch'])->middleware('throttle:admin-bulk-write');
            Route::patch('/stands/{stand}/assign', [StandController::class, 'assign']);
            Route::patch('/stands/{stand}/unassign', [StandController::class, 'unassign']);
            Route::apiResource('/merchants', MerchantController::class);
            Route::get('/commercials', [CommercialController::class, 'index']);
            Route::patch('/commercials/{commercial}/status', [CommercialController::class, 'updateStatus'])->middleware('throttle:admin-bulk-write');
            Route::post('/commercials', [CommercialController::class, 'store'])->middleware('throttle:admin-bulk-write');
            Route::post('/commercials/{commercial}/activation-link', [CommercialController::class, 'renewActivationLink']);
        });
    });
});
