<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\OtpService;
use App\Services\PhoneService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class CustomerAuthController extends Controller
{
    public function __construct(
        protected PhoneService $phoneService,
        protected OtpService $otpService
    ) {}

    /**
     * Request an SMS OTP for a customer mobile number.
     * Enforces Moroccan phone normalization and 4-tier anti-flooding rate limiting.
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function sendOtp(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'phone' => ['required', 'string'],
        ], [
            'phone.required' => 'Le numéro de téléphone est obligatoire.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
            ], 422);
        }

        // 1. Normalize and validate phone number (Must be Moroccan mobile +212 6/7)
        $normalizedPhone = $this->phoneService->normalize($request->input('phone'));

        if (!$normalizedPhone) {
            return response()->json([
                'success' => false,
                'message' => 'Veuillez entrer un numéro de mobile marocain valide (ex: 06 12 34 56 78 ou 07 12 34 56 78).',
            ], 422);
        }

        $clientIp = $request->ip() ?? '127.0.0.1';

        // 2. Check 4-tier rate limits and cooldown
        $limitCheck = $this->otpService->checkLimits($normalizedPhone, $clientIp);
        if (!$limitCheck['allowed']) {
            return response()->json([
                'success' => false,
                'message' => $limitCheck['reason'],
                'retry_after' => $limitCheck['retry_after'],
            ], 429);
        }

        // 3. Generate and dispatch OTP
        $result = $this->otpService->sendOtp($normalizedPhone, $clientIp);

        $responsePayload = [
            'success' => true,
            'message' => 'Code de vérification envoyé avec succès.',
            'normalized_phone' => $normalizedPhone,
            'formatted_phone' => $this->phoneService->formatDisplay($normalizedPhone),
            'cooldown_seconds' => $result['cooldown_seconds'],
        ];

        // In local/testing development environment, return debug_code so testing is effortless & zero-cost
        if (app()->environment('local', 'testing')) {
            $responsePayload['debug_code'] = $result['code'];
        }

        return response()->json($responsePayload, 200);
    }

    /**
     * Verify the 4-digit OTP code submitted by the customer.
     * Authenticates or automatically registers the customer, issuing a Sanctum token.
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function verifyOtp(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'phone' => ['required', 'string'],
            'code' => ['required', 'string'],
        ], [
            'phone.required' => 'Le numéro de téléphone est obligatoire.',
            'code.required' => 'Le code de vérification est obligatoire.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
            ], 422);
        }

        // 1. Normalize phone
        $normalizedPhone = $this->phoneService->normalize($request->input('phone'));
        if (!$normalizedPhone) {
            return response()->json([
                'success' => false,
                'message' => 'Numéro de téléphone invalide.',
            ], 422);
        }

        // 2. Verify OTP code
        $verifyResult = $this->otpService->verifyOtp($normalizedPhone, (string) $request->input('code'));
        if (!$verifyResult['valid']) {
            return response()->json([
                'success' => false,
                'message' => $verifyResult['reason'],
            ], 422);
        }

        // 3. Find or auto-create Customer User
        $user = User::where('phone', $normalizedPhone)->first();
        $isNewUser = false;

        if (!$user) {
            $user = User::create([
                'phone' => $normalizedPhone,
                'phone_verified_at' => now(),
                'role' => 'customer',
            ]);
            $isNewUser = true;
        } else {
            if (!$user->phone_verified_at) {
                $user->update(['phone_verified_at' => now()]);
            }
        }

        // 4. Issue Sanctum Bearer Token for persistent authentication
        $token = $user->createToken('customer_mobile_session')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Authentification réussie.',
            'token' => $token,
            'is_new_user' => $isNewUser,
            'user' => [
                'id' => $user->id,
                'phone' => $user->phone,
                'formatted_phone' => $this->phoneService->formatDisplay($user->phone),
                'name' => $user->name,
                'role' => $user->role,
                'has_profile' => !empty($user->name),
            ],
        ], 200);
    }

    /**
     * Get the authenticated customer's profile.
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'success' => true,
            'user' => [
                'id' => $user->id,
                'phone' => $user->phone,
                'formatted_phone' => $this->phoneService->formatDisplay($user->phone),
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
        ]);
    }
}
