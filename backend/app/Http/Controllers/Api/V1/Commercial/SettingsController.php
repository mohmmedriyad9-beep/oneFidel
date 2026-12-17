<?php

namespace App\Http\Controllers\Api\V1\Commercial;

use App\Contracts\OtpServiceInterface;
use App\Http\Controllers\Controller;
use App\Models\OtpVerification;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class SettingsController extends Controller
{
    public function __construct(
        private readonly OtpServiceInterface $otpDriver,
        private readonly AuditService $auditService,
    ) {}

    public function show(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->profileData($request->user())]);
    }

    public function update(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
        ]);
        $oldValues = ['name' => $user->name, 'email' => $user->email];
        $user->update(['name' => $validated['name']]);

        $this->auditService->log(
            actor: $user,
            action: 'commercial.settings.updated',
            entity: $user,
            oldValues: $oldValues,
            newValues: ['name' => $user->name, 'email' => $user->email],
            ipAddress: $request->ip(),
        );

        return response()->json(['message' => 'Paramètres du compte mis à jour.', 'data' => $this->profileData($user->fresh())]);
    }

    public function requestEmailOtp(Request $request): JsonResponse
    {
        $user = $request->user();
        $request->merge(['email' => mb_strtolower(trim((string) $request->input('email')))]);
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($user->id)],
        ]);
        if ($validated['email'] === mb_strtolower((string) $user->email) && $user->email_verified_at) {
            throw ValidationException::withMessages(['email' => ['Cette adresse e-mail est déjà vérifiée sur votre compte.']]);
        }

        $recent = OtpVerification::query()->where('user_id', $user->id)->where('identifier', $validated['email'])
            ->whereNull('verified_at')->where('created_at', '>=', now()->subSeconds(60))->exists();
        if ($recent) {
            throw ValidationException::withMessages(['email' => ['Veuillez patienter 60 secondes avant de redemander un code.']]);
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $otp = OtpVerification::create([
            'identifier' => $validated['email'], 'merchant_id' => null, 'user_id' => $user->id,
            'code_hash' => Hash::make($code), 'attempts' => 0, 'expires_at' => now()->addMinutes(5), 'ip_address' => $request->ip(),
        ]);
        $demoMailer = in_array(config('mail.default'), ['log', 'array'], true);
        if ($demoMailer && !app()->environment('local', 'testing')) {
            $otp->delete();
            abort(503, 'Le service e-mail doit être configuré avant de vérifier une adresse.');
        }
        if (!$demoMailer) {
            try {
                Mail::raw(
                    "Bonjour {$user->name},\n\nVotre code OneFidel pour vérifier cette adresse e-mail est : {$code}\n\nCe code expire dans 5 minutes. Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.",
                    fn ($mail) => $mail->to($validated['email'])->subject('OneFidel — Code de vérification e-mail'),
                );
            } catch (\Throwable $error) {
                $otp->delete();
                Log::warning('[CommercialEmailOtp] Mail send failed', ['user_id' => $user->id, 'error' => $error->getMessage()]);
                throw ValidationException::withMessages(['email' => ['Impossible d’envoyer le code. Vérifiez la configuration e-mail et réessayez.']]);
            }
        }

        $isDemo = $demoMailer && app()->environment('local', 'testing');
        return response()->json([
            'message' => $isDemo ? 'Mode de démonstration actif. Configurez Gmail SMTP pour recevoir le code par e-mail.' : 'Un code de vérification a été envoyé à votre adresse e-mail.',
            'expires_in_minutes' => 5,
            'is_demo' => $isDemo,
            'demo_code' => $isDemo ? $code : null,
        ]);
    }

    public function confirmEmailOtp(Request $request): JsonResponse
    {
        $user = $request->user();
        $request->merge(['email' => mb_strtolower(trim((string) $request->input('email')))]);
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($user->id)],
            'code' => ['required', 'string', 'size:6'],
        ]);
        $otp = OtpVerification::query()->where('user_id', $user->id)->whereNull('merchant_id')
            ->where('identifier', $validated['email'])->whereNull('verified_at')->latest('id')->first();
        if (!$otp || $otp->isExpired()) {
            throw ValidationException::withMessages(['code' => ['Code expiré ou introuvable. Demandez un nouveau code.']]);
        }
        if ($otp->attempts >= 5) {
            throw ValidationException::withMessages(['code' => ['Nombre maximal de tentatives atteint. Demandez un nouveau code.']]);
        }
        if (!Hash::check($validated['code'], $otp->code_hash)) {
            $otp->increment('attempts');
            throw ValidationException::withMessages(['code' => ['Code invalide.']]);
        }

        DB::transaction(function () use ($user, $otp, $validated, $request): void {
            $lockedOtp = OtpVerification::query()->whereKey($otp->id)->lockForUpdate()->firstOrFail();
            if ($lockedOtp->verified_at || $lockedOtp->isExpired()) {
                throw ValidationException::withMessages(['code' => ['Code expiré ou déjà utilisé. Demandez un nouveau code.']]);
            }
            $lockedUser = User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            $oldEmail = $lockedUser->email;
            $lockedUser->update(['email' => $validated['email'], 'email_verified_at' => now()]);
            $lockedOtp->update(['verified_at' => now()]);
            $this->auditService->log(
                actor: $lockedUser, action: 'commercial.email.verified', entity: $lockedUser,
                oldValues: ['email' => $oldEmail], newValues: ['email' => $validated['email'], 'email_verified' => true],
                ipAddress: $request->ip(),
            );
        });

        return response()->json([
            'message' => 'Adresse e-mail vérifiée. Vous pouvez vous connecter avec votre téléphone ou votre e-mail.',
            'data' => $this->profileData($user->fresh()),
        ]);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'max:100', 'confirmed'],
        ]);
        if (!$user->password || !Hash::check($validated['current_password'], $user->password)) {
            throw ValidationException::withMessages(['current_password' => ['Le mot de passe actuel est incorrect.']]);
        }
        $user->update(['password' => Hash::make($validated['password'])]);
        $this->auditService->log(
            actor: $user, action: 'commercial.password.updated', entity: $user,
            newValues: ['password_updated' => true], ipAddress: $request->ip(),
        );
        return response()->json(['message' => 'Mot de passe mis à jour.']);
    }

    public function requestPhoneOtp(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:30', Rule::unique('users', 'phone')->ignore($user->id)],
        ]);
        if ($validated['phone'] === $user->phone) {
            throw ValidationException::withMessages(['phone' => ['Ce numéro est déjà associé à votre compte.']]);
        }
        $recent = OtpVerification::where('user_id', $user->id)
            ->where('identifier', $validated['phone'])->whereNull('verified_at')
            ->where('created_at', '>=', now()->subSeconds(60))->exists();
        if ($recent) {
            throw ValidationException::withMessages(['phone' => ['Veuillez patienter 60 secondes avant de redemander un code.']]);
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        OtpVerification::create([
            'identifier' => $validated['phone'], 'merchant_id' => null, 'user_id' => $user->id,
            'code_hash' => Hash::make($code), 'attempts' => 0, 'expires_at' => now()->addMinutes(5), 'ip_address' => $request->ip(),
        ]);
        $delivery = $this->otpDriver->send($validated['phone'], $code);
        return response()->json([
            'message' => 'Code OTP envoyé au nouveau numéro.', 'expires_in_minutes' => 5,
            'is_demo' => $delivery['is_demo'], 'demo_code' => $delivery['demo_code'] ?? null,
        ]);
    }

    public function confirmPhoneOtp(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:30', Rule::unique('users', 'phone')->ignore($user->id)],
            'code' => ['required', 'string', 'size:6'],
        ]);
        $otp = OtpVerification::where('user_id', $user->id)->where('identifier', $validated['phone'])
            ->whereNull('verified_at')->latest('id')->first();
        if (!$otp || $otp->isExpired()) {
            throw ValidationException::withMessages(['code' => ['Code OTP expiré ou introuvable. Demandez un nouveau code.']]);
        }
        if ($otp->attempts >= 5) {
            throw ValidationException::withMessages(['code' => ['Nombre maximal de tentatives atteint. Demandez un nouveau code.']]);
        }
        if (!Hash::check($validated['code'], $otp->code_hash)) {
            $otp->increment('attempts');
            throw ValidationException::withMessages(['code' => ['Code OTP invalide.']]);
        }

        DB::transaction(function () use ($user, $otp, $validated, $request) {
            $lockedOtp = OtpVerification::whereKey($otp->id)->lockForUpdate()->firstOrFail();
            if ($lockedOtp->verified_at || $lockedOtp->isExpired()) {
                throw ValidationException::withMessages(['code' => ['Code OTP expiré ou déjà utilisé. Demandez un nouveau code.']]);
            }
            $lockedUser = User::whereKey($user->id)->lockForUpdate()->firstOrFail();
            $oldPhone = $lockedUser->phone;
            $lockedUser->update(['phone' => $validated['phone']]);
            $lockedOtp->update(['verified_at' => now()]);
            $this->auditService->log(actor: $lockedUser, action: 'commercial.phone.updated', entity: $lockedUser,
                oldValues: ['phone' => $oldPhone], newValues: ['phone' => $validated['phone']], ipAddress: $request->ip());
        });
        return response()->json(['message' => 'Numéro de téléphone vérifié et mis à jour.', 'data' => $this->profileData($user->fresh())]);
    }

    private function profileData(User $user): array
    {
        return [
            'id' => $user->id, 'name' => $user->name, 'phone' => $user->phone,
            'email' => $user->email, 'email_verified_at' => $user->email_verified_at,
        ];
    }
}
