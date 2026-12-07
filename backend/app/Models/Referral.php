<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Referral extends Model
{
    use HasFactory;

    public const STATUS_PENDING = 'pending_first_purchase';
    public const STATUS_REWARDED = 'rewarded';
    public const STATUS_REJECTED = 'rejected';

    protected $fillable = [
        'merchant_id',
        'sponsor_pass_id',
        'referred_pass_id',
        'status',
        'sponsor_reward_value',
        'welcome_reward_value',
        'qualifying_transaction_id',
        'rewarded_at',
    ];

    protected function casts(): array
    {
        return [
            'sponsor_reward_value' => 'integer',
            'welcome_reward_value' => 'integer',
            'rewarded_at' => 'datetime',
        ];
    }

    public function merchant(): BelongsTo
    {
        return $this->belongsTo(Merchant::class);
    }

    public function sponsorPass(): BelongsTo
    {
        return $this->belongsTo(LoyaltyPass::class, 'sponsor_pass_id');
    }

    public function referredPass(): BelongsTo
    {
        return $this->belongsTo(LoyaltyPass::class, 'referred_pass_id');
    }

    public function qualifyingTransaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class, 'qualifying_transaction_id');
    }
}
