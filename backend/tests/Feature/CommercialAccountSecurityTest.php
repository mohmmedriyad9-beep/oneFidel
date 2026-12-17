<?php

namespace Tests\Feature;

use App\Models\OtpVerification;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CommercialAccountSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_commercial_can_change_password_only_after_confirming_the_current_password(): void
    {
        $commercial = User::create([
            'name' => 'Commercial Test', 'phone' => '0600009401',
            'password' => Hash::make('Current@123'), 'role' => User::ROLE_COMMERCIAL, 'is_active' => true,
        ]);
        Sanctum::actingAs($commercial, [User::ROLE_COMMERCIAL]);

        $this->putJson('/api/v1/commercial/settings/password', [
            'current_password' => 'wrong-password', 'password' => 'NewPassword@123',
            'password_confirmation' => 'NewPassword@123',
        ])->assertUnprocessable()->assertJsonValidationErrors('current_password');

        $this->putJson('/api/v1/commercial/settings/password', [
            'current_password' => 'Current@123', 'password' => 'NewPassword@123',
            'password_confirmation' => 'NewPassword@123',
        ])->assertOk();

        $this->assertTrue(Hash::check('NewPassword@123', $commercial->fresh()->password));
        $this->postJson('/api/v1/auth/login', [
            'identifier' => $commercial->phone, 'password' => 'NewPassword@123',
        ])->assertOk();
    }

    public function test_commercial_can_recover_password_with_phone_otp_and_old_sessions_are_revoked(): void
    {
        $commercial = User::create([
            'name' => 'Commercial Recovery', 'phone' => '0600009402', 'email' => 'commercial.recovery@example.test',
            'email_verified_at' => now(), 'password' => Hash::make('Current@123'),
            'role' => User::ROLE_COMMERCIAL, 'is_active' => true,
        ]);
        $commercial->createToken('existing-session');

        $response = $this->postJson('/api/v1/auth/forgot-password/phone/request-otp', [
            'phone' => $commercial->phone,
        ])->assertOk()->assertJsonPath('is_demo', true);
        $code = $response->json('demo_code');
        $otp = OtpVerification::query()->where('user_id', $commercial->id)->whereNull('merchant_id')->firstOrFail();

        $this->postJson('/api/v1/auth/forgot-password/phone/reset', [
            'phone' => $commercial->phone, 'code' => $code,
            'password' => 'Recovered@123', 'password_confirmation' => 'Recovered@123',
        ])->assertOk();

        $this->assertTrue(Hash::check('Recovered@123', $commercial->fresh()->password));
        $this->assertSame(0, $commercial->tokens()->count());
        $this->assertNotNull($otp->fresh()->verified_at);
        $this->postJson('/api/v1/auth/login', [
            'identifier' => $commercial->phone, 'password' => 'Recovered@123',
        ])->assertOk();
        $this->postJson('/api/v1/auth/login', [
            'identifier' => $commercial->email, 'password' => 'Recovered@123',
        ])->assertOk();
    }
}
