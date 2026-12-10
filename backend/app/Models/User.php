<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    public const ROLE_SUPER_ADMIN = 'SUPER_ADMIN';
    public const ROLE_MERCHANT_OWNER = 'MERCHANT_OWNER';
    public const ROLE_MERCHANT_STAFF = 'MERCHANT_STAFF';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'phone',
        'email_verified_at',
        'password',
        'role',
        'merchant_id',
        'work_start_time',
        'work_end_time',
        'is_active',
        'onboarding_token',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
        'onboarding_token',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    public function merchant(): BelongsTo
    {
        return $this->belongsTo(Merchant::class);
    }

    public function isSuperAdmin(): bool
    {
        return $this->role === self::ROLE_SUPER_ADMIN;
    }

    public function isMerchantOwner(): bool
    {
        return $this->role === self::ROLE_MERCHANT_OWNER;
    }

    public function isStaff(): bool
    {
        return $this->role === self::ROLE_MERCHANT_STAFF;
    }

    public function isWithinWorkingHours(): bool
    {
        if (!$this->work_start_time || !$this->work_end_time) {
            return true;
        }

        $now = now()->format('H:i:s');
        $start = substr((string) $this->work_start_time, 0, 8);
        $end = substr((string) $this->work_end_time, 0, 8);

        if ($start <= $end) {
            return $now >= $start && $now <= $end;
        }

        return $now >= $start || $now <= $end;
    }
}
