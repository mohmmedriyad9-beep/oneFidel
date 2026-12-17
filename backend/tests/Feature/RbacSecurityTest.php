<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\LoyaltyPass;
use App\Models\LoyaltyProgram;
use App\Models\Merchant;
use App\Models\Stand;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RbacSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_caissier_can_access_scanner_but_is_blocked_from_owner_and_admin_routes(): void
    {
        $merchant = Merchant::create([
            'name' => 'Café Test',
            'slug' => 'cafe-test',
            'category' => 'cafe',
            'status' => Merchant::STATUS_ACTIVE,
        ]);

        $program = LoyaltyProgram::create([
            'merchant_id' => $merchant->id,
            'mode' => LoyaltyProgram::MODE_TAMPONS,
            'tampons_target' => 8,
            'is_active' => true,
        ]);

        $customer = Customer::create([
            'full_name' => 'Client Test',
            'phone' => '0600000001',
        ]);

        $pass = LoyaltyPass::create([
            'merchant_id' => $merchant->id,
            'customer_id' => $customer->id,
            'loyalty_program_id' => $program->id,
            'pass_code' => 'OF-P-TEST0001',
            'pass_token' => Str::random(64),
            'referral_code' => 'REF-TEST01',
            'status' => LoyaltyPass::STATUS_ACTIVE,
        ]);

        $staff = User::create([
            'name' => 'Caissier',
            'email' => 'caissier@test.ma',
            'password' => Hash::make('Password@123'),
            'role' => User::ROLE_MERCHANT_STAFF,
            'merchant_id' => $merchant->id,
            'is_active' => true,
        ]);

        Sanctum::actingAs($staff, [User::ROLE_MERCHANT_STAFF]);

        $this->postJson('/api/v1/merchant/scan/lookup', ['pass_code' => $pass->pass_code])
            ->assertOk()
            ->assertJsonPath('customer_name', 'Client Test');

        $this->getJson('/api/v1/merchant/analytics')->assertForbidden();
        $this->getJson('/api/v1/merchant/staff')->assertForbidden();
        $this->getJson('/api/v1/admin/stands')->assertForbidden();
    }

    public function test_merchant_cannot_be_assigned_a_second_stand_until_the_first_is_released(): void
    {
        $merchant = Merchant::create([
            'name' => 'Café Stand Limit',
            'slug' => 'cafe-stand-limit',
            'category' => 'cafe',
            'status' => Merchant::STATUS_ACTIVE,
        ]);

        $firstStand = Stand::create([
            'stand_code' => 'OF-9101',
            'status' => Stand::STATUS_AVAILABLE,
        ]);
        $secondStand = Stand::create([
            'stand_code' => 'OF-9102',
            'status' => Stand::STATUS_AVAILABLE,
        ]);

        $admin = User::create([
            'name' => 'Super Admin',
            'email' => 'admin-stand-limit@test.ma',
            'password' => Hash::make('Password@123'),
            'role' => User::ROLE_SUPER_ADMIN,
            'is_active' => true,
        ]);

        Sanctum::actingAs($admin, [User::ROLE_SUPER_ADMIN]);

        $this->patchJson("/api/v1/admin/stands/{$firstStand->id}/assign", [
            'merchant_id' => $merchant->id,
        ])->assertOk();

        $this->patchJson("/api/v1/admin/stands/{$secondStand->id}/assign", [
            'merchant_id' => $merchant->id,
        ])->assertUnprocessable()->assertJsonValidationErrors('merchant_id');

        $this->assertSame(1, Stand::where('assigned_merchant_id', $merchant->id)->count());

        $this->patchJson("/api/v1/admin/stands/{$firstStand->id}/unassign")
            ->assertOk();

        $this->patchJson("/api/v1/admin/stands/{$secondStand->id}/assign", [
            'merchant_id' => $merchant->id,
        ])->assertOk();

        $this->assertSame(1, Stand::where('assigned_merchant_id', $merchant->id)->count());
    }

    public function test_merchant_creation_uses_explicit_existing_or_new_stand_choice_and_reuses_released_stands(): void
    {
        $admin = User::create([
            'name' => 'Super Admin',
            'email' => 'admin-auto-stand@test.ma',
            'password' => Hash::make('Password@123'),
            'role' => User::ROLE_SUPER_ADMIN,
            'is_active' => true,
        ]);

        Sanctum::actingAs($admin, [User::ROLE_SUPER_ADMIN]);

        $availableStand = Stand::create([
            'stand_code' => 'OF-9200',
            'status' => Stand::STATUS_AVAILABLE,
        ]);
        $unusedStand = Stand::create([
            'stand_code' => 'OF-9201',
            'status' => Stand::STATUS_AVAILABLE,
        ]);

        $merchantData = [
            'category' => 'cafe',
            'owner_name' => 'Owner Test',
            'mode' => LoyaltyProgram::MODE_TAMPONS,
            'tampons_target' => 8,
        ];

        $this->postJson('/api/v1/admin/merchants', array_merge(
            $merchantData,
            ['name' => 'Merchant With Existing Stand']
        ))->assertUnprocessable()->assertJsonValidationErrors('stand_action');

        $firstResponse = $this->postJson('/api/v1/admin/merchants', array_merge(
            $merchantData,
            [
                'name' => 'Merchant With Existing Stand',
                'stand_action' => 'existing',
                'stand_id' => $availableStand->id,
            ]
        ))->assertCreated();
        $firstMerchantId = $firstResponse->json('data.id');

        $this->assertSame(Merchant::STATUS_PENDING_ACTIVATION, $firstResponse->json('data.status'));
        $this->assertTrue($firstResponse->json('data.owner.onboarding_pending'));

        $this->assertDatabaseHas('stands', [
            'id' => $availableStand->id,
            'status' => Stand::STATUS_ASSIGNED,
            'assigned_merchant_id' => $firstMerchantId,
        ]);

        $secondResponse = $this->postJson('/api/v1/admin/merchants', array_merge(
            $merchantData,
            [
                'name' => 'Merchant With New Stand',
                'stand_action' => 'new',
            ]
        ))->assertCreated();

        $this->assertDatabaseHas('stands', [
            'stand_code' => 'OF-9202',
            'status' => Stand::STATUS_ASSIGNED,
            'assigned_merchant_id' => $secondResponse->json('data.id'),
        ]);
        $this->assertSame(Stand::STATUS_AVAILABLE, $unusedStand->fresh()->status);

        $this->deleteJson("/api/v1/admin/merchants/{$firstMerchantId}")->assertOk();

        $thirdResponse = $this->postJson('/api/v1/admin/merchants', array_merge(
            $merchantData,
            [
                'name' => 'Merchant Reusing Released Stand',
                'stand_action' => 'existing',
                'stand_id' => $availableStand->id,
            ]
        ))->assertCreated();

        $this->assertDatabaseHas('stands', [
            'id' => $availableStand->id,
            'status' => Stand::STATUS_ASSIGNED,
            'assigned_merchant_id' => $thirdResponse->json('data.id'),
        ]);
    }
}
