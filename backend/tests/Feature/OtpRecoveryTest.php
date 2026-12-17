<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\LoyaltyPass;
use App\Models\LoyaltyProgram;
use App\Models\Merchant;
use App\Models\OtpVerification;
use App\Models\Stand;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class OtpRecoveryTest extends TestCase
{
    use RefreshDatabase;

    public function test_otp_recovery_enforces_max_attempts_and_returns_pass_token(): void
    {
        $merchant = Merchant::create([
            'name' => 'Salon Test',
            'slug' => 'salon-test',
            'category' => 'beauty_salon',
            'status' => Merchant::STATUS_ACTIVE,
        ]);

        $program = LoyaltyProgram::create([
            'merchant_id' => $merchant->id,
            'mode' => LoyaltyProgram::MODE_POINTS,
            'points_dh_unit' => 10,
            'points_per_unit' => 1,
            'is_active' => true,
        ]);

        Stand::create([
            'stand_code' => 'OF-7001',
            'status' => Stand::STATUS_ASSIGNED,
            'assigned_merchant_id' => $merchant->id,
            'assigned_at' => now(),
        ]);

        $customer = Customer::create([
            'full_name' => 'Salma',
            'phone' => '0655555555',
        ]);

        $passToken = Str::random(64);
        LoyaltyPass::create([
            'merchant_id' => $merchant->id,
            'customer_id' => $customer->id,
            'loyalty_program_id' => $program->id,
            'pass_code' => 'OF-P-SALMA01',
            'pass_token' => $passToken,
            'referral_code' => 'REF-SALMA1',
            'status' => LoyaltyPass::STATUS_ACTIVE,
        ]);

        $otpRes = $this->postJson('/api/v1/customer/otp/request', [
            'identifier' => '0655555555',
            'stand_code' => 'OF-7001',
        ])->assertOk();

        $code = $otpRes->json('demo_code');
        $storedOtp = OtpVerification::first();
        $this->assertNotSame($code, $storedOtp->code_hash);

        // Wrong code increments attempts
        $this->postJson('/api/v1/customer/otp/verify', [
            'identifier' => '0655555555',
            'stand_code' => 'OF-7001',
            'code' => '999999',
        ])->assertStatus(422);

        $this->assertSame(1, $storedOtp->fresh()->attempts);

        // Valid code returns pass_token
        $this->postJson('/api/v1/customer/otp/verify', [
            'identifier' => '0655555555',
            'stand_code' => 'OF-7001',
            'code' => $code,
        ])
            ->assertOk()
            ->assertJsonPath('pass_token', $passToken);
    }

    public function test_merchant_activation_requires_otp_verification_before_setting_password(): void
    {
        $merchant = Merchant::create([
            'name' => 'Activation Test',
            'slug' => 'activation-test',
            'category' => 'cafe',
            'status' => Merchant::STATUS_PENDING_ACTIVATION,
        ]);

        $activationToken = Str::random(64);
        $owner = User::create([
            'name' => 'Owner Test',
            'email' => null,
            'password' => null,
            'role' => User::ROLE_MERCHANT_OWNER,
            'merchant_id' => $merchant->id,
            'is_active' => true,
            'onboarding_token' => $activationToken,
        ]);

        $phone = '0612345678';
        $otpResponse = $this->postJson("/api/v1/auth/activate/{$activationToken}/send-otp", [
            'phone' => $phone,
        ])->assertOk();
        $code = $otpResponse->json('demo_code');

        $this->postJson("/api/v1/auth/activate/{$activationToken}/complete", [
            'phone' => $phone,
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ])->assertUnprocessable()->assertJsonValidationErrors('code');

        $this->assertNull($owner->fresh()->password);

        $this->postJson("/api/v1/auth/activate/{$activationToken}/verify-otp", [
            'phone' => $phone,
            'code' => '999999',
        ])->assertUnprocessable()->assertJsonValidationErrors('code');

        $this->postJson("/api/v1/auth/activate/{$activationToken}/verify-otp", [
            'phone' => $phone,
            'code' => $code,
        ])->assertOk()->assertJsonPath('verified', true);

        $verifiedOtp = OtpVerification::latest('id')->firstOrFail();
        $this->assertTrue($verifiedOtp->expires_at->isAfter(now()->addMinutes(9)));
        $this->travel(6)->minutes();

        $this->postJson("/api/v1/auth/activate/{$activationToken}/complete", [
            'phone' => $phone,
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ])->assertOk();

        $this->assertSame($phone, $owner->fresh()->phone);
        $this->assertTrue(Hash::check('Password@123', $owner->fresh()->password));
        $this->assertNull($owner->fresh()->onboarding_token);
        $this->assertSame(Merchant::STATUS_ACTIVE, $merchant->fresh()->status);
    }
}
