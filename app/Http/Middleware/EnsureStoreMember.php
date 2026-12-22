<?php

namespace App\Http\Middleware;

use App\Models\Store;
use App\Models\StoreMember;
use App\Support\AuthMessages;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** الاستخدام: 'store.member' أو 'store.member:store.menu.manage' (المسار لازم فيه {store}) */
class EnsureStoreMember
{
    public function handle(Request $request, Closure $next, ?string $permission = null): Response
    {
        $user = $request->user();
        abort_if(! $user, 401, AuthMessages::get('unauthenticated'));

        $store = $request->route('store');
        if (! $store instanceof Store) {
            $store = Store::findOrFail($store);
        }

        $member = StoreMember::with('role')
            ->where('store_id', $store->id)
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->first();

        abort_if(! $user->is_active || ! $member, 403, AuthMessages::get('forbidden'));

        if ($permission) {
            abort_unless($user->hasStorePermission($store, $permission), 403, AuthMessages::get('forbidden'));
        }

        $request->attributes->set('store_member', $member);

        return $next($request);
    }
}
