<?php

namespace Tests\Feature;

use App\Models\Merchant;
use App\Models\Stand;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CommercialOnboardingTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_allocates_stands_and_commercial_creates_one_pending_merchant_per_stand(): void
    {
        $admin = User::create(['name' => 'Admin', 'email' => 'admin-commercial@test.ma', 'password' => 'Password@123', 'role' => User::ROLE_SUPER_ADMIN, 'is_active' => true]);
        $existing = Stand::create(['stand_code' => 'OF-9301', 'status' => Stand::STATUS_AVAILABLE]);
        Sanctum::actingAs($admin, [User::ROLE_SUPER_ADMIN]);

        $created = $this->postJson('/api/v1/admin/commercials', [
            'name' => 'Commercial Test',
            'stand_ids' => [$existing->id], 'new_stand_count' => 1,
        ])->assertCreated()->assertJsonPath('data.name', 'Commercial Test');
        $commercialId = $created->json('data.id');
        $this->assertDatabaseHas('stands', ['id' => $existing->id, 'allocated_to_user_id' => $commercialId]);
        $this->assertNotEmpty($created->json('data.activation_url'));
        $commercialAccount = User::findOrFail($commercialId);
        $this->assertNull($commercialAccount->phone);
        $this->assertNull($commercialAccount->password);
        $this->assertNotEmpty($commercialAccount->onboarding_token);
        $this->assertDatabaseHas('stands', ['stand_code' => 'OF-9302', 'allocated_to_user_id' => $commercialId]);

        $commercial = User::findOrFail($commercialId);
        Sanctum::actingAs($commercial, [User::ROLE_COMMERCIAL]);
        $this->getJson('/api/v1/commercial/stands')->assertOk()->assertJsonCount(2, 'data');

        $response = $this->postJson('/api/v1/commercial/merchants', [
            'name' => 'Boutique Terrain', 'category' => 'clothing', 'city' => 'Rabat',
            'owner_name' => 'Propriétaire', 'phone' => '0611119301', 'stand_id' => $existing->id,
            'mode' => 'TAMPONS', 'tampons_target' => 8,
        ])->assertCreated()->assertJsonPath('data.status', Merchant::STATUS_PENDING_ACTIVATION);
        $merchantId = $response->json('data.id');
        $this->assertDatabaseHas('stands', ['id' => $existing->id, 'assigned_merchant_id' => $merchantId, 'allocated_to_user_id' => null]);
        $this->assertDatabaseHas('merchants', ['id' => $merchantId, 'onboarded_by_user_id' => $commercialId]);
        $this->assertSame(1, $commercial->fresh()->allocatedStands()->count());

        $owner = User::where('merchant_id', $merchantId)->where('role', User::ROLE_MERCHANT_OWNER)->firstOrFail();
        $activationToken = $owner->onboarding_token;
        $otpResponse = $this->postJson("/api/v1/auth/activate/{$activationToken}/send-otp", ['phone' => '0611119301'])->assertOk();
        $this->postJson("/api/v1/auth/activate/{$activationToken}/verify-otp", ['phone' => '0611119301', 'code' => $otpResponse->json('demo_code')])->assertOk();
        $this->postJson("/api/v1/auth/activate/{$activationToken}/complete", [
            'phone' => '0611119301', 'password' => 'Password@123', 'password_confirmation' => 'Password@123',
        ])->assertOk();
        $this->assertSame(Merchant::STATUS_ACTIVE, Merchant::findOrFail($merchantId)->status);

        $remainingStandId = $commercial->fresh()->allocatedStands()->value('id');
        $this->postJson('/api/v1/commercial/merchants', [
            'name' => 'Deuxième commerce', 'category' => 'cafe', 'city' => 'Rabat',
            'owner_name' => 'Autre propriétaire', 'stand_id' => $existing->id, 'mode' => 'TAMPONS', 'tampons_target' => 8,
        ])->assertUnprocessable()->assertJsonValidationErrors('stand_id');
        $this->assertNotNull($remainingStandId);
    }

    public function test_commercial_cannot_use_a_stand_allocated_to_another_person(): void
    {
        $commercial = User::create(['name' => 'Commercial', 'phone' => '0600009303', 'password' => 'Password@123', 'role' => User::ROLE_COMMERCIAL, 'is_active' => true]);
        $other = User::create(['name' => 'Other Commercial', 'phone' => '0600009304', 'password' => 'Password@123', 'role' => User::ROLE_COMMERCIAL, 'is_active' => true]);
        $stand = Stand::create(['stand_code' => 'OF-9303', 'status' => Stand::STATUS_AVAILABLE, 'allocated_to_user_id' => $other->id]);
        Sanctum::actingAs($commercial, [User::ROLE_COMMERCIAL]);

        $this->postJson('/api/v1/commercial/merchants', [
            'name' => 'Non autorisé', 'category' => 'cafe', 'city' => 'Fès',
            'owner_name' => 'Owner', 'stand_id' => $stand->id, 'mode' => 'TAMPONS', 'tampons_target' => 8,
        ])->assertUnprocessable()->assertJsonValidationErrors('stand_id');
        $this->assertDatabaseCount('merchants', 0);
    }
    public function test_commercial_can_renew_an_expired_activation_link_for_its_own_merchant(): void
    {
        $admin = User::create(['name' => 'Admin', 'email' => 'renew-admin@test.ma', 'password' => 'Password@123', 'role' => User::ROLE_SUPER_ADMIN, 'is_active' => true]);
        $stand = Stand::create(['stand_code' => 'OF-9310', 'status' => Stand::STATUS_AVAILABLE]);
        Sanctum::actingAs($admin, [User::ROLE_SUPER_ADMIN]);
        $created = $this->postJson('/api/v1/admin/commercials', [
            'name' => 'Renew Commercial', 'stand_ids' => [$stand->id],
        ])->assertCreated();
        $commercial = User::findOrFail($created->json('data.id'));
        Sanctum::actingAs($commercial, [User::ROLE_COMMERCIAL]);
        $merchantResponse = $this->postJson('/api/v1/commercial/merchants', [
            'name' => 'Renew Shop', 'category' => 'cafe', 'city' => 'Rabat', 'owner_name' => 'Owner',
            'stand_id' => $stand->id, 'mode' => 'TAMPONS', 'tampons_target' => 8,
        ])->assertCreated();
        $merchantId = $merchantResponse->json('data.id');
        $owner = User::where('merchant_id', $merchantId)->firstOrFail();
        $oldToken = $owner->onboarding_token;

        $this->travel(8)->days();
        $this->getJson("/api/v1/auth/activate/{$oldToken}")->assertStatus(410);
        $renewed = $this->postJson("/api/v1/commercial/merchants/{$merchantId}/activation-link")
            ->assertOk()->assertJsonPath('data.owner.activation_expired', false);
        $newUrl = $renewed->json('data.owner.activation_url');
        $this->assertNotEmpty($newUrl);
        $newToken = basename(parse_url($newUrl, PHP_URL_PATH));
        $this->getJson("/api/v1/auth/activate/{$newToken}")->assertOk();
        $this->assertNotSame($oldToken, $newToken);
    }

    public function test_commercial_activates_with_phone_and_otp_then_manages_profile_and_phone(): void
    {
        $admin = User::create(['name' => 'Admin', 'email' => 'activation-admin@test.ma', 'password' => 'Password@123', 'role' => User::ROLE_SUPER_ADMIN, 'is_active' => true]);
        $stand = Stand::create(['stand_code' => 'OF-9320', 'status' => Stand::STATUS_AVAILABLE]);
        Sanctum::actingAs($admin, [User::ROLE_SUPER_ADMIN]);
        $created = $this->postJson('/api/v1/admin/commercials', [
            'name' => 'Commercial Activé', 'stand_ids' => [$stand->id],
        ])->assertCreated();
        $commercial = User::findOrFail($created->json('data.id'));
        $this->assertNull($commercial->phone);
        $this->assertNull($commercial->password);
        $this->assertNotEmpty($commercial->onboarding_token);

        $token = $commercial->onboarding_token;
        $this->getJson("/api/v1/auth/activate/{$token}")->assertOk()->assertJsonPath('role', User::ROLE_COMMERCIAL)->assertJsonPath('merchant', null);
        $phone = '0611119320';
        $otp = $this->postJson("/api/v1/auth/activate/{$token}/send-otp", ['phone' => $phone])->assertOk()->json('demo_code');
        $this->postJson("/api/v1/auth/activate/{$token}/verify-otp", ['phone' => $phone, 'code' => $otp])->assertOk();
        $this->postJson("/api/v1/auth/activate/{$token}/complete", [
            'phone' => $phone, 'password' => 'Password@123', 'password_confirmation' => 'Password@123',
        ])->assertOk()->assertJsonPath('user.role', User::ROLE_COMMERCIAL);
        $commercial->refresh();
        $this->assertSame($phone, $commercial->phone);
        $this->assertNull($commercial->onboarding_token);

        Sanctum::actingAs($commercial, [User::ROLE_COMMERCIAL]);
        $this->getJson('/api/v1/commercial/settings/profile')->assertOk()->assertJsonPath('data.phone', $phone);
        $this->putJson('/api/v1/commercial/settings/profile', ['name' => 'Commercial Modifié', 'email' => 'commercial@gmail.com'])
            ->assertOk()->assertJsonPath('data.name', 'Commercial Modifié')->assertJsonPath('data.email', null);
        $commercial->refresh();
        $this->assertNull($commercial->email_verified_at);

        $emailCode = $this->postJson('/api/v1/commercial/settings/email/request-otp', ['email' => 'Commercial@Gmail.com'])
            ->assertOk()->assertJsonPath('is_demo', true)->json('demo_code');
        $this->postJson('/api/v1/commercial/settings/email/confirm-otp', [
            'email' => 'commercial@gmail.com', 'code' => $emailCode,
        ])->assertOk()->assertJsonPath('data.email', 'commercial@gmail.com');
        $this->assertNotNull($commercial->fresh()->email_verified_at);

        $newPhone = '0611119321';
        $newCode = $this->postJson('/api/v1/commercial/settings/phone/request-otp', ['phone' => $newPhone])->assertOk()->json('demo_code');
        $this->postJson('/api/v1/commercial/settings/phone/confirm-otp', ['phone' => $newPhone, 'code' => $newCode])
            ->assertOk()->assertJsonPath('data.phone', $newPhone);
        $this->assertSame($newPhone, $commercial->fresh()->phone);

        $this->postJson('/api/v1/auth/login', ['identifier' => 'commercial@gmail.com', 'password' => 'Password@123'])->assertOk();
    }

}
