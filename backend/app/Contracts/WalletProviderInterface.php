<?php

namespace App\Contracts;

use App\Models\LoyaltyPass;
use App\Models\Merchant;

interface WalletProviderInterface
{
    /**
     * Ensure a loyalty class exists for the merchant and return its external class ID.
     */
    public function ensureClassForMerchant(Merchant $merchant): string;

    /**
     * Create or sync a customer's loyalty pass and return wallet metadata + save URL.
     *
     * @return array{provider: string, is_demo: bool, object_id: string, save_url: string, note?: string}
     */
    public function createOrUpdatePass(LoyaltyPass $pass): array;

    /**
     * Send a pass notification message (subject to provider limits, e.g. Google Wallet 3/24h cap).
     *
     * @return array{sent: bool, is_demo: bool, detail: string}
     */
    public function sendPassNotification(LoyaltyPass $pass, string $header, string $body): array;
}
