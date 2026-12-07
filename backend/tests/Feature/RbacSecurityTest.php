<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\LoyaltyPass;
use App\Models\LoyaltyProgram;
use App\Models\Merchant;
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
}
