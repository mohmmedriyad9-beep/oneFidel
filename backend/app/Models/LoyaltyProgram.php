<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LoyaltyProgram extends Model
{
    use HasFactory;

    public const MODE_POINTS = 'POINTS';
    public const MODE_TAMPONS = 'TAMPONS';

    protected $fillable = [
        'merchant_id',
        'mode',
        'points_dh_unit',
        'points_per_unit',
        'points_per_dh',
        'tampons_target',
        'tampon_reward_label',
        'referral_sponsor_reward',
        'referral_welcome_reward',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'points_dh_unit' => 'integer',
            'points_per_unit' => 'integer',
            'points_per_dh' => 'integer',
            'tampons_target' => 'integer',
            'referral_sponsor_reward' => 'integer',
            'referral_welcome_reward' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function merchant(): BelongsTo
    {
        return $this->belongsTo(Merchant::class);
    }

    public function loyaltyPasses(): HasMany
    {
        return $this->hasMany(LoyaltyPass::class);
    }

    /**
     * Calculate integer points for a purchase amount (no decimals).
     */
    public function calculatePoints(float $amountDh): int
    {
        if ($this->mode !== self::MODE_POINTS || !$this->points_dh_unit || $this->points_dh_unit <= 0) {
            return 0;
        }

        if ($amountDh <= 0 || !$this->points_per_unit || $this->points_per_unit <= 0) {
            return 0;
        }

        return (int) floor($amountDh / $this->points_dh_unit) * $this->points_per_unit;
    }
}
