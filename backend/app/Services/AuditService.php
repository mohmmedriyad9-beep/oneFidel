<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

class AuditService
{
    /**
     * Record an immutable security/admin audit log entry.
     */
    public function log(
        ?User $actor,
        string $action,
        Model|string $entity,
        ?array $oldValues = null,
        ?array $newValues = null,
        ?int $merchantId = null,
        ?string $ipAddress = null
    ): AuditLog {
        $entityType = $entity instanceof Model ? $entity->getMorphClass() : $entity;
        $entityId = $entity instanceof Model ? $entity->getKey() : null;

        return AuditLog::create([
            'user_id' => $actor?->id,
            'merchant_id' => $merchantId ?? $actor?->merchant_id,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'old_values' => $oldValues,
            'new_values' => $newValues,
            'ip_address' => $ipAddress,
        ]);
    }
}
