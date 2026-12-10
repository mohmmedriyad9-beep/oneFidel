<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Auth\LoginRequest;
use App\Http\Resources\V1\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->validated();
        $identifier = trim((string) ($credentials['identifier'] ?? $credentials['email']));
        $emailIdentifier = mb_strtolower($identifier);

        $user = User::with('merchant')
            ->where(function ($q) use ($identifier, $emailIdentifier) {
                $q->whereRaw('LOWER(email) = ?', [$emailIdentifier])
                    ->orWhere('phone', $identifier);
            })
            ->first();

        if (!$user || !$user->password || !Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'message' => 'Identifiants invalides.',
            ], 401);
        }

        if (
            $user
            && $user->isMerchantOwner()
            && $user->email
            && mb_strtolower($identifier) === mb_strtolower($user->email)
            && !$user->email_verified_at
        ) {
            return response()->json([
                'message' => 'Vérifiez votre adresse e-mail depuis le message reçu avant de vous connecter avec celle-ci.',
            ], 403);
        }

        if (!$user->is_active) {
            return response()->json([
                'message' => 'Votre compte est désactivé.',
            ], 403);
        }

        if (($user->isMerchantOwner() || $user->isStaff()) && (!$user->merchant || !$user->merchant->isActive())) {
            return response()->json([
                'message' => 'Le compte commerçant est inactif ou suspendu.',
            ], 403);
        }

        if ($user->isStaff() && !$user->isWithinWorkingHours()) {
            return response()->json([
                'message' => "Accès scanner fermé hors horaires d'ouverture.",
            ], 403);
        }

        $token = $user->createToken('auth-token', [$user->role])->plainTextToken;

        return response()->json([
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => new UserResource($user),
        ]);
    }

    public function verifyMerchantEmail(Request $request, User $user, string $hash)
    {
        abort_unless($user->isMerchantOwner() && $user->email, 403, 'Lien de vérification invalide.');
        abort_unless(hash_equals(sha1((string) $user->email), $hash), 403, 'Cette adresse e-mail a changé.');
        abort_unless(URL::hasValidSignature($request), 403, 'Lien de vérification expiré ou invalide.');

        if (!$user->email_verified_at) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        $frontendUrl = rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/');

        return redirect()->away($frontendUrl . '/login?email_verified=1');
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Déconnexion réussie.',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load('merchant');

        return response()->json([
            'user' => new UserResource($user),
        ]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150'],
        ]);

        $email = $validated['email'];
        $user = User::where('email', $email)->where('is_active', true)->first();
        $demoResetUrl = null;

        if ($user) {
            $plainToken = Str::random(48);
            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $email],
                ['token' => Hash::make($plainToken), 'created_at' => now()]
            );

            $frontendUrl = rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/');
            $resetUrl = "{$frontendUrl}/reset-password?token={$plainToken}&email=" . urlencode($email);

            try {
                Mail::raw(
                    "Bonjour {$user->name},\n\nCliquez sur ce lien pour réinitialiser votre mot de passe OneFidel :\n{$resetUrl}\n\nCe lien expire dans 60 minutes.",
                    function ($message) use ($email) {
                        $message->to($email)->subject('OneFidel — Réinitialisation du mot de passe');
                    }
                );
            } catch (\Throwable $e) {
                Log::warning('[ForgotPassword] Mail send failed, logged instead', ['error' => $e->getMessage()]);
            }

            if (app()->environment(['local', 'testing'])) {
                $demoResetUrl = $resetUrl;
            }
        }

        return response()->json([
            'message' => 'Si cette adresse email existe, un lien de réinitialisation a été envoyé.',
            'demo_reset_url' => $demoResetUrl,
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'max:100', 'confirmed'],
        ]);

        $record = DB::table('password_reset_tokens')
            ->where('email', $validated['email'])
            ->first();

        if (
            !$record
            || now()->subMinutes(60)->gt($record->created_at)
            || !Hash::check($validated['token'], $record->token)
        ) {
            throw ValidationException::withMessages([
                'token' => ['Lien de réinitialisation invalide ou expiré.'],
            ]);
        }

        $user = User::where('email', $validated['email'])->firstOrFail();

        DB::transaction(function () use ($user, $validated) {
            $user->update([
                'password' => Hash::make($validated['password']),
                'email_verified_at' => $user->email_verified_at ?? now(),
            ]);
            $user->tokens()->delete();
            DB::table('password_reset_tokens')->where('email', $validated['email'])->delete();
        });

        return response()->json([
            'message' => 'Mot de passe réinitialisé avec succès. Vous pouvez vous connecter.',
        ]);
    }
}
