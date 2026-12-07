<?php

namespace App\Services;

use App\Contracts\WalletProviderInterface;
use App\Models\Customer;
use App\Models\LoyaltyPass;
use App\Models\Referral;
use App\Models\Stand;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CustomerRegistrationService
{
    public function __construct(
        private readonly WalletProviderInterface $walletProvider
    ) {}

    /**
     * Register a customer on an active merchant stand and issue a LoyaltyPass.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function registerForStand(string $standCode, array $data): array
    {
        $stand = Stand::with('assignedMerchant.loyaltyProgram')
            ->where('stand_code', $standCode)
            ->first();

        if (
            !$stand
            || $stand->status !== Stand::STATUS_ASSIGNED
            || !$stand->assignedMerchant
            || !$stand->assignedMerchant->isActive()
            || !$stand->assignedMerchant->loyaltyProgram
            || !$stand->assignedMerchant->loyaltyProgram->is_active
        ) {
            throw ValidationException::withMessages([
                'stand' => ['Ce stand n’est pas actif ou n’est attribué à aucun commerçant.'],
            ]);
        }

        $merchant = $stand->assignedMerchant;
        $program = $merchant->loyaltyProgram;

        return DB::transaction(function () use ($merchant, $program, $data) {
            $customer = $this->findOrCreateCustomer($data);

            $existingPass = LoyaltyPass::where('merchant_id', $merchant->id)
                ->where('customer_id', $customer->id)
                ->first();

            if ($existingPass) {
                throw new HttpResponseException(response()->json([
                    'message' => 'Un compte fidélité existe déjà pour ce numéro/email chez ce commerçant. Veuillez récupérer votre carte via OTP.',
                    'require_otp_recovery' => true,
                ], 409));
            }

            $pass = LoyaltyPass::create([
                'merchant_id' => $merchant->id,
                'customer_id' => $customer->id,
                'loyalty_program_id' => $program->id,
                'pass_code' => $this->generateUniqueCode('OF-P-', 'pass_code', 10),
                'pass_token' => Str::random(64),
                'referral_code' => $this->generateUniqueCode('REF-', 'referral_code', 8),
                'points_balance' => 0,
                'stamps_count' => 0,
                'completed_cycles_count' => 0,
                'status' => LoyaltyPass::STATUS_ACTIVE,
            ]);

            if (!empty($data['referral_code'])) {
                $this->attachPendingReferral($pass, $merchant->id, $customer->id, $data['referral_code'], $program);
            }

            $wallet = $this->walletProvider->createOrUpdatePass($pass);
            $pass->update(['google_wallet_object_id' => $wallet['object_id']]);

            return [
                'pass' => $pass->load(['customer', 'merchant', 'loyaltyProgram']),
                'wallet' => $wallet,
            ];
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function findOrCreateCustomer(array $data): Customer
    {
        $customer = null;

        if (!empty($data['phone'])) {
            $customer = Customer::where('phone', $data['phone'])->first();
        }

        if (!$customer && !empty($data['email'])) {
            $customer = Customer::where('email', $data['email'])->first();
        }

        if ($customer) {
            return $customer;
        }

        return Customer::create([
            'full_name' => $data['full_name'],
            'phone' => $data['phone'] ?? null,
            'email' => $data['email'] ?? null,
            'date_of_birth' => $data['date_of_birth'] ?? null,
        ]);
    }

    private function attachPendingReferral(
        LoyaltyPass $referredPass,
        int $merchantId,
        int $customerId,
        string $referralCode,
        mixed $program
    ): void {
        $sponsorPass = LoyaltyPass::where('merchant_id', $merchantId)
            ->where('referral_code', $referralCode)
            ->where('status', LoyaltyPass::STATUS_ACTIVE)
            ->first();

        if (!$sponsorPass || $sponsorPass->customer_id === $customerId) {
            return;
        }

        Referral::create([
            'merchant_id' => $merchantId,
            'sponsor_pass_id' => $sponsorPass->id,
            'referred_pass_id' => $referredPass->id,
            'status' => Referral::STATUS_PENDING,
            'sponsor_reward_value' => $program->referral_sponsor_reward,
            'welcome_reward_value' => $program->referral_welcome_reward,
        ]);
    }

    private function generateUniqueCode(string $prefix, string $column, int $randomLength): string
    {
        do {
            $code = $prefix . Str::upper(Str::random($randomLength));
        } while (LoyaltyPass::where($column, $code)->exists());

        return $code;
    }
}
