<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NotificationLog extends Model
{
    use HasFactory;

    public const CHANNEL_BROADCAST = 'promotional_broadcast';
    public const CHANNEL_INACTIVITY = 'inactivity_reminder';
    public const CHANNEL_GEOLOCATION = 'geolocation';

    public const STATUS_PENDING = 'pending';
    public const STATUS_SENT = 'sent';
    public const STATUS_PARTIAL = 'partial';
    public const STATUS_FAILED = 'failed';

    protected $fillable = [
        'merchant_id',
        'sent_by_user_id',
        'channel',
        'message_body',
        'target_count',
        'sent_count',
        'status',
        'sent_at',
    ];

    protected function casts(): array
    {
        return [
            'target_count' => 'integer',
            'sent_count' => 'integer',
            'sent_at' => 'datetime',
        ];
    }

    public function merchant(): BelongsTo
    {
        return $this->belongsTo(Merchant::class);
    }

    public function sentBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sent_by_user_id');
    }
}
