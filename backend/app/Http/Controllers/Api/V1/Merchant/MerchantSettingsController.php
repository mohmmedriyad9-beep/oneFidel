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
use Illuminate\Support\Facades\URL;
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
        $emailNeedsVerification = !empty($data['email'])
            && ($owner->email !== $data['email'] || !$owner->email_verified_at);
        $oldLogoPath = $merchant->logo_path;
        $newLogoPath = $request->file('logo')?->store('logos', 'public');

        try {
            DB::transaction(function () use ($owner, $merchant, $data, $newLogoPath, $request) {
                $oldValues = $merchant->only([
                    'name', 'category', 'city', 'google_review_url', 'logo_path',
                ]);
                $oldValues['owner_name'] = $owner->name;
                $oldValues['owner_email'] = $owner->email;

                $merchant->update([
                    'name' => $data['name'],
                    'category' => $data['category'],
                    'city' => $data['city'] ?? null,
                    'google_review_url' => $data['google_review_url'] ?? null,
                    ...($newLogoPath ? ['logo_path' => $newLogoPath] : []),
                ]);
                $ownerUpdates = [
                    'name' => $data['owner_name'],
                    'email' => $data['email'] ?? null,
                ];
                if ($owner->email !== ($data['email'] ?? null)) {
                    $ownerUpdates['email_verified_at'] = null;
                }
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
                        'owner_email' => $owner->email,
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

        $message = 'Paramètres du commerçant mis à jour.';
        if ($emailNeedsVerification && in_array(config('mail.default'), ['log', 'array'], true)) {
            $message .= ' L’envoi Gmail n’est pas configuré. Ajoutez les paramètres SMTP Gmail dans le fichier backend/.env.';
        } elseif ($emailNeedsVerification) {
            $verificationUrl = URL::temporarySignedRoute(
                'merchant.email.verify',
                now()->addHour(),
                ['user' => $owner->id, 'hash' => sha1((string) $owner->email)]
            );

            try {
                Mail::raw(
                    "Bonjour {$owner->name},\n\nCliquez sur le lien suivant pour vérifier votre adresse e-mail et activer la connexion avec votre e-mail :\n{$verificationUrl}\n\nCe lien expire dans une heure.",
                    function ($mail) use ($owner) {
                        $mail->to($owner->email)->subject('OneFidel — Vérification de votre adresse e-mail');
                    }
                );
                $message .= ' Un e-mail de vérification vient de vous être envoyé.';
            } catch (\Throwable $error) {
                Log::warning('[MerchantEmailVerification] Mail send failed', [
                    'user_id' => $owner->id,
                    'error' => $error->getMessage(),
                ]);
                $message .= ' L’e-mail de vérification n’a pas pu être envoyé. Vérifiez la configuration e-mail.';
            }
        }

        return response()->json([
            'message' => $message,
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
