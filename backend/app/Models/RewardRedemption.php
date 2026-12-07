<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RewardRedemption extends Model
{
    use HasFactory;

    public const UPDATED_AT = null;

    protected $fillable = [
        'merchant_id',
        'loyalty_pass_id',
        'reward_id',
        'transaction_id',
        'redeemed_by_user_id',
        'mode',
        'points_spent',
        'discount_dh',
        'cycle_number',
    ];

    protected function casts(): array
    {
        return [
            'points_spent' => 'integer',
            'discount_dh' => 'decimal:2',
            'cycle_number' => 'integer',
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

    public function reward(): BelongsTo
    {
        return $this->belongsTo(Reward::class);
    }

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }

    public function redeemedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'redeemed_by_user_id');
    }
}
