<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class LoyaltyPass extends Model
{
    use HasFactory, SoftDeletes;

    public const STATUS_ACTIVE = 'active';
    public const STATUS_SUSPENDED = 'suspended';

    protected $fillable = [
        'merchant_id',
        'customer_id',
        'loyalty_program_id',
        'pass_code',
        'pass_token',
        'referral_code',
        'points_balance',
        'stamps_count',
        'completed_cycles_count',
        'google_wallet_object_id',
        'last_visit_at',
        'last_inactivity_notified_at',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'points_balance' => 'integer',
            'stamps_count' => 'integer',
            'completed_cycles_count' => 'integer',
            'last_visit_at' => 'datetime',
            'last_inactivity_notified_at' => 'datetime',
        ];
    }

    public function merchant(): BelongsTo
    {
        return $this->belongsTo(Merchant::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function loyaltyProgram(): BelongsTo
    {
        return $this->belongsTo(LoyaltyProgram::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    public function redemptions(): HasMany
    {
        return $this->hasMany(RewardRedemption::class);
    }

    public function sponsoredReferrals(): HasMany
    {
        return $this->hasMany(Referral::class, 'sponsor_pass_id');
    }

    public function referredRecord(): HasOne
    {
        return $this->hasOne(Referral::class, 'referred_pass_id');
    }

    public function canRedeemTamponFree(): bool
    {
        $program = $this->loyaltyProgram;

        return $program !== null
            && $program->mode === LoyaltyProgram::MODE_TAMPONS
            && $program->tampons_target !== null
            && $this->stamps_count >= $program->tampons_target;
    }
}
