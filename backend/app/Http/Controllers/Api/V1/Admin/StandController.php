<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Admin\AssignStandRequest;
use App\Http\Requests\V1\Admin\BatchCreateStandsRequest;
use App\Http\Resources\V1\StandResource;
use App\Models\Merchant;
use App\Models\Stand;
use App\Services\StandManagementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class StandController extends Controller
{
    public function __construct(
        private readonly StandManagementService $standService
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Stand::with(['assignedMerchant', 'allocatedTo'])->orderByDesc('id');

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        return StandResource::collection($query->paginate(25));
    }

    public function storeBatch(BatchCreateStandsRequest $request): JsonResponse
    {
        $stands = $this->standService->createBatch(
            count: (int) $request->validated('count'),
            actor: $request->user(),
            ipAddress: $request->ip()
        );

        return response()->json([
            'message' => "{$stands->count()} stand(s) créés avec succès.",
            'data' => StandResource::collection($stands),
        ], 201);
    }

    public function assign(AssignStandRequest $request, Stand $stand): StandResource
    {
        $merchant = Merchant::findOrFail($request->validated('merchant_id'));

        $updated = $this->standService->assignToMerchant(
            stand: $stand,
            merchant: $merchant,
            actor: $request->user(),
            notes: $request->validated('notes'),
            ipAddress: $request->ip()
        );

        return new StandResource($updated);
    }

    public function unassign(Request $request, Stand $stand): StandResource
    {
        $validated = $request->validate([
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $updated = $this->standService->unassign(
            stand: $stand,
            actor: $request->user(),
            notes: $validated['notes'] ?? null,
            ipAddress: $request->ip()
        );

        return new StandResource($updated);
    }
}
