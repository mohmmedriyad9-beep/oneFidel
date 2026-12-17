<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StandResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $frontendUrl = rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/');
        return [
            'id' => $this->id,
            'stand_code' => $this->stand_code,
            'status' => $this->status,
            'qr_url' => "{$frontendUrl}/s/{$this->stand_code}",
            'assigned_merchant_id' => $this->assigned_merchant_id,
            'allocated_to_user_id' => $this->allocated_to_user_id,
            'allocated_to' => $this->whenLoaded('allocatedTo', fn () => $this->allocatedTo ? [
                'id' => $this->allocatedTo->id,
                'name' => $this->allocatedTo->name,
                'phone' => $this->allocatedTo->phone,
            ] : null),
            'assigned_at' => $this->assigned_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            'assigned_merchant' => $this->whenLoaded('assignedMerchant', function () {
                if (!$this->assignedMerchant) return null;
                return ['id' => $this->assignedMerchant->id, 'name' => $this->assignedMerchant->name,
                    'slug' => $this->assignedMerchant->slug, 'status' => $this->assignedMerchant->status];
            }),
        ];
    }
}
