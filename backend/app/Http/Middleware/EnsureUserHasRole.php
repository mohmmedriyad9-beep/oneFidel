<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasRole
{
    /**
     * Enforce role-based access control and active account status.
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json(['message' => 'Non authentifié.'], 401);
        }

        if (!$user->is_active) {
            return response()->json(['message' => 'Votre compte est désactivé.'], 403);
        }

        if (($user->isMerchantOwner() || $user->isStaff()) && (!$user->merchant || !$user->merchant->isActive())) {
            return response()->json(['message' => 'Le compte commerçant est inactif ou suspendu.'], 403);
        }

        if ($user->isStaff() && !$user->merchant->isWithinWorkingHours()) {
            return response()->json([
                'message' => "Accès scanner fermé hors horaires d'ouverture.",
            ], 403);
        }

        if (!in_array($user->role, $roles, true)) {
            return response()->json(['message' => 'Accès refusé pour ce rôle.'], 403);
        }

        return $next($request);
    }
}
