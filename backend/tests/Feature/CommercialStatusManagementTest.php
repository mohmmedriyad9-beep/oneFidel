<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CommercialStatusManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_disable_and_reactivate_a_commercial_and_disable_revokes_sessions(): void
    {
        $admin = User::create([
            'name' => 'Super Admin',
            'email' => 'admin-commercial-status@test.ma',
            'password' => Hash::make('Password@123'),
            'role' => User::ROLE_SUPER_ADMIN,
            'is_active' => true,
        ]);
        $commercial = User::create([
            'name' => 'Commercial Test',
            'phone' => '0600009701',
            'password' => Hash::make('Password@123'),
            'role' => User::ROLE_COMMERCIAL,
            'is_active' => true,
        ]);
        $session = $commercial->createToken('commercial-session');
        Sanctum::actingAs($admin, [User::ROLE_SUPER_ADMIN]);

        $this->patchJson('/api/v1/admin/commercials/'.$commercial->id.'/status', ['is_active' => false])
            ->assertOk()
            ->assertJsonPath('data.is_active', false)
            ->assertJsonPath('data.activation_url', null);

        $this->assertFalse($commercial->fresh()->is_active);
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $session->accessToken->id]);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'commercial.deactivated',
            'entity_id' => $commercial->id,
        ]);

        $this->patchJson('/api/v1/admin/commercials/'.$commercial->id.'/status', ['is_active' => true])
            ->assertOk()
            ->assertJsonPath('data.is_active', true);

        $this->assertTrue($commercial->fresh()->is_active);
    }

    public function test_admin_cannot_change_a_non_commercial_user_through_commercial_route(): void
    {
        $admin = User::create([
            'name' => 'Super Admin',
            'email' => 'admin-commercial-role@test.ma',
            'password' => Hash::make('Password@123'),
            'role' => User::ROLE_SUPER_ADMIN,
            'is_active' => true,
        ]);
        $merchantOwner = User::create([
            'name' => 'Merchant Owner',
            'phone' => '0600009702',
            'password' => Hash::make('Password@123'),
            'role' => User::ROLE_MERCHANT_OWNER,
            'is_active' => true,
        ]);
        Sanctum::actingAs($admin, [User::ROLE_SUPER_ADMIN]);

        $this->patchJson('/api/v1/admin/commercials/'.$merchantOwner->id.'/status', ['is_active' => false])
            ->assertNotFound();

        $this->assertTrue($merchantOwner->fresh()->is_active);
    }
}
