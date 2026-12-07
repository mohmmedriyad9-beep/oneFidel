<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\LoyaltyPass;
use App\Models\LoyaltyProgram;
use App\Models\Merchant;
use App\Models\Referral;
use App\Models\Stand;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ReferralAndTamponsFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_referral_rewards_only_on_first_purchase_and_tampons_reset_on_redeem(): void
    {
        $merchant = Merchant::create([
            'name' => 'Barber Test',
            'slug' => 'barber-test',
            'category' => 'barbershop',
            'status' => Merchant::STATUS_ACTIVE,
        ]);

        $program = LoyaltyProgram::create([
            'merchant_id' => $merchant->id,
            'mode' => LoyaltyProgram::MODE_TAMPONS,
            'tampons_target' => 5,
            'tampon_reward_label' => 'Coupe gratuite',
            'referral_sponsor_reward' => 1,
            'referral_welcome_reward' => 1,
            'is_active' => true,
        ]);

        Stand::create([
            'stand_code' => 'OF-9001',
            'status' => Stand::STATUS_ASSIGNED,
            'assigned_merchant_id' => $merchant->id,
            'assigned_at' => now(),
        ]);

        $owner = User::create([
            'name' => 'Owner',
            'email' => 'owner@barber.ma',
            'password' => Hash::make('Password@123'),
            'role' => User::ROLE_MERCHANT_OWNER,
            'merchant_id' => $merchant->id,
            'is_active' => true,
        ]);

        $sponsorCustomer = Customer::create([
            'full_name' => 'Sponsor A',
            'phone' => '0611111111',
        ]);

        $sponsorPass = LoyaltyPass::create([
            'merchant_id' => $merchant->id,
            'customer_id' => $sponsorCustomer->id,
            'loyalty_program_id' => $program->id,
            'pass_code' => 'OF-P-SPONSOR1',
            'pass_token' => Str::random(64),
            'referral_code' => 'REF-SPONS1',
            'status' => LoyaltyPass::STATUS_ACTIVE,
        ]);

        // 1. Customer B registers via A's referral link -> 0 rewards on signup
        $registerRes = $this->postJson('/api/v1/stands/OF-9001/register', [
            'full_name' => 'Friend B',
            'phone' => '0622222222',
            'referral_code' => 'REF-SPONS1',
        ])->assertCreated();

        $friendPassCode = $registerRes->json('pass.pass_code');
        $this->assertSame(0, $registerRes->json('pass.stamps_count'));
        $this->assertDatabaseHas('referrals', [
            'sponsor_pass_id' => $sponsorPass->id,
            'status' => Referral::STATUS_PENDING,
        ]);

        // 2. First purchase credit -> grants A (+1) and B (+1 welcome +1 purchase = 2)
        Sanctum::actingAs($owner, [User::ROLE_MERCHANT_OWNER]);

        $this->postJson('/api/v1/merchant/scan/credit', [
            'pass_code' => $friendPassCode,
            'idempotency_key' => 'tx-first-purchase',
        ])
            ->assertOk()
            ->assertJsonPath('referral_rewarded', true)
            ->assertJsonPath('stamps_count', 2);

        // Idempotency replay must not double-credit
        $this->postJson('/api/v1/merchant/scan/credit', [
            'pass_code' => $friendPassCode,
            'idempotency_key' => 'tx-first-purchase',
        ])
            ->assertOk()
            ->assertJsonPath('idempotent_replay', true)
            ->assertJsonPath('stamps_count', 2);

        $this->assertSame(1, $sponsorPass->fresh()->stamps_count);

        // 3. Fill remaining tampons up to 5/5, then block extra credit until Redeem Free Reward
        foreach (['k3', 'k4', 'k5'] as $key) {
            $this->postJson('/api/v1/merchant/scan/credit', [
                'pass_code' => $friendPassCode,
                'idempotency_key' => $key,
            ])->assertOk();
        }

        $this->postJson('/api/v1/merchant/scan/credit', [
            'pass_code' => $friendPassCode,
            'idempotency_key' => 'k-over',
        ])->assertStatus(422);

        $this->postJson('/api/v1/merchant/scan/redeem', [
            'pass_code' => $friendPassCode,
            'idempotency_key' => 'redeem-1',
        ])
            ->assertOk()
            ->assertJsonPath('stamps_count', 0)
            ->assertJsonPath('completed_cycles_count', 1);
    }
}
