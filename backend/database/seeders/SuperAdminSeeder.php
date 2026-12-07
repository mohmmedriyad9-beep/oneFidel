<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    /**
     * Seed the initial SUPER_ADMIN account for local development.
     */
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@onefidel.com'],
            [
                'name' => 'OneFidel Super Admin',
                'password' => Hash::make('OneFidel@2026'),
                'role' => User::ROLE_SUPER_ADMIN,
                'merchant_id' => null,
                'is_active' => true,
            ]
        );
    }
}
