<?php

namespace Tests\Feature;

use App\Models\Merchant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MerchantLogoUpdateTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_replace_a_merchants_logo(): void
    {
        Storage::fake('public');
        $oldLogoPath = UploadedFile::fake()->image('old-logo.png')->store('logos', 'public');
        $merchant = Merchant::create([
            'name' => 'Logo Test Shop',
            'slug' => 'logo-test-shop',
            'category' => 'cafe',
            'status' => Merchant::STATUS_ACTIVE,
            'logo_path' => $oldLogoPath,
        ]);
        $admin = User::create([
            'name' => 'Super Admin',
            'email' => 'admin-logo-test@test.ma',
            'password' => Hash::make('Password@123'),
            'role' => User::ROLE_SUPER_ADMIN,
            'is_active' => true,
        ]);
        Sanctum::actingAs($admin, [User::ROLE_SUPER_ADMIN]);

        $response = $this->post('/api/v1/admin/merchants/'.$merchant->id, [
            '_method' => 'PUT',
            'logo' => UploadedFile::fake()->image('new-logo.png'),
        ], ['Accept' => 'application/json']);

        $response->assertOk();
        $newLogoPath = $merchant->fresh()->logo_path;
        $this->assertNotSame($oldLogoPath, $newLogoPath);
        Storage::disk('public')->assertExists($newLogoPath);
        Storage::disk('public')->assertMissing($oldLogoPath);
    }

    public function test_updating_merchant_without_a_new_logo_keeps_current_logo(): void
    {
        Storage::fake('public');
        $logoPath = UploadedFile::fake()->image('current-logo.png')->store('logos', 'public');
        $merchant = Merchant::create([
            'name' => 'Keep Logo Shop',
            'slug' => 'keep-logo-shop',
            'category' => 'cafe',
            'status' => Merchant::STATUS_ACTIVE,
            'logo_path' => $logoPath,
        ]);
        $admin = User::create([
            'name' => 'Super Admin',
            'email' => 'admin-keep-logo@test.ma',
            'password' => Hash::make('Password@123'),
            'role' => User::ROLE_SUPER_ADMIN,
            'is_active' => true,
        ]);
        Sanctum::actingAs($admin, [User::ROLE_SUPER_ADMIN]);

        $this->putJson('/api/v1/admin/merchants/'.$merchant->id, ['name' => 'Renamed Shop'])
            ->assertOk();

        $this->assertSame($logoPath, $merchant->fresh()->logo_path);
        Storage::disk('public')->assertExists($logoPath);
    }
}
