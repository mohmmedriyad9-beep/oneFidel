<?php

namespace App\Http\Controllers\Api\V1\Merchant;

use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Merchant\ScanCreditRequest;
use App\Http\Requests\V1\Merchant\ScanLookupRequest;
use App\Http\Requests\V1\Merchant\ScanRedeemRequest;
use App\Services\LoyaltyEngineService;
use Illuminate\Http\JsonResponse;

class ScannerController extends Controller
{
    public function __construct(
        private readonly LoyaltyEngineService $loyaltyEngine
    ) {}

    public function lookup(ScanLookupRequest $request): JsonResponse
    {
        $result = $this->loyaltyEngine->lookupPass(
            passCode: $request->validated('pass_code'),
            actor: $request->user()
        );

        return response()->json($result);
    }

    public function credit(ScanCreditRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $result = $this->loyaltyEngine->creditPass(
            passCode: $validated['pass_code'],
            actor: $request->user(),
            amountDh: isset($validated['amount_dh']) ? (float) $validated['amount_dh'] : null,
            idempotencyKey: $validated['idempotency_key'] ?? null
        );

        return response()->json($result);
    }

    public function redeem(ScanRedeemRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $result = $this->loyaltyEngine->redeemReward(
            passCode: $validated['pass_code'],
            actor: $request->user(),
            rewardId: isset($validated['reward_id']) ? (int) $validated['reward_id'] : null,
            idempotencyKey: $validated['idempotency_key'] ?? null
        );

        return response()->json($result);
    }
}
