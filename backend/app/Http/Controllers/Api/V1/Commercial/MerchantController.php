<?php

namespace App\Http\Controllers\Api\V1\Commercial;

use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Commercial\StoreMerchantRequest;
use App\Http\Resources\V1\MerchantResource;
use App\Http\Resources\V1\StandResource;
use App\Models\Merchant;
use App\Models\Stand;
use App\Services\CommercialOnboardingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class MerchantController extends Controller
{
    public function __construct(private readonly CommercialOnboardingService $onboarding) {}

    public function stands(Request $request): JsonResponse
    {
        $stands = Stand::where('allocated_to_user_id', $request->user()->id)
            ->where('status', Stand::STATUS_AVAILABLE)->whereNull('assigned_merchant_id')->orderBy('stand_code')->get();
        return response()->json(['data' => StandResource::collection($stands)]);
    }

    public function index(Request $request): JsonResponse
    {
        $merchants = Merchant::where('onboarded_by_user_id', $request->user()->id)
            ->with(['loyaltyProgram', 'stands', 'owner', 'onboardedBy'])
            ->orderByDesc('id')->get();
        return response()->json(['data' => MerchantResource::collection($merchants)->resolve()]);
    }

    public function renewActivationLink(Request $request, Merchant $merchant): JsonResponse
    {
        abort_unless((int) $merchant->onboarded_by_user_id === (int) $request->user()->id, 404);
        abort_unless($merchant->status === Merchant::STATUS_PENDING_ACTIVATION, 422, 'Ce compte commerçant est déjà activé ou inactif.');
        $owner = $merchant->owner;
        abort_unless($owner && $owner->onboarding_token, 422, 'Aucun lien d’activation à renouveler.');
        $owner->update([
            'onboarding_token' => Str::random(64),
            'onboarding_expires_at' => now()->addDays(7),
        ]);
        return response()->json([
            'message' => 'Nouveau lien d’activation créé. Il est valable pendant 7 jours.',
            'data' => new MerchantResource($merchant->fresh(['loyaltyProgram', 'stands', 'owner', 'onboardedBy'])),
        ]);
    }

    public function store(StoreMerchantRequest $request): JsonResponse
    {
        $merchant = $this->onboarding->createMerchant($request->validated(), $request->user(), $request->ip());
        return response()->json([
            'message' => 'Commerçant créé. Envoyez le lien au propriétaire pour activer son compte.',
            'data' => new MerchantResource($merchant),
        ], 201);
    }
}
