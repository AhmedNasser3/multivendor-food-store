<?php

namespace App\Http\Middleware;

use App\Support\AuthMessages;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** الاستخدام: 'platform.admin' أو 'platform.admin:platform.stores.manage' */
class EnsurePlatformAdmin
{
    public function handle(Request $request, Closure $next, ?string $permission = null): Response
    {
        $user = $request->user();

        abort_if(! $user, 401, AuthMessages::get('unauthenticated'));
        abort_if(! $user->is_active || $user->platformRoles()->doesntExist(), 403, AuthMessages::get('forbidden'));

        if ($permission) {
            abort_unless($user->hasPlatformPermission($permission), 403, AuthMessages::get('forbidden'));
        }

        return $next($request);
    }
}
