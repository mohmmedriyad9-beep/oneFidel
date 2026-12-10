<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $frontendUrl = rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/');

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'role' => $this->role,
            'merchant_id' => $this->merchant_id,
            'work_start_time' => $this->work_start_time
                ? substr((string) $this->work_start_time, 0, 5)
                : null,
            'work_end_time' => $this->work_end_time
                ? substr((string) $this->work_end_time, 0, 5)
                : null,
            'is_active' => $this->is_active,
            'onboarding_pending' => $this->onboarding_token !== null,
            'activation_url' => $this->onboarding_token
                ? "{$frontendUrl}/activate/{$this->onboarding_token}"
                : null,
            'merchant' => $this->whenLoaded('merchant', function () {
                if (!$this->merchant) {
                    return null;
                }

                return [
                    'id' => $this->merchant->id,
                    'name' => $this->merchant->name,
                    'slug' => $this->merchant->slug,
                    'status' => $this->merchant->status,
                    'work_start_time' => $this->merchant->work_start_time
                        ? substr((string) $this->merchant->work_start_time, 0, 5)
                        : null,
                    'work_end_time' => $this->merchant->work_end_time
                        ? substr((string) $this->merchant->work_end_time, 0, 5)
                        : null,
                ];
            }),
        ];
    }
}
