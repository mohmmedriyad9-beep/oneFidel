<?php

namespace App\Http\Controllers\Api\V1;

use App\Contracts\OtpServiceInterface;
use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Auth\LoginRequest;
use App\Http\Resources\V1\UserResource;
use App\Models\OtpVerification;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\ValidationException;
use App\Services\AuditService;

class AuthController extends Controller
{
    public function __construct(
        private readonly OtpServiceInterface $otpDriver,
        private readonly AuditService $auditService,
    ) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->validated();
        $identifier = trim((string) ($credentials['identifier'] ?? $credentials['email']));
        $emailIdentifier = mb_strtolower($identifier);

        $user = User::with('merchant')
            ->where(function ($q) use ($identifier, $emailIdentifier) {
                $q->whereRaw('LOWER(email) = ?', [$emailIdentifier])
                    ->orWhere('phone', $identifier);
            })
            ->first();

        if (!$user || !$user->password || !Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'message' => 'Identifiants invalides.',
            ], 401);
        }

        if (
            $user
            && ($user->isMerchantOwner() || $user->isCommercial())
            && $user->email
            && mb_strtolower($identifier) === mb_strtolower($user->email)
            && !$user->email_verified_at
        ) {
            return response()->json([
                'message' => 'Vérifiez votre adresse e-mail depuis le message reçu avant de vous connecter avec celle-ci.',
            ], 403);
        }

        if (!$user->is_active) {
            return response()->json([
                'message' => 'Votre compte est désactivé.',
            ], 403);
        }

        if (($user->isMerchantOwner() || $user->isStaff()) && (!$user->merchant || !$user->merchant->isActive())) {
            return response()->json([
                'message' => 'Le compte commerçant est inactif ou suspendu.',
            ], 403);
        }

        if ($user->isStaff() && !$user->isWithinWorkingHours()) {
            return response()->json([
                'message' => "Accès scanner fermé hors horaires d'ouverture.",
            ], 403);
        }

        $token = $user->createToken('auth-token', [$user->role])->plainTextToken;

        return response()->json([
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => new UserResource($user),
        ]);
    }

    public function verifyMerchantEmail(Request $request, User $user, string $hash)
    {
        abort_unless(($user->isMerchantOwner() || $user->isCommercial()) && $user->email, 403, 'Lien de vérification invalide.');
        abort_unless(hash_equals(sha1((string) $user->email), $hash), 403, 'Cette adresse e-mail a changé.');
        abort_unless(URL::hasValidSignature($request), 403, 'Lien de vérification expiré ou invalide.');

        if (!$user->email_verified_at) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        $frontendUrl = rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/');

        return redirect()->away($frontendUrl . '/login?email_verified=1');
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Déconnexion réussie.',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load('merchant');

        return response()->json([
            'user' => new UserResource($user),
        ]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150'],
        ]);

        $email = $validated['email'];
        $user = User::where('email', $email)->where('is_active', true)->first();
        $demoResetUrl = null;

        if ($user) {
            $plainToken = Str::random(48);
            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $email],
                ['token' => Hash::make($plainToken), 'created_at' => now()]
            );

            $frontendUrl = rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/');
            $resetUrl = "{$frontendUrl}/reset-password?token={$plainToken}&email=" . urlencode($email);

            try {
                Mail::raw(
                    "Bonjour {$user->name},\n\nCliquez sur ce lien pour réinitialiser votre mot de passe OneFidel :\n{$resetUrl}\n\nCe lien expire dans 60 minutes.",
                    function ($message) use ($email) {
                        $message->to($email)->subject('OneFidel — Réinitialisation du mot de passe');
                    }
                );
            } catch (\Throwable $e) {
                Log::warning('[ForgotPassword] Mail send failed, logged instead', ['error' => $e->getMessage()]);
            }

            if (app()->environment(['local', 'testing'])) {
                $demoResetUrl = $resetUrl;
            }
        }

        return response()->json([
            'message' => 'Si cette adresse email existe, un lien de réinitialisation a été envoyé.',
            'demo_reset_url' => $demoResetUrl,
        ]);
    }

    public function requestPasswordResetOtp(Request $request): JsonResponse
    {
        $request->merge(['phone' => trim((string) $request->input('phone'))]);
        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
        ]);
        $user = User::query()
            ->where('phone', $validated['phone'])
            ->whereIn('role', [User::ROLE_MERCHANT_OWNER, User::ROLE_COMMERCIAL])
            ->where('is_active', true)
            ->first();

        if (!$user) {
            return response()->json([
                'message' => 'Si ce numéro correspond à un compte actif, un code de vérification a été envoyé.',
                'expires_in_minutes' => 5,
                'is_demo' => false,
                'demo_code' => null,
            ]);
        }

        $recentOtp = OtpVerification::query()
            ->where('user_id', $user->id)
            ->where('identifier', $validated['phone'])
            ->whereNull('verified_at')
            ->where('created_at', '>=', now()->subSeconds(60))
            ->exists();
        if ($recentOtp) {
            return response()->json([
                'message' => 'Si ce numéro correspond à un compte actif, un code de vérification a été envoyé.',
                'expires_in_minutes' => 5,
                'is_demo' => false,
                'demo_code' => null,
            ]);
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $otp = OtpVerification::create([
            'identifier' => $validated['phone'],
            'merchant_id' => null,
            'user_id' => $user->id,
            'code_hash' => Hash::make($code),
            'attempts' => 0,
            'expires_at' => now()->addMinutes(5),
            'ip_address' => $request->ip(),
        ]);

        try {
            $delivery = $this->otpDriver->send($validated['phone'], $code);
        } catch (\Throwable $error) {
            $otp->delete();
            Log::warning('[PasswordResetOtp] Delivery failed', [
                'user_id' => $user->id,
                'error' => $error->getMessage(),
            ]);

            return response()->json([
                'message' => 'Impossible d’envoyer le code à ce numéro pour le moment.',
            ], 503);
        }

        $isDemo = (bool) ($delivery['is_demo'] ?? false) && app()->environment('local', 'testing');
        return response()->json([
            'message' => 'Si ce numéro correspond à un compte actif, un code de vérification a été envoyé.',
            'expires_in_minutes' => 5,
            'is_demo' => $isDemo,
            'demo_code' => $isDemo ? ($delivery['demo_code'] ?? null) : null,
        ]);
    }

    public function resetPasswordWithPhoneOtp(Request $request): JsonResponse
    {
        $request->merge(['phone' => trim((string) $request->input('phone'))]);
        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
            'code' => ['required', 'string', 'digits:6'],
            'password' => ['required', 'string', 'min:8', 'max:100', 'confirmed'],
        ]);

        $user = User::query()
            ->where('phone', $validated['phone'])
            ->whereIn('role', [User::ROLE_MERCHANT_OWNER, User::ROLE_COMMERCIAL])
            ->where('is_active', true)
            ->first();
        if (!$user) {
            throw ValidationException::withMessages(['code' => ['Numéro ou code invalide ou expiré.']]);
        }

        $otp = OtpVerification::query()
            ->where('user_id', $user->id)
            ->whereNull('merchant_id')
            ->where('identifier', $validated['phone'])
            ->whereNull('verified_at')
            ->latest('id')
            ->first();
        if (!$otp || $otp->isExpired()) {
            throw ValidationException::withMessages(['code' => ['Code expiré ou introuvable. Demandez un nouveau code.']]);
        }
        if ($otp->attempts >= 5) {
            throw ValidationException::withMessages(['code' => ['Nombre maximal de tentatives atteint. Demandez un nouveau code.']]);
        }
        if (!Hash::check($validated['code'], $otp->code_hash)) {
            $otp->increment('attempts');
            throw ValidationException::withMessages(['code' => ['Numéro ou code invalide ou expiré.']]);
        }

        DB::transaction(function () use ($user, $otp, $validated): void {
            $lockedOtp = OtpVerification::query()->whereKey($otp->id)->lockForUpdate()->firstOrFail();
            if ($lockedOtp->verified_at || $lockedOtp->isExpired() || $lockedOtp->attempts >= 5) {
                throw ValidationException::withMessages(['code' => ['Code invalide, expiré ou déjà utilisé.']]);
            }

            $lockedUser = User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            $lockedUser->update(['password' => Hash::make($validated['password'])]);
            $lockedUser->tokens()->delete();
            if ($lockedUser->email) {
                DB::table('password_reset_tokens')->where('email', $lockedUser->email)->delete();
            }
            $lockedOtp->update(['verified_at' => now()]);

            $this->auditService->log(
                actor: $lockedUser,
                action: 'auth.password_reset_by_phone',
                entity: $lockedUser,
                newValues: ['password_reset' => true],
                ipAddress: request()->ip(),
            );
        });

        return response()->json([
            'message' => 'Mot de passe réinitialisé avec succès. Vous pouvez vous connecter avec votre numéro ou votre e-mail vérifié.',
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'max:100', 'confirmed'],
        ]);

        $record = DB::table('password_reset_tokens')
            ->where('email', $validated['email'])
            ->first();

        if (
            !$record
            || now()->subMinutes(60)->gt($record->created_at)
            || !Hash::check($validated['token'], $record->token)
        ) {
            throw ValidationException::withMessages([
                'token' => ['Lien de réinitialisation invalide ou expiré.'],
            ]);
        }

        $user = User::where('email', $validated['email'])->firstOrFail();

        DB::transaction(function () use ($user, $validated) {
            $user->update([
                'password' => Hash::make($validated['password']),
                'email_verified_at' => $user->email_verified_at ?? now(),
            ]);
            $user->tokens()->delete();
            DB::table('password_reset_tokens')->where('email', $validated['email'])->delete();
        });

        return response()->json([
            'message' => 'Mot de passe réinitialisé avec succès. Vous pouvez vous connecter.',
        ]);
    }
}
