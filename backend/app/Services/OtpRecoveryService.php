<?php

namespace App\Services;

use App\Contracts\OtpServiceInterface;
use App\Models\Customer;
use App\Models\LoyaltyPass;
use App\Models\OtpVerification;
use App\Models\Stand;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class OtpRecoveryService
{
    private const MAX_ATTEMPTS = 5;
    private const EXPIRATION_MINUTES = 5;
    private const COOLDOWN_SECONDS = 60;

    public function __construct(
        private readonly OtpServiceInterface $otpDriver
    ) {}

    /**
     * Generate and send an OTP code for C1 pass recovery.
     *
     * @return array<string, mixed>
     */
    public function requestOtp(string $identifier, string $standCode, ?string $ipAddress = null): array
    {
        $pass = $this->resolveCustomerPass($identifier, $standCode);

        $recentOtp = OtpVerification::where('identifier', $identifier)
            ->where('merchant_id', $pass->merchant_id)
            ->whereNull('verified_at')
            ->where('created_at', '>=', now()->subSeconds(self::COOLDOWN_SECONDS))
            ->exists();

        if ($recentOtp) {
            throw ValidationException::withMessages([
                'identifier' => ['Veuillez patienter 60 secondes avant de redemander un code.'],
            ]);
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        OtpVerification::create([
            'identifier' => $identifier,
            'merchant_id' => $pass->merchant_id,
            'code_hash' => Hash::make($code),
            'attempts' => 0,
            'expires_at' => now()->addMinutes(self::EXPIRATION_MINUTES),
            'ip_address' => $ipAddress,
        ]);

        $delivery = $this->otpDriver->send($identifier, $code);

        return [
            'message' => 'Code OTP envoyé.',
            'expires_in_minutes' => self::EXPIRATION_MINUTES,
            'is_demo' => $delivery['is_demo'],
            'demo_code' => $delivery['demo_code'] ?? null,
        ];
    }

    /**
     * Verify OTP code and return the customer's pass_token.
     *
     * @return array<string, mixed>
     */
    public function verifyOtp(string $identifier, string $standCode, string $code): array
    {
        $pass = $this->resolveCustomerPass($identifier, $standCode);

        $otp = OtpVerification::where('identifier', $identifier)
            ->where('merchant_id', $pass->merchant_id)
            ->whereNull('verified_at')
            ->latest('id')
            ->first();

        if (!$otp || $otp->isExpired()) {
            throw ValidationException::withMessages([
                'code' => ['Code OTP expiré ou introuvable. Veuillez en demander un nouveau.'],
            ]);
        }

        if ($otp->attempts >= self::MAX_ATTEMPTS) {
            throw ValidationException::withMessages([
                'code' => ['Nombre maximal de tentatives atteint. Demandez un nouveau code.'],
            ]);
        }

        if (!Hash::check($code, $otp->code_hash)) {
            $otp->increment('attempts');

            throw ValidationException::withMessages([
                'code' => ['Code OTP invalide.'],
            ]);
        }

        DB::transaction(function () use ($otp) {
            $otp->update(['verified_at' => now()]);
        });

        return [
            'message' => 'Accès récupéré avec succès.',
            'pass_token' => $pass->pass_token,
            'pass_code' => $pass->pass_code,
        ];
    }

    private function resolveCustomerPass(string $identifier, string $standCode): LoyaltyPass
    {
        $stand = Stand::with('assignedMerchant')
            ->where('stand_code', $standCode)
            ->where('status', Stand::STATUS_ASSIGNED)
            ->first();

        if (!$stand || !$stand->assignedMerchant || !$stand->assignedMerchant->isActive()) {
            throw ValidationException::withMessages([
                'stand_code' => ['Stand invalide ou inactif.'],
            ]);
        }

        $customer = Customer::where('phone', $identifier)
            ->orWhere('email', $identifier)
            ->first();

        if (!$customer) {
            throw ValidationException::withMessages([
                'identifier' => ['Aucune carte trouvée pour cet identifiant chez ce commerçant.'],
            ]);
        }

        $pass = LoyaltyPass::where('merchant_id', $stand->assignedMerchant->id)
            ->where('customer_id', $customer->id)
            ->where('status', LoyaltyPass::STATUS_ACTIVE)
            ->first();

        if (!$pass) {
            throw ValidationException::withMessages([
                'identifier' => ['Aucune carte trouvée pour cet identifiant chez ce commerçant.'],
            ]);
        }

        return $pass;
    }
}
