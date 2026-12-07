<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Services\AnalyticsService;
use Illuminate\Http\JsonResponse;

class OverviewController extends Controller
{
    public function __construct(
        private readonly AnalyticsService $analyticsService
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'data' => $this->analyticsService->getGlobalOverview(),
        ]);
    }
}
