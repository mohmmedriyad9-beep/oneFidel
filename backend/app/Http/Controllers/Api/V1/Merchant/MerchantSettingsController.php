<?php

namespace App\Http\Controllers\Api\V1\Merchant;

use App\Contracts\OtpServiceInterface;
use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Merchant\UpdateMerchantSettingsRequest;
use App\Models\OtpVerification;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class MerchantSettingsController extends Controller
{
    public function __construct(
        private readonly OtpServiceInterface $otpDriver,
        private readonly AuditService $auditService
    ) {}

    public function show(Request $request): JsonResponse
    {
        $owner = $request->user();
        $merchant = $owner->merchant;

        abort_unless($merchant, 404, 'Commerçant introuvable.');

        return response()->json([
            'data' => $this->settingsData($owner),
        ]);
    }

    public function update(UpdateMerchantSettingsRequest $request): JsonResponse
    {
        $owner = $request->user();
        $merchant = $owner->merchant;
        abort_unless($merchant, 404, 'Commerçant introuvable.');

        $data = $request->validated();
        $oldLogoPath = $merchant->logo_path;
        $newLogoPath = $request->file('logo')?->store('logos', 'public');

        try {
            DB::transaction(function () use ($owner, $merchant, $data, $newLogoPath, $request) {
                $oldValues = $merchant->only([
                    'name', 'category', 'city', 'google_review_url', 'logo_path',
                ]);
                $oldValues['owner_name'] = $owner->name;

                $merchant->update([
                    'name' => $data['name'],
                    'category' => $data['category'],
                    'city' => $data['city'] ?? null,
                    'google_review_url' => $data['google_review_url'] ?? null,
                    ...($newLogoPath ? ['logo_path' => $newLogoPath] : []),
                ]);
                $ownerUpdates = [
                    'name' => $data['owner_name'],
                ];
                $owner->update($ownerUpdates);

                $this->auditService->log(
                    actor: $owner,
                    action: 'merchant.settings.updated',
                    entity: $merchant,
                    oldValues: $oldValues,
                    newValues: [
                        'name' => $merchant->name,
                        'category' => $merchant->category,
                        'city' => $merchant->city,
                        'google_review_url' => $merchant->google_review_url,
                        'logo_path' => $merchant->logo_path,
                        'owner_name' => $owner->name,
                    ],
                    ipAddress: $request->ip()
                );
            });
        } catch (\Throwable $error) {
            if ($newLogoPath) {
                Storage::disk('public')->delete($newLogoPath);
            }

            throw $error;
        }

        if ($newLogoPath && $oldLogoPath && $oldLogoPath !== $newLogoPath) {
            Storage::disk('public')->delete($oldLogoPath);
        }

        return response()->json([
            'message' => 'Paramètres du commerçant mis à jour.',
            'data' => $this->settingsData($owner->fresh()),
        ]);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $owner = $request->user();
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'max:100', 'confirmed'],
        ]);

        if (!$owner->password || !Hash::check($validated['current_password'], $owner->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Le mot de passe actuel est incorrect.'],
            ]);
        }

        $owner->update(['password' => Hash::make($validated['password'])]);

        $this->auditService->log(
            actor: $owner,
            action: 'merchant.owner.password_updated',
            entity: $owner,
            newValues: ['password_updated' => true],
            ipAddress: $request->ip()
        );

        return response()->json(['message' => 'Mot de passe mis à jour.']);
    }

    public function requestEmailOtp(Request $request): JsonResponse
    {
        $owner = $request->user();
        $request->merge(['email' => mb_strtolower(trim((string) $request->input('email')))]);
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($owner->id)],
        ]);

        if ($validated['email'] === mb_strtolower((string) $owner->email) && $owner->email_verified_at) {
            throw ValidationException::withMessages([
                'email' => ['Cette adresse e-mail est déjà vérifiée sur votre compte.'],
            ]);
        }

        $recentOtp = OtpVerification::query()
            ->where('user_id', $owner->id)
            ->where('identifier', $validated['email'])
            ->whereNull('verified_at')
            ->where('created_at', '>=', now()->subSeconds(60))
            ->exists();
        if ($recentOtp) {
            throw ValidationException::withMessages([
                'email' => ['Veuillez patienter 60 secondes avant de redemander un code.'],
            ]);
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $otp = OtpVerification::create([
            'identifier' => $validated['email'],
            'merchant_id' => $owner->merchant_id,
            'user_id' => $owner->id,
            'code_hash' => Hash::make($code),
            'attempts' => 0,
            'expires_at' => now()->addMinutes(5),
            'ip_address' => $request->ip(),
        ]);

        $demoMailer = in_array(config('mail.default'), ['log', 'array'], true);
        if ($demoMailer && !app()->environment('local', 'testing')) {
            $otp->delete();
            abort(503, 'Le service e-mail doit être configuré avant de vérifier une adresse.');
        }

        if (!$demoMailer) {
            try {
                Mail::raw(
                    "Bonjour {$owner->name},\n\nVotre code OneFidel pour vérifier cette adresse e-mail est : {$code}\n\nCe code expire dans 5 minutes. Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.",
                    function ($mail) use ($owner, $validated) {
                        $mail->to($validated['email'])->subject('OneFidel — Code de vérification e-mail');
                    }
                );
            } catch (\Throwable $error) {
                $otp->delete();
                Log::warning('[MerchantEmailOtp] Mail send failed', [
                    'user_id' => $owner->id,
                    'error' => $error->getMessage(),
                ]);
                throw ValidationException::withMessages([
                    'email' => ['Impossible d’envoyer le code. Vérifiez la configuration e-mail et réessayez.'],
                ]);
            }
        }

        $isLocalDemo = $demoMailer && app()->environment('local', 'testing');
        return response()->json([
            'message' => $isLocalDemo
                ? 'Mode de démonstration actif. Configurez Gmail SMTP pour recevoir le code par e-mail.'
                : 'Un code de vérification a été envoyé à votre adresse e-mail.',
            'expires_in_minutes' => 5,
            'is_demo' => $isLocalDemo,
            'demo_code' => $isLocalDemo ? $code : null,
        ]);
    }

    public function confirmEmailOtp(Request $request): JsonResponse
    {
        $owner = $request->user();
        $request->merge(['email' => mb_strtolower(trim((string) $request->input('email')))]);
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($owner->id)],
            'code' => ['required', 'string', 'size:6'],
        ]);

        $otp = OtpVerification::query()
            ->where('user_id', $owner->id)
            ->where('merchant_id', $owner->merchant_id)
            ->where('identifier', $validated['email'])
            ->whereNull('verified_at')
            ->latest('id')
            ->first();

        if (!$otp || $otp->isExpired()) {
            throw ValidationException::withMessages([
                'code' => ['Code expiré ou introuvable. Demandez un nouveau code.'],
            ]);
        }
        if ($otp->attempts >= 5) {
            throw ValidationException::withMessages([
                'code' => ['Nombre maximal de tentatives atteint. Demandez un nouveau code.'],
            ]);
        }
        if (!Hash::check($validated['code'], $otp->code_hash)) {
            $otp->increment('attempts');
            throw ValidationException::withMessages(['code' => ['Code invalide.']]);
        }

        DB::transaction(function () use ($owner, $otp, $validated, $request): void {
            $lockedOtp = OtpVerification::query()->whereKey($otp->id)->lockForUpdate()->firstOrFail();
            if ($lockedOtp->verified_at || $lockedOtp->isExpired()) {
                throw ValidationException::withMessages([
                    'code' => ['Code expiré ou déjà utilisé. Demandez un nouveau code.'],
                ]);
            }

            $lockedOwner = User::query()->whereKey($owner->id)->lockForUpdate()->firstOrFail();
            $oldEmail = $lockedOwner->email;
            $lockedOwner->update([
                'email' => $validated['email'],
                'email_verified_at' => now(),
            ]);
            $lockedOtp->update(['verified_at' => now()]);

            $this->auditService->log(
                actor: $lockedOwner,
                action: 'merchant.owner.email_verified',
                entity: $lockedOwner,
                oldValues: ['email' => $oldEmail],
                newValues: ['email' => $validated['email'], 'email_verified' => true],
                ipAddress: $request->ip()
            );
        });

        return response()->json([
            'message' => 'Adresse e-mail vérifiée et ajoutée au compte. Vous pouvez maintenant vous connecter avec votre e-mail ou votre numéro.',
            'data' => $this->settingsData($owner->fresh()),
        ]);
    }

    public function requestPhoneOtp(Request $request): JsonResponse
    {
        $owner = $request->user();
        $validated = $request->validate([
            'phone' => [
                'required', 'string', 'max:30',
                Rule::unique('users', 'phone')->ignore($owner->id),
            ],
        ]);

        if ($validated['phone'] === $owner->phone) {
            throw ValidationException::withMessages([
                'phone' => ['Ce numéro est déjà associé à votre compte.'],
            ]);
        }

        $recentOtp = OtpVerification::where('identifier', $validated['phone'])
            ->where('merchant_id', $owner->merchant_id)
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
            'identifier' => $validated['phone'],
            'merchant_id' => $owner->merchant_id,
            'code_hash' => Hash::make($code),
            'attempts' => 0,
            'expires_at' => now()->addMinutes(5),
            'ip_address' => $request->ip(),
        ]);

        $delivery = $this->otpDriver->send($validated['phone'], $code);

        return response()->json([
            'message' => 'Code OTP envoyé au nouveau numéro.',
            'expires_in_minutes' => 5,
            'is_demo' => $delivery['is_demo'],
            'demo_code' => $delivery['demo_code'] ?? null,
        ]);
    }

    public function confirmPhoneOtp(Request $request): JsonResponse
    {
        $owner = $request->user();
        $validated = $request->validate([
            'phone' => [
                'required', 'string', 'max:30',
                Rule::unique('users', 'phone')->ignore($owner->id),
            ],
            'code' => ['required', 'string', 'size:6'],
        ]);

        if ($validated['phone'] === $owner->phone) {
            throw ValidationException::withMessages([
                'phone' => ['Ce numéro est déjà associé à votre compte.'],
            ]);
        }

        $otp = OtpVerification::where('identifier', $validated['phone'])
            ->where('merchant_id', $owner->merchant_id)
            ->whereNull('verified_at')
            ->latest('id')
            ->first();

        if (!$otp || $otp->isExpired()) {
            throw ValidationException::withMessages([
                'code' => ['Code OTP expiré ou introuvable. Demandez un nouveau code.'],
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

        DB::transaction(function () use ($owner, $otp, $validated, $request) {
            $lockedOtp = OtpVerification::whereKey($otp->id)->lockForUpdate()->firstOrFail();
            if ($lockedOtp->verified_at || $lockedOtp->isExpired()) {
                throw ValidationException::withMessages([
                    'code' => ['Code OTP expiré ou déjà utilisé. Demandez un nouveau code.'],
                ]);
            }

            $lockedOwner = User::whereKey($owner->id)->lockForUpdate()->firstOrFail();
            $oldPhone = $lockedOwner->phone;
            $lockedOwner->update(['phone' => $validated['phone']]);
            $lockedOtp->update(['verified_at' => now()]);

            $this->auditService->log(
                actor: $lockedOwner,
                action: 'merchant.owner.phone_updated',
                entity: $lockedOwner,
                oldValues: ['phone' => $oldPhone],
                newValues: ['phone' => $validated['phone']],
                ipAddress: $request->ip()
            );
        });

        return response()->json([
            'message' => 'Numéro de téléphone vérifié et mis à jour.',
            'data' => $this->settingsData($owner->fresh()),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function settingsData(User $owner): array
    {
        $merchant = $owner->merchant;

        return [
            'merchant' => [
                'name' => $merchant->name,
                'category' => $merchant->category,
                'city' => $merchant->city,
                'logo_url' => $merchant->logo_path
                    ? asset('storage/' . $merchant->logo_path)
                    : null,
                'google_review_url' => $merchant->google_review_url,
            ],
            'owner' => [
                'name' => $owner->name,
                'email' => $owner->email,
                'email_verified_at' => $owner->email_verified_at,
                'phone' => $owner->phone,
            ],
        ];
    }
}
