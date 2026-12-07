<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Admin\StoreMerchantRequest;
use App\Http\Requests\V1\Admin\UpdateMerchantRequest;
use App\Http\Resources\V1\MerchantResource;
use App\Models\Merchant;
use App\Services\MerchantManagementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class MerchantController extends Controller
{
    public function __construct(
        private readonly MerchantManagementService $merchantService
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Merchant::with(['loyaltyProgram', 'stands', 'owner'])->orderByDesc('id');

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        return MerchantResource::collection($query->paginate(20));
    }

    public function store(StoreMerchantRequest $request): JsonResponse
    {
        $merchant = $this->merchantService->createMerchant(
            data: $request->validated(),
            actor: $request->user(),
            ipAddress: $request->ip(),
            logo: $request->file('logo')
        );

        return response()->json([
            'message' => 'Commerçant créé avec succès.',
            'data' => new MerchantResource($merchant),
        ], 201);
    }

    public function show(Merchant $merchant): MerchantResource
    {
        return new MerchantResource($merchant->load(['loyaltyProgram', 'stands', 'owner']));
    }

    public function update(UpdateMerchantRequest $request, Merchant $merchant): MerchantResource
    {
        $updated = $this->merchantService->updateMerchant(
            merchant: $merchant,
            data: $request->validated(),
            actor: $request->user(),
            ipAddress: $request->ip()
        );

        return new MerchantResource($updated);
    }

    public function destroy(Request $request, Merchant $merchant): JsonResponse
    {
        $this->merchantService->deleteMerchant(
            merchant: $merchant,
            actor: $request->user(),
            ipAddress: $request->ip()
        );

        return response()->json([
            'message' => 'Commerçant supprimé et stands libérés.',
        ]);
    }
}
