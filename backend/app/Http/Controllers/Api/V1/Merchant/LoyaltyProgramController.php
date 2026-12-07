<?php

namespace App\Http\Controllers\Api\V1\Merchant;

use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Merchant\UpdateLoyaltyProgramRequest;
use App\Models\LoyaltyProgram;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LoyaltyProgramController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $program = LoyaltyProgram::where('merchant_id', $request->user()->merchant_id)
            ->firstOrFail();

        return response()->json(['data' => $program]);
    }

    public function update(UpdateLoyaltyProgramRequest $request): JsonResponse
    {
        $program = LoyaltyProgram::where('merchant_id', $request->user()->merchant_id)
            ->firstOrFail();

        $program->update($request->validated());

        return response()->json([
            'message' => 'Programme de fidélité mis à jour.',
            'data' => $program,
        ]);
    }
}
