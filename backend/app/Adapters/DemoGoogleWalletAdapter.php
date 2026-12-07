<?php

namespace App\Adapters;

use App\Contracts\WalletProviderInterface;
use App\Models\LoyaltyPass;
use App\Models\Merchant;
use Illuminate\Support\Facades\Log;

class DemoGoogleWalletAdapter implements WalletProviderInterface
{
    public function ensureClassForMerchant(Merchant $merchant): string
    {
        return "demo-gw-class-{$merchant->id}";
    }

    public function createOrUpdatePass(LoyaltyPass $pass): array
    {
        $objectId = $pass->google_wallet_object_id ?: "demo-gw-pass-{$pass->pass_code}";

        return [
            'provider' => 'google_wallet_demo',
            'is_demo' => true,
            'object_id' => $objectId,
            'save_url' => "https://pay.google.com/gp/v/save/demo_{$pass->pass_code}",
            'note' => 'Demo Google Wallet Adapter actif (aucune clé Google Wallet Issuer configurée).',
        ];
    }

    public function sendPassNotification(LoyaltyPass $pass, string $header, string $body): array
    {
        Log::info('[DemoGoogleWalletAdapter] Simulated pass notification', [
            'pass_code' => $pass->pass_code,
            'header' => $header,
            'body' => $body,
        ]);

        return [
            'sent' => true,
            'is_demo' => true,
            'detail' => 'Notification simulée en mode Demo Google Wallet.',
        ];
    }
}
