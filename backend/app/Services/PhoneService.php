<?php

namespace App\Services;

class PhoneService
{
    /**
     * Canonical country code for Morocco
     */
    public const COUNTRY_CODE = '+212';

    /**
     * Normalize a Moroccan phone number to canonical international format (+212XXXXXXXXX).
     *
     * Handles inputs like:
     * - "06 12 34 56 78" -> "+212612345678"
     * - "07 12 34 56 78" -> "+212712345678"
     * - "612345678"      -> "+212612345678"
     * - "712345678"      -> "+212712345678"
     * - "+212612345678"  -> "+212612345678"
     * - "00212612345678" -> "+212612345678"
     *
     * @param string|null $rawPhone
     * @return string|null Returns normalized E.164 phone or null if invalid
     */
    public function normalize(?string $rawPhone): ?string
    {
        if (empty($rawPhone)) {
            return null;
        }

        // 1. Remove all spaces, dashes, dots, brackets, and parentheses
        $cleaned = preg_replace('/[^\d+]/', '', trim($rawPhone));

        // 2. Remove leading 00 if international prefix
        if (str_starts_with($cleaned, '00212')) {
            $cleaned = '+212' . substr($cleaned, 5);
        } elseif (str_starts_with($cleaned, '212')) {
            $cleaned = '+212' . substr($cleaned, 3);
        }

        // 3. Extract national digits
        $nationalDigits = '';
        if (str_starts_with($cleaned, '+212')) {
            $nationalDigits = substr($cleaned, 4);
        } elseif (str_starts_with($cleaned, '0')) {
            // Local 10-digit format starting with 06 or 07
            $nationalDigits = substr($cleaned, 1);
        } else {
            // Raw digits without 0 or prefix
            $nationalDigits = $cleaned;
        }

        // Strip any remaining non-digit
        $nationalDigits = preg_replace('/\D/', '', $nationalDigits);

        // 4. Validate Moroccan Mobile Rules:
        // Must be exactly 9 digits, starting with 6 or 7
        // (05 is fixed landline and rejected for SMS OTP)
        if (strlen($nationalDigits) !== 9) {
            return null;
        }

        $firstDigit = $nationalDigits[0];
        if ($firstDigit !== '6' && $firstDigit !== '7') {
            return null;
        }

        return self::COUNTRY_CODE . $nationalDigits;
    }

    /**
     * Check if the provided phone is a valid Moroccan mobile number.
     *
     * @param string|null $rawPhone
     * @return bool
     */
    public function isValid(?string $rawPhone): bool
    {
        return $this->normalize($rawPhone) !== null;
    }

    /**
     * Format a normalized phone number for human-readable display.
     * Example: "+212612345678" -> "+212 6 12 34 56 78"
     *
     * @param string|null $phone
     * @return string
     */
    public function formatDisplay(?string $phone): string
    {
        $normalized = $this->normalize($phone);
        if (!$normalized) {
            return $phone ?? '';
        }

        // Normalized format: +212XXXXXXXXX (length 13)
        $digits = substr($normalized, 4); // 9 digits
        return sprintf(
            '+212 %s %s %s %s %s',
            substr($digits, 0, 1),
            substr($digits, 1, 2),
            substr($digits, 3, 2),
            substr($digits, 5, 2),
            substr($digits, 7, 2)
        );
    }
}
