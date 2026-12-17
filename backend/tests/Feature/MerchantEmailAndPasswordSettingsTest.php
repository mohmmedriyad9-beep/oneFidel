<?php

namespace Tests\Feature;

use App\Models\Merchant;
use App\Models\OtpVerification;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MerchantEmailAndPasswordSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_merchant_email_is_saved_only_after_a_valid_user_scoped_email_code(): void
    {
        config(['mail.default' => 'array']);
        [$merchant, $owner] = $this->createOwner();
        Sanctum::actingAs($owner, [User::ROLE_MERCHANT_OWNER]);

        $request = $this->postJson('/api/v1/merchant/settings/email/request-otp', [
            'email' => '  Shop.Owner@Example.com ',
        ])->assertOk()
            ->assertJsonPath('is_demo', true);

        $code = $request->json('demo_code');
        $this->assertSame(6, strlen($code));
        $this->assertNull($owner->fresh()->email);

        $otp = OtpVerification::query()->where('user_id', $owner->id)->where('identifier', 'shop.owner@example.com')->firstOrFail();
        $this->assertSame($merchant->id, $otp->merchant_id);
        $this->assertNotSame($code, $otp->code_hash);

        $this->postJson('/api/v1/merchant/settings/email/confirm-otp', [
            'email' => 'shop.owner@example.com',
            'code' => $code === '000000' ? '000001' : '000000',
        ])->assertUnprocessable()->assertJsonValidationErrors('code');
        $this->assertSame(1, $otp->fresh()->attempts);
        $this->assertNull($owner->fresh()->email);

        $verificationResponse = $this->postJson('/api/v1/merchant/settings/email/confirm-otp', [
            'email' => 'shop.owner@example.com',
            'code' => $code,
        ])->assertOk()
            ->assertJsonPath('data.owner.email', 'shop.owner@example.com');
        $this->assertNotEmpty($verificationResponse->json('data.owner.email_verified_at'));

        $this->assertSame('shop.owner@example.com', $owner->fresh()->email);
        $this->assertNotNull($owner->fresh()->email_verified_at);
        $this->assertNotNull($otp->fresh()->verified_at);
        $this->postJson('/api/v1/merchant/settings/email/confirm-otp', [
            'email' => 'shop.owner@example.com',
            'code' => $code,
        ])->assertUnprocessable();

        $this->postJson('/api/v1/auth/login', [
            'identifier' => 'shop.owner@example.com',
            'password' => 'Current@123',
        ])->assertOk();
    }

    public function test_merchant_can_change_password_after_confirming_the_current_password(): void
    {
        [$merchant, $owner] = $this->createOwner();
        Sanctum::actingAs($owner, [User::ROLE_MERCHANT_OWNER]);

        $this->putJson('/api/v1/merchant/settings/password', [
            'current_password' => 'wrong-password',
            'password' => 'NewPassword@123',
            'password_confirmation' => 'NewPassword@123',
        ])->assertUnprocessable()->assertJsonValidationErrors('current_password');

        $this->putJson('/api/v1/merchant/settings/password', [
            'current_password' => 'Current@123',
            'password' => 'NewPassword@123',
            'password_confirmation' => 'NewPassword@123',
        ])->assertOk()->assertJsonPath('message', 'Mot de passe mis à jour.');

        $this->assertTrue(Hash::check('NewPassword@123', $owner->fresh()->password));
        $this->postJson('/api/v1/auth/login', [
            'identifier' => $owner->phone,
            'password' => 'NewPassword@123',
        ])->assertOk();
    }

    public function test_profile_update_cannot_change_email_without_the_email_code(): void
    {
        [$merchant, $owner] = $this->createOwner();
        $owner->update(['email' => 'old@example.test', 'email_verified_at' => now()]);
        Sanctum::actingAs($owner, [User::ROLE_MERCHANT_OWNER]);

        $this->postJson('/api/v1/merchant/settings/profile', [
            'name' => $merchant->name,
            'category' => $merchant->category,
            'owner_name' => $owner->name,
            'email' => 'unverified@example.test',
        ])->assertOk();

        $this->assertSame('old@example.test', $owner->fresh()->email);
        $this->assertNotNull($owner->fresh()->email_verified_at);
    }

    public function test_merchant_without_email_can_reset_a_forgotten_password_with_phone_otp(): void
    {
        [$merchant, $owner] = $this->createOwner();
        $existingToken = $owner->createToken('existing-session')->plainTextToken;

        $request = $this->postJson('/api/v1/auth/forgot-password/phone/request-otp', [
            'phone' => $owner->phone,
        ])->assertOk()->assertJsonPath('is_demo', true);
        $code = $request->json('demo_code');

        $otp = OtpVerification::query()->where('user_id', $owner->id)->whereNull('merchant_id')->firstOrFail();
        $this->postJson('/api/v1/auth/forgot-password/phone/reset', [
            'phone' => $owner->phone,
            'code' => $code === '000000' ? '000001' : '000000',
            'password' => 'NewPassword@123',
            'password_confirmation' => 'NewPassword@123',
        ])->assertUnprocessable()->assertJsonValidationErrors('code');
        $this->assertSame(1, $otp->fresh()->attempts);

        $this->postJson('/api/v1/auth/forgot-password/phone/reset', [
            'phone' => $owner->phone,
            'code' => $code,
            'password' => 'NewPassword@123',
            'password_confirmation' => 'NewPassword@123',
        ])->assertOk();

        $this->assertTrue(Hash::check('NewPassword@123', $owner->fresh()->password));
        $this->assertSame(0, $owner->tokens()->count());
        $this->assertNotNull($otp->fresh()->verified_at);
        $this->assertNotEmpty($existingToken);
        $this->postJson('/api/v1/auth/login', [
            'identifier' => $owner->phone,
            'password' => 'NewPassword@123',
        ])->assertOk();
    }

    /** @return array{Merchant, User} */
    private function createOwner(): array
    {
        $merchant = Merchant::create([
            'name' => 'Café Test',
            'slug' => 'cafe-test-email-settings',
            'category' => 'cafe',
            'status' => Merchant::STATUS_ACTIVE,
        ]);
        $owner = User::create([
            'name' => 'Owner Test',
            'phone' => '0612345678',
            'password' => Hash::make('Current@123'),
            'role' => User::ROLE_MERCHANT_OWNER,
            'merchant_id' => $merchant->id,
            'is_active' => true,
        ]);

        return [$merchant, $owner];
    }
}
