<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Public\RegisterCustomerRequest;
use App\Services\CustomerRegistrationService;
use App\Services\StandRoutingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StandController extends Controller
{
    public function __construct(
        private readonly StandRoutingService $standRoutingService,
        private readonly CustomerRegistrationService $registrationService
    ) {}

    public function show(Request $request, string $standCode): JsonResponse
    {
        $passToken = $request->header('X-Pass-Token') ?: $request->query('pass_token');

        $result = $this->standRoutingService->resolveStand(
            standCode: $standCode,
            passToken: is_string($passToken) ? $passToken : null
        );

        return response()->json($result);
    }

    public function register(RegisterCustomerRequest $request, string $standCode): JsonResponse
    {
        $result = $this->registrationService->registerForStand(
            standCode: $standCode,
            data: $request->validated()
        );

        $pass = $result['pass'];

        return response()->json([
            'message' => 'Carte de fidélité créée avec succès.',
            'pass' => [
                'id' => $pass->id,
                'pass_code' => $pass->pass_code,
                'pass_token' => $pass->pass_token,
                'referral_code' => $pass->referral_code,
                'points_balance' => $pass->points_balance,
                'stamps_count' => $pass->stamps_count,
                'customer' => [
                    'id' => $pass->customer->id,
                    'full_name' => $pass->customer->full_name,
                ],
                'merchant' => [
                    'id' => $pass->merchant->id,
                    'name' => $pass->merchant->name,
                    'google_review_url' => $pass->merchant->google_review_url,
                ],
            ],
            'wallet' => $result['wallet'],
        ], 201);
    }
}
