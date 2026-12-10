<?php

namespace App\Http\Controllers\Api\V1\Merchant;

use App\Http\Controllers\Controller;
use App\Models\Merchant;
use App\Models\NotificationLog;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function __construct(
        private readonly NotificationService $notificationService
    ) {}

    public function logs(Request $request): JsonResponse
    {
        $logs = NotificationLog::where('merchant_id', $request->user()->merchant_id)
            ->orderByDesc('id')
            ->paginate(20);

        return response()->json($logs);
    }

    public function settings(Request $request): JsonResponse
    {
        $merchant = $request->user()->merchant;

        abort_unless($merchant, 404, 'Commerçant introuvable.');

        return response()->json([
            'data' => [
                'latitude' => $merchant->latitude,
                'longitude' => $merchant->longitude,
                'geofence_message' => $merchant->geofence_message,
            ],
        ]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        if ($request->filled('google_review_url')) {
            $request->merge([
                'google_review_url' => Merchant::normalizeUrl($request->input('google_review_url')),
            ]);
        }

        $validated = $request->validate([
            'latitude' => ['sometimes', 'nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['sometimes', 'nullable', 'numeric', 'between:-180,180'],
            'geofence_message' => ['sometimes', 'nullable', 'string', 'max:255'],
            'google_review_url' => ['sometimes', 'nullable', 'url', 'max:500'],
        ]);

        $merchant = $this->notificationService->updateSettings(
            merchant: $request->user()->merchant,
            data: $validated
        );

        return response()->json([
            'message' => 'Paramètres de notification mis à jour.',
            'data' => [
                'latitude' => $merchant->latitude,
                'longitude' => $merchant->longitude,
                'geofence_message' => $merchant->geofence_message,
                'google_review_url' => $merchant->google_review_url,
            ],
        ]);
    }

    public function broadcast(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message_body' => ['required', 'string', 'max:500'],
        ]);

        $log = $this->notificationService->sendBroadcast(
            merchant: $request->user()->merchant,
            actor: $request->user(),
            messageBody: $validated['message_body']
        );

        return response()->json([
            'message' => 'Campagne de notification enregistrée.',
            'data' => $log,
        ], 201);
    }
}
