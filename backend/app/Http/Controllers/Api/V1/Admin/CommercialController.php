<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Admin\StoreCommercialRequest;
use App\Http\Resources\V1\StandResource;
use App\Models\Stand;
use App\Models\User;
use App\Services\AuditService;
use App\Services\StandManagementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;

class CommercialController extends Controller
{
    public function __construct(private readonly StandManagementService $stands, private readonly AuditService $audit) {}

    public function index(): JsonResponse
    {
        $users = User::where('role', User::ROLE_COMMERCIAL)->withCount('onboardedMerchants')->with(['allocatedStands' => fn ($query) => $query->where('status', Stand::STATUS_AVAILABLE)->orderBy('stand_code')])->orderByDesc('id')->get();
        return response()->json(['data' => $users->map(fn (User $user) => [
            'id' => $user->id, 'name' => $user->name, 'phone' => $user->phone, 'onboarding_pending' => $user->onboarding_token !== null,
            'activation_expired' => $user->onboarding_expires_at && $user->onboarding_expires_at->isPast(),
            'activation_url' => $this->activationUrl($user),
            'is_active' => $user->is_active, 'merchants_created_count' => (int) $user->onboarded_merchants_count,
            'stands' => StandResource::collection($user->allocatedStands)->resolve(),
            'stands_count' => $user->allocatedStands->count(),
        ])]);
    }

    public function updateStatus(Request $request, User $commercial): JsonResponse
    {
        abort_unless($commercial->role === User::ROLE_COMMERCIAL, 404);

        $validated = $request->validate([
            'is_active' => ['required', 'boolean'],
        ]);
        $isActive = (bool) $validated['is_active'];
        $wasActive = (bool) $commercial->is_active;

        if ($wasActive !== $isActive) {
            $commercial->update(['is_active' => $isActive]);

            if (!$isActive) {
                $commercial->tokens()->delete();
            }

            $this->audit->log(
                actor: $request->user(),
                action: $isActive ? 'commercial.activated' : 'commercial.deactivated',
                entity: $commercial,
                oldValues: ['is_active' => $wasActive],
                newValues: ['is_active' => $isActive],
                ipAddress: $request->ip()
            );
        }

        return response()->json([
            'message' => $isActive ? 'Compte commercial activé.' : 'Compte commercial désactivé.',
            'data' => [
                'id' => $commercial->id,
                'is_active' => $commercial->is_active,
                'onboarding_pending' => $commercial->onboarding_token !== null,
                'activation_url' => $this->activationUrl($commercial),
            ],
        ]);
    }
    public function renewActivationLink(Request $request, User $commercial): JsonResponse
    {
        abort_unless($commercial->role === User::ROLE_COMMERCIAL, 404);
        abort_unless($commercial->onboarding_token, 422, 'Ce commercial a déjà activé son compte.');
        $commercial->update([
            'onboarding_token' => Str::random(64),
            'onboarding_expires_at' => now()->addDays(7),
        ]);
        return response()->json([
            'message' => 'Nouveau lien créé. Il est valable pendant 7 jours.',
            'data' => [
                'id' => $commercial->id,
                'onboarding_pending' => true,
                'activation_expired' => false,
                'activation_url' => $this->activationUrl($commercial),
            ],
        ]);
    }

    private function activationUrl(User $user): ?string
    {
        if (!$user->is_active || !$user->onboarding_token || ($user->onboarding_expires_at && $user->onboarding_expires_at->isPast())) return null;
        $frontendUrl = rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/');
        return "{$frontendUrl}/activate/{$user->onboarding_token}";
    }

    public function store(StoreCommercialRequest $request): JsonResponse
    {
        $data = $request->validated();
        $commercial = DB::transaction(function () use ($data, $request) {
            $ids = $data['stand_ids'] ?? [];
            $stands = Stand::whereIn('id', $ids)->lockForUpdate()->get();
            if ($stands->count() !== count($ids) || $stands->contains(fn (Stand $stand) => !$stand->isAvailable() || $stand->allocated_to_user_id !== null)) {
                throw ValidationException::withMessages(['stand_ids' => ['Un ou plusieurs stands sélectionnés ne sont plus libres.']]);
            }

            $commercial = User::create([
                'name' => $data['name'], 'role' => User::ROLE_COMMERCIAL, 'is_active' => true,
                'onboarding_token' => Str::random(64), 'onboarding_expires_at' => now()->addDays(7),
            ]);

            foreach ($stands as $stand) {
                $this->stands->allocateToCommercial($stand, $commercial, $request->user(), $request->ip());
            }
            $newCount = (int) ($data['new_stand_count'] ?? 0);
            if ($newCount > 0) {
                $newStands = $this->stands->createBatch($newCount, $request->user(), $request->ip());
                foreach ($newStands as $stand) {
                    $this->stands->allocateToCommercial($stand, $commercial, $request->user(), $request->ip());
                }
            }

            $this->audit->log(actor: $request->user(), action: 'commercial.created', entity: $commercial,
                newValues: ['name' => $commercial->name,
                    'existing_stands' => count($ids), 'new_stands' => $newCount], ipAddress: $request->ip());
            return $commercial;
        });

        return response()->json(['message' => 'Compte commercial créé et stands attribués.', 'data' => [
            'id' => $commercial->id, 'name' => $commercial->name,
            'activation_url' => $this->activationUrl($commercial),
            'stands' => StandResource::collection($commercial->allocatedStands()->orderBy('stand_code')->get())->resolve(),
        ]], 201);
    }
}

