<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Contracts\WalletProviderInterface;
use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Public\RequestOtpRequest;
use App\Http\Requests\V1\Public\VerifyOtpRequest;
use App\Models\LoyaltyPass;
use App\Services\OtpRecoveryService;
use Illuminate\Http\JsonResponse;

class CustomerPortalController extends Controller
{
    public function __construct(
        private readonly WalletProviderInterface $walletProvider,
        private readonly OtpRecoveryService $otpService
    ) {}

    public function showPass(string $passToken): JsonResponse
    {
        $pass = LoyaltyPass::with([
            'customer',
            'merchant.stands',
            'merchant.rewards' => fn ($q) => $q->where('is_active', true)->orderBy('points_required'),
            'loyaltyProgram',
        ])
            ->where('pass_token', $passToken)
            ->where('status', LoyaltyPass::STATUS_ACTIVE)
            ->firstOrFail();

        $merchant = $pass->merchant;
        $program = $pass->loyaltyProgram;
        $standCode = $merchant->stands->first()?->stand_code;
        $frontendUrl = rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/');
        $referralLink = $standCode
            ? "{$frontendUrl}/s/{$standCode}?ref={$pass->referral_code}"
            : null;

        $whatsappText = $referralLink
            ? rawurlencode("Rejoins le programme de fidélité {$merchant->name} et profite d'une récompense dès ton 1er achat : {$referralLink}")
            : null;

        return response()->json([
            'pass' => [
                'id' => $pass->id,
                'pass_code' => $pass->pass_code,
                'pass_token' => $pass->pass_token,
                'referral_code' => $pass->referral_code,
                'referral_link' => $referralLink,
                'whatsapp_share_url' => $whatsappText ? "https://wa.me/?text={$whatsappText}" : null,
                'points_balance' => $pass->points_balance,
                'stamps_count' => $pass->stamps_count,
                'completed_cycles_count' => $pass->completed_cycles_count,
                'last_visit_at' => $pass->last_visit_at?->toISOString(),
            ],
            'customer' => [
                'full_name' => $pass->customer->full_name,
            ],
            'merchant' => [
                'id' => $merchant->id,
                'name' => $merchant->name,
                'category' => $merchant->category,
                'city' => $merchant->city,
                'logo_path' => $merchant->logo_path,
                'google_review_url' => $merchant->google_review_url,
            ],
            'loyalty_program' => [
                'mode' => $program->mode,
                'points_dh_unit' => $program->points_dh_unit,
                'points_per_unit' => $program->points_per_unit,
                'tampons_target' => $program->tampons_target,
                'tampon_reward_label' => $program->tampon_reward_label,
                'referral_sponsor_reward' => $program->referral_sponsor_reward,
                'referral_welcome_reward' => $program->referral_welcome_reward,
            ],
            'rewards' => $merchant->rewards->map(fn ($r) => [
                'id' => $r->id,
                'title' => $r->title,
                'points_required' => $r->points_required,
                'discount_dh' => $r->discount_dh,
            ]),
        ]);
    }

    public function walletLink(string $passToken): JsonResponse
    {
        $pass = LoyaltyPass::with(['customer', 'merchant', 'loyaltyProgram'])
            ->where('pass_token', $passToken)
            ->where('status', LoyaltyPass::STATUS_ACTIVE)
            ->firstOrFail();

        return response()->json([
            'wallet' => $this->walletProvider->createOrUpdatePass($pass),
        ]);
    }

    public function requestOtp(RequestOtpRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $result = $this->otpService->requestOtp(
            identifier: $validated['identifier'],
            standCode: $validated['stand_code'],
            ipAddress: $request->ip()
        );

        return response()->json($result);
    }

    public function verifyOtp(VerifyOtpRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $result = $this->otpService->verifyOtp(
            identifier: $validated['identifier'],
            standCode: $validated['stand_code'],
            code: $validated['code']
        );

        return response()->json($result);
    }
}
