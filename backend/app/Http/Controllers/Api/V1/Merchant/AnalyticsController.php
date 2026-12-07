<?php

namespace App\Http\Controllers\Api\V1\Merchant;

use App\Http\Controllers\Controller;
use App\Services\AnalyticsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AnalyticsController extends Controller
{
    public function __construct(
        private readonly AnalyticsService $analyticsService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $data = $this->analyticsService->getMerchantAnalytics(
            merchantId: $request->user()->merchant_id
        );

        return response()->json(['data' => $data]);
    }
}
