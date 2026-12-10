<?php

namespace App\Http\Controllers\Api\V1\Merchant;

use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Merchant\StoreStaffRequest;
use App\Http\Resources\V1\UserResource;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class StaffController extends Controller
{
    public function __construct(
        private readonly AuditService $auditService
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $staff = User::where('merchant_id', $request->user()->merchant_id)
            ->where('role', User::ROLE_MERCHANT_STAFF)
            ->orderByDesc('id')
            ->get();

        return UserResource::collection($staff);
    }

    public function store(StoreStaffRequest $request): JsonResponse
    {
        $owner = $request->user();
        $validated = $request->validated();

        $staff = DB::transaction(function () use ($owner, $validated) {
            $staff = User::create([
                'name' => $validated['name'],
                'email' => null,
                'phone' => null,
                'password' => null,
                'role' => User::ROLE_MERCHANT_STAFF,
                'merchant_id' => $owner->merchant_id,
                'work_start_time' => $validated['work_start_time'] ?? null,
                'work_end_time' => $validated['work_end_time'] ?? null,
                'is_active' => true,
                'onboarding_token' => Str::random(64),
            ]);

            // Keep the shop hours as the default for the next cashier form.
            $owner->merchant()->update([
                'work_start_time' => $validated['work_start_time'] ?? null,
                'work_end_time' => $validated['work_end_time'] ?? null,
            ]);

            return $staff;
        });

        $this->auditService->log(
            actor: $owner,
            action: 'staff.created',
            entity: $staff,
            newValues: ['name' => $staff->name],
            ipAddress: $request->ip()
        );

        return response()->json([
            'message' => 'Caissier créé ! Envoyez-lui le lien d’activation.',
            'data' => new UserResource($staff),
        ], 201);
    }

    public function update(Request $request, User $staff): UserResource
    {
        $owner = $request->user();
        $this->ensureStaffBelongsToMerchant($staff, $owner->merchant_id);

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:150'],
            'is_active' => ['sometimes', 'boolean'],
            'work_start_time' => ['sometimes', 'nullable', 'date_format:H:i', 'required_with:work_end_time'],
            'work_end_time' => ['sometimes', 'nullable', 'date_format:H:i', 'required_with:work_start_time'],
            'password' => ['sometimes', 'string', 'min:8', 'max:100'],
        ]);

        if (isset($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        }

        $oldValues = $staff->only(['name', 'is_active', 'work_start_time', 'work_end_time']);
        $staff->update($validated);

        if (!$staff->is_active) {
            $staff->tokens()->delete();
        }

        $this->auditService->log(
            actor: $owner,
            action: 'staff.updated',
            entity: $staff,
            oldValues: $oldValues,
            newValues: $staff->only(['name', 'is_active', 'work_start_time', 'work_end_time']),
            ipAddress: $request->ip()
        );

        return new UserResource($staff);
    }

    public function destroy(Request $request, User $staff): JsonResponse
    {
        $owner = $request->user();
        $this->ensureStaffBelongsToMerchant($staff, $owner->merchant_id);

        $staff->tokens()->delete();
        $staff->update(['is_active' => false, 'onboarding_token' => null]);
        $staff->delete();

        $this->auditService->log(
            actor: $owner,
            action: 'staff.deleted',
            entity: $staff,
            oldValues: ['name' => $staff->name, 'phone' => $staff->phone],
            ipAddress: $request->ip()
        );

        return response()->json([
            'message' => 'Compte caissier supprimé.',
        ]);
    }

    public function updateWorkingHours(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'work_start_time' => ['nullable', 'date_format:H:i'],
            'work_end_time' => ['nullable', 'date_format:H:i', 'required_with:work_start_time'],
        ]);

        $merchant = $request->user()->merchant;
        $merchant->update([
            'work_start_time' => $validated['work_start_time'] ?? null,
            'work_end_time' => $validated['work_end_time'] ?? null,
        ]);

        return response()->json([
            'message' => 'Horaires de travail mis à jour.',
            'data' => [
                'work_start_time' => $merchant->work_start_time,
                'work_end_time' => $merchant->work_end_time,
            ],
        ]);
    }

    private function ensureStaffBelongsToMerchant(User $staff, ?int $merchantId): void
    {
        if ($staff->merchant_id !== $merchantId || !$staff->isStaff()) {
            abort(403, 'Accès refusé.');
        }
    }
}
