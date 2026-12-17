<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class OtpService
{
    /**
     * Cooldown period in seconds before a user can request another OTP
     */
    public const COOLDOWN_SECONDS = 60;

    /**
     * OTP validity lifetime in seconds (5 minutes)
     */
    public const CODE_TTL_SECONDS = 300;

    /**
     * Max requests allowed per phone number per hour
     */
    public const MAX_PER_HOUR = 3;

    /**
     * Max requests allowed per phone number per day
     */
    public const MAX_PER_DAY = 5;

    /**
     * Max requests allowed per IP address per minute
     */
    public const MAX_PER_IP_MINUTE = 5;

    /**
     * Max wrong verification attempts before invalidating the OTP
     */
    public const MAX_VERIFY_ATTEMPTS = 5;

    /**
     * Check rate limits and cooldown for requesting an OTP.
     *
     * @param string $phone Normalized phone (+212XXXXXXXXX)
     * @param string $ip Client IP address
     * @return array{allowed: bool, reason: string|null, retry_after: int|null}
     */
    public function checkLimits(string $phone, string $ip): array
    {
        // 1. Check IP rate limit (max 5 requests per minute)
        $ipKey = "otp_ip_rate:" . md5($ip);
        $ipHits = (int) Cache::get($ipKey, 0);
        if ($ipHits >= self::MAX_PER_IP_MINUTE) {
            return [
                'allowed' => false,
                'reason' => 'Trop de requêtes depuis cette adresse IP. Veuillez patienter une minute.',
                'retry_after' => 60,
            ];
        }

        // 2. Check Cooldown (60 seconds)
        $cooldownKey = "otp_cooldown:" . $phone;
        if (Cache::has($cooldownKey)) {
            $remaining = (int) Cache::get($cooldownKey) - time();
            if ($remaining > 0) {
                return [
                    'allowed' => false,
                    'reason' => "Veuillez patienter {$remaining} secondes avant de demander un nouveau code.",
                    'retry_after' => $remaining,
                ];
            }
        }

        // 3. Check Phone Hourly Limit (max 3/hour)
        $hourKey = "otp_limit_hour:" . $phone;
        $hourHits = (int) Cache::get($hourKey, 0);
        if ($hourHits >= self::MAX_PER_HOUR) {
            return [
                'allowed' => false,
                'reason' => 'Vous avez dépassé la limite de 3 codes par heure. Veuillez réessayer plus tard.',
                'retry_after' => 3600,
            ];
        }

        // 4. Check Phone Daily Limit (max 5/day)
        $dayKey = "otp_limit_day:" . $phone;
        $dayHits = (int) Cache::get($dayKey, 0);
        if ($dayHits >= self::MAX_PER_DAY) {
            return [
                'allowed' => false,
                'reason' => 'Vous avez dépassé la limite quotidienne de 5 codes. Veuillez réessayer demain.',
                'retry_after' => 86400,
            ];
        }

        return ['allowed' => true, 'reason' => null, 'retry_after' => null];
    }

    /**
     * Generate, store, and dispatch a new OTP.
     *
     * @param string $phone Normalized phone (+212XXXXXXXXX)
     * @param string $ip Client IP address
     * @return array{code: string, cooldown_seconds: int}
     */
    public function sendOtp(string $phone, string $ip): array
    {
        // 1. Generate 4-digit numeric code
        // In local development, generate a readable 4-digit code
        $code = (string) mt_rand(1000, 9999);

        // 2. Store code in cache for 5 minutes
        $otpKey = "otp_code:" . $phone;
        Cache::put($otpKey, $code, self::CODE_TTL_SECONDS);

        // Reset verification attempts counter for this fresh code
        Cache::put("otp_attempts:" . $phone, 0, self::CODE_TTL_SECONDS);

        // 3. Set Cooldown for 60 seconds
        $cooldownKey = "otp_cooldown:" . $phone;
        Cache::put($cooldownKey, time() + self::COOLDOWN_SECONDS, self::COOLDOWN_SECONDS);

        // 4. Increment rate counters
        $ipKey = "otp_ip_rate:" . md5($ip);
        Cache::put($ipKey, ((int) Cache::get($ipKey, 0)) + 1, 60);

        $hourKey = "otp_limit_hour:" . $phone;
        Cache::put($hourKey, ((int) Cache::get($hourKey, 0)) + 1, 3600);

        $dayKey = "otp_limit_day:" . $phone;
        Cache::put($dayKey, ((int) Cache::get($dayKey, 0)) + 1, 86400);

        // 5. Dispatch / Send
        // In production: dispatch SMS via provider (Twilio / Infobip / etc.)
        // In development: log to Laravel log for zero-cost inspection
        Log::info("OneFidel OTP Generated for {$phone}: {$code} (Client IP: {$ip})");

        return [
            'code' => $code,
            'cooldown_seconds' => self::COOLDOWN_SECONDS,
        ];
    }

    /**
     * Verify an OTP code provided by the customer.
     *
     * @param string $phone Normalized phone (+212XXXXXXXXX)
     * @param string $inputCode 4-digit string
     * @return array{valid: bool, reason: string|null}
     */
    public function verifyOtp(string $phone, string $inputCode): array
    {
        $otpKey = "otp_code:" . $phone;
        $attemptsKey = "otp_attempts:" . $phone;

        // 1. Check if OTP exists / not expired
        if (!Cache::has($otpKey)) {
            return [
                'valid' => false,
                'reason' => 'Le code de vérification est expiré ou invalide. Veuillez en demander un nouveau.',
            ];
        }

        // 2. Check maximum wrong attempts
        $attempts = (int) Cache::get($attemptsKey, 0);
        if ($attempts >= self::MAX_VERIFY_ATTEMPTS) {
            // Invalidate code permanently on brute-force attempts
            Cache::forget($otpKey);
            Cache::forget($attemptsKey);
            return [
                'valid' => false,
                'reason' => 'Trop de tentatives incorrectes. Le code a été invalidé. Veuillez en demander un nouveau.',
            ];
        }

        $expectedCode = Cache::get($otpKey);

        // 3. Compare codes
        if (trim($inputCode) !== (string) $expectedCode) {
            $newAttempts = $attempts + 1;
            Cache::put($attemptsKey, $newAttempts, self::CODE_TTL_SECONDS);
            $remaining = self::MAX_VERIFY_ATTEMPTS - $newAttempts;

            return [
                'valid' => false,
                'reason' => "Code incorrect. {$remaining} tentative(s) restante(s).",
            ];
        }

        // 4. Code is valid! Clean up cache
        Cache::forget($otpKey);
        Cache::forget($attemptsKey);
        Cache::forget("otp_cooldown:" . $phone);

        return [
            'valid' => true,
            'reason' => null,
        ];
    }
}
