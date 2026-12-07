<?php

namespace App\Http\Controllers\Api\V1\Merchant;

use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Merchant\StoreRewardRequest;
use App\Models\Reward;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RewardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $rewards = Reward::where('merchant_id', $request->user()->merchant_id)
            ->orderBy('points_required')
            ->get();

        return response()->json(['data' => $rewards]);
    }

    public function store(StoreRewardRequest $request): JsonResponse
    {
        $reward = Reward::create(array_merge($request->validated(), [
            'merchant_id' => $request->user()->merchant_id,
            'is_active' => $request->boolean('is_active', true),
        ]));

        return response()->json([
            'message' => 'Récompense créée avec succès.',
            'data' => $reward,
        ], 201);
    }

    public function update(Request $request, Reward $reward): JsonResponse
    {
        if ($reward->merchant_id !== $request->user()->merchant_id) {
            abort(403, 'Accès refusé.');
        }

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:150'],
            'description' => ['sometimes', 'nullable', 'string', 'max:500'],
            'points_required' => ['sometimes', 'integer', 'min:1', 'max:1000000'],
            'discount_dh' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:100000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $reward->update($validated);

        return response()->json(['data' => $reward]);
    }

    public function destroy(Request $request, Reward $reward): JsonResponse
    {
        if ($reward->merchant_id !== $request->user()->merchant_id) {
            abort(403, 'Accès refusé.');
        }

        $reward->delete();

        return response()->json([
            'message' => 'Récompense supprimée.',
        ]);
    }
}
