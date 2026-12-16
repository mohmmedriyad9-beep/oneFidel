<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Merchant extends Model
{
    use HasFactory, SoftDeletes;

    public const STATUS_ACTIVE = 'active';
    public const STATUS_INACTIVE = 'inactive';
    public const STATUS_SUSPENDED = 'suspended';

    protected $fillable = [
        'name',
        'slug',
        'category',
        'phone',
        'email',
        'address',
        'city',
        'logo_path',
        'google_review_url',
        'latitude',
        'longitude',
        'geofence_message',
        'work_start_time',
        'work_end_time',
        'status',
        'onboarded_by_user_id',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'decimal:7',
            'longitude' => 'decimal:7',
        ];
    }

    public function onboardedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'onboarded_by_user_id');
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function owner(): HasOne
    {
        return $this->hasOne(User::class)->where('role', User::ROLE_MERCHANT_OWNER);
    }

    public function staff(): HasMany
    {
        return $this->hasMany(User::class)
            ->where('role', User::ROLE_MERCHANT_STAFF)
            ->orderByDesc('id');
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    public function loyaltyProgram(): HasOne
    {
        return $this->hasOne(LoyaltyProgram::class);
    }

    public function stands(): HasMany
    {
        return $this->hasMany(Stand::class, 'assigned_merchant_id');
    }

    public function standAssignments(): HasMany
    {
        return $this->hasMany(StandAssignment::class);
    }

    public function loyaltyPasses(): HasMany
    {
        return $this->hasMany(LoyaltyPass::class);
    }

    public function rewards(): HasMany
    {
        return $this->hasMany(Reward::class);
    }

    public function notificationLogs(): HasMany
    {
        return $this->hasMany(NotificationLog::class);
    }

    public function isActive(): bool
    {
        return $this->status === self::STATUS_ACTIVE;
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

        // Overnight shift (e.g., 08:00 -> 02:00)
        return $now >= $start || $now <= $end;
    }

    public static function normalizeUrl(?string $url): ?string
    {
        if ($url === null) {
            return null;
        }

        $trimmed = trim($url);
        if ($trimmed === '') {
            return null;
        }

        return preg_match('#^https?://#i', $trimmed) ? $trimmed : "https://{$trimmed}";
    }
}
