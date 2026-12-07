<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Transaction extends Model
{
    use HasFactory;

    public const UPDATED_AT = null;

    public const TYPE_EARN_POINTS = 'earn_points';
    public const TYPE_EARN_TAMPON = 'earn_tampon';
    public const TYPE_REDEEM_POINTS = 'redeem_points';
    public const TYPE_REDEEM_TAMPON_FREE = 'redeem_tampon_free';
    public const TYPE_REFERRAL_SPONSOR = 'referral_sponsor';
    public const TYPE_REFERRAL_WELCOME = 'referral_welcome';
    public const TYPE_MANUAL_ADJUSTMENT = 'manual_adjustment';

    protected $fillable = [
        'merchant_id',
        'loyalty_pass_id',
        'performed_by_user_id',
        'type',
        'amount_dh',
        'points_delta',
        'stamps_delta',
        'points_balance_after',
        'stamps_count_after',
        'idempotency_key',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'amount_dh' => 'decimal:2',
            'points_delta' => 'integer',
            'stamps_delta' => 'integer',
            'points_balance_after' => 'integer',
            'stamps_count_after' => 'integer',
            'metadata' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function merchant(): BelongsTo
    {
        return $this->belongsTo(Merchant::class);
    }

    public function loyaltyPass(): BelongsTo
    {
        return $this->belongsTo(LoyaltyPass::class);
    }

    public function performedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'performed_by_user_id');
    }

    public function redemption(): HasOne
    {
        return $this->hasOne(RewardRedemption::class);
    }
}
