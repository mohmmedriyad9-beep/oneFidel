<?php

namespace App\Contracts;

interface OtpServiceInterface
{
    /**
     * Deliver a 6-digit OTP code to a phone number or email.
     *
     * @return array{sent: bool, is_demo: bool, demo_code?: string|null}
     */
    public function send(string $identifier, string $code): array;
}
