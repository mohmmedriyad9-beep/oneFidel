<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Stand extends Model
{
    use HasFactory;

    public const STATUS_AVAILABLE = 'available';
    public const STATUS_ASSIGNED = 'assigned';
    public const STATUS_INACTIVE = 'inactive';

    protected $fillable = ['stand_code', 'status', 'assigned_merchant_id', 'allocated_to_user_id', 'assigned_at'];
    protected function casts(): array { return ['assigned_at' => 'datetime']; }
    public function assignedMerchant(): BelongsTo { return $this->belongsTo(Merchant::class, 'assigned_merchant_id'); }
    public function allocatedTo(): BelongsTo { return $this->belongsTo(User::class, 'allocated_to_user_id'); }
    public function assignments(): HasMany { return $this->hasMany(StandAssignment::class); }
    public function isAvailable(): bool { return $this->status === self::STATUS_AVAILABLE && $this->assigned_merchant_id === null; }
}
