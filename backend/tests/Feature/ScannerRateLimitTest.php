<?php

namespace Tests\Feature;

use App\Models\Merchant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ScannerRateLimitTest extends TestCase
{
    use RefreshDatabase;

    public function test_scanner_lookup_is_limited_per_authenticated_user(): void
    {
        $merchant = Merchant::create([
            'name' => 'Rate Limit Shop',
            'slug' => 'rate-limit-shop',
            'category' => 'cafe',
            'status' => Merchant::STATUS_ACTIVE,
        ]);
        $owner = User::create([
            'name' => 'Rate Limit Owner',
            'phone' => '0600009501',
            'password' => Hash::make('Password@123'),
            'role' => User::ROLE_MERCHANT_OWNER,
            'merchant_id' => $merchant->id,
            'is_active' => true,
        ]);
        Sanctum::actingAs($owner, [User::ROLE_MERCHANT_OWNER]);

        for ($attempt = 0; $attempt < 60; $attempt++) {
            $this->postJson('/api/v1/merchant/scan/lookup', ['pass_code' => 'NOT-A-REAL-PASS'])
                ->assertNotFound();
        }

        $this->postJson('/api/v1/merchant/scan/lookup', ['pass_code' => 'NOT-A-REAL-PASS'])
            ->assertTooManyRequests();
    }
}