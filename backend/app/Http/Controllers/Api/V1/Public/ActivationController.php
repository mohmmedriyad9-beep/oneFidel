<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Contracts\OtpServiceInterface;
use App\Http\Controllers\Controller;
use App\Http\Resources\V1\UserResource;
use App\Models\OtpVerification;
use App\Models\Merchant;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class ActivationController extends Controller
{
    public function __construct(
        private readonly OtpServiceInterface $otpDriver
    ) {}

    public function show(string $token): JsonResponse
    {
        $user = $this->findPendingUser($token);

        return response()->json([
            'owner_name' => $user->name,
            'role' => $user->role,
            'merchant' => $user->merchant ? [
                'id' => $user->merchant->id,
                'name' => $user->merchant->name,
                'category' => $user->merchant->category,
                'city' => $user->merchant->city,
                'phone' => $user->merchant->phone,
                'logo_url' => $user->merchant->logo_path
                    ? asset('storage/' . $user->merchant->logo_path)
                    : null,
            ] : null,
        ]);
    }

    public function sendOtp(Request $request, string $token): JsonResponse
    {
        $user = $this->findPendingUser($token);

        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:30', 'unique:users,phone'],
        ]);

        $phone = $validated['phone'];

        $recentOtp = OtpVerification::where('identifier', $phone)
            ->where('user_id', $user->id)
            ->whereNull('verified_at')
            ->where('created_at', '>=', now()->subSeconds(60))
            ->exists();

        if ($recentOtp) {
            throw ValidationException::withMessages([
                'phone' => ['Veuillez patienter 60 secondes avant de redemander un code.'],
            ]);
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        OtpVerification::create([
            'identifier' => $phone,
            'merchant_id' => $user->merchant_id,
            'user_id' => $user->id,
            'code_hash' => Hash::make($code),
            'attempts' => 0,
            'expires_at' => now()->addMinutes(5),
            'ip_address' => $request->ip(),
        ]);

        $delivery = $this->otpDriver->send($phone, $code);

        return response()->json([
            'message' => 'Code OTP envoyé par SMS / WhatsApp.',
            'expires_in_minutes' => 5,
            'is_demo' => $delivery['is_demo'],
            'demo_code' => $delivery['demo_code'] ?? null,
        ]);
    }

    public function verifyOtp(Request $request, string $token): JsonResponse
    {
        $user = $this->findPendingUser($token);

        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
            'code' => ['required', 'string', 'size:6'],
        ]);

        $otp = OtpVerification::where('identifier', $validated['phone'])
            ->where('user_id', $user->id)
            ->whereNull('verified_at')
            ->latest('id')
            ->first();

        if (!$otp || $otp->isExpired()) {
            throw ValidationException::withMessages([
                'code' => ['Code OTP expiré ou introuvable. Veuillez en demander un nouveau.'],
            ]);
        }

        if ($otp->attempts >= 5) {
            throw ValidationException::withMessages([
                'code' => ['Nombre maximal de tentatives atteint. Demandez un nouveau code.'],
            ]);
        }

        if (!Hash::check($validated['code'], $otp->code_hash)) {
            $otp->increment('attempts');

            throw ValidationException::withMessages([
                'code' => ['Code OTP invalide.'],
            ]);
        }

        $otp->update([
            'verified_at' => now(),
            'expires_at' => now()->addMinutes(10),
        ]);

        return response()->json([
            'message' => 'Code OTP vérifié avec succès.',
            'verified' => true,
        ]);
    }

    public function complete(Request $request, string $token): JsonResponse
    {
        $user = $this->findPendingUser($token);

        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:30', 'unique:users,phone'],
            'password' => ['required', 'string', 'min:8', 'max:100', 'confirmed'],
        ]);

        $otp = OtpVerification::where('identifier', $validated['phone'])
            ->where('user_id', $user->id)
            ->latest('id')
            ->first();

        if (!$otp || !$otp->verified_at || $otp->isExpired()) {
            throw ValidationException::withMessages([
                'code' => ['Veuillez vérifier un code OTP valide avant de choisir votre mot de passe.'],
            ]);
        }

        DB::transaction(function () use ($user, $otp, $validated, $token) {
            $lockedUser = User::whereKey($user->id)
                ->where('onboarding_token', $token)
                ->lockForUpdate()
                ->firstOrFail();

            $lockedOtp = OtpVerification::whereKey($otp->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (!$lockedOtp->verified_at || $lockedOtp->isExpired()) {
                throw ValidationException::withMessages([
                    'code' => ['Veuillez vérifier un code OTP valide avant de choisir votre mot de passe.'],
                ]);
            }

            $lockedUser->update([
                'phone' => $validated['phone'],
                'password' => Hash::make($validated['password']),
                'onboarding_token' => null,
                'onboarding_expires_at' => null,
                'is_active' => true,
            ]);

            if ($lockedUser->isMerchantOwner() && $lockedUser->merchant) {
                $lockedUser->merchant->update([
                    'phone' => $validated['phone'],
                    'status' => $lockedUser->merchant->status === Merchant::STATUS_PENDING_ACTIVATION
                        ? Merchant::STATUS_ACTIVE
                        : $lockedUser->merchant->status,
                ]);
            }
        });

        $user->refresh();
        $authToken = $user->createToken('auth-token', [$user->role])->plainTextToken;

        return response()->json([
            'message' => 'Compte activé avec succès.',
            'token' => $authToken,
            'token_type' => 'Bearer',
            'user' => new UserResource($user->load('merchant')),
        ]);
    }

    private function findPendingUser(string $token): User
    {
        $user = User::with('merchant')
            ->where('onboarding_token', $token)
            ->whereIn('role', [User::ROLE_MERCHANT_OWNER, User::ROLE_MERCHANT_STAFF, User::ROLE_COMMERCIAL])
            ->where('is_active', true)
            ->firstOrFail();

        if ($user->onboarding_expires_at && $user->onboarding_expires_at->isPast()) {
            abort(410, 'Lien d’activation expiré. Demandez un nouveau lien à votre contact OneFidel.');
        }

        return $user;
    }
}
