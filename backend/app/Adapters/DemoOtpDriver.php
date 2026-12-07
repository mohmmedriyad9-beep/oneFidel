<?php

namespace App\Adapters;

use App\Contracts\OtpServiceInterface;
use Illuminate\Support\Facades\Log;

class DemoOtpDriver implements OtpServiceInterface
{
    public function send(string $identifier, string $code): array
    {
        Log::info('[DemoOtpDriver] OTP generated', [
            'identifier' => $identifier,
            'code' => $code,
        ]);

        return [
            'sent' => true,
            'is_demo' => true,
            'demo_code' => app()->environment(['local', 'testing']) ? $code : null,
        ];
    }
}
