<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\DB;

/** الـ payload الوحيد اللي الـ frontend بيعتمد عليه لمعرفة مين اليوزر وإيه صلاحياته. */
class UserResource extends JsonResource
{
    public static $wrap = null;

    public function toArray(Request $request): array
    {
        /** @var User $u */
        $u = $this->resource;

        $u->loadMissing([
            'platformRoles.permissions',
            'storeMemberships.store',
            'storeMemberships.role.permissions',
        ]);

        $isSuper = $u->isSuperAdmin();

        $platformPermissions = $isSuper
            ? DB::table('permissions')->where('scope', 'platform')->pluck('slug')
            : $u->platformRoles->flatMap(fn ($r) => $r->permissions->pluck('slug'))->unique()->values();

        $stores = $u->storeMemberships
            ->where('status', 'active')
            ->filter(fn ($m) => $m->store && $m->role)
            ->map(fn ($m) => [
                'id'          => $m->store->id,
                'name'        => $m->store->name,
                'slug'        => $m->store->slug,
                'status'      => $m->store->status,
                'role'        => $m->role->slug,
                'role_name'   => $m->role->name,
                'permissions' => $m->role->permissions->pluck('slug')->values(),
            ])
            ->values();

        return [
            'id'                   => $u->id,
            'name'                 => $u->name,
            'email'                => $u->email,
            'phone'                => $u->phone,
            'locale'               => $u->locale,
            'is_admin'             => $u->platformRoles->isNotEmpty(),
            'is_super_admin'       => $isSuper,
            'platform_roles'       => $u->platformRoles->pluck('slug')->values(),
            'platform_permissions' => $platformPermissions->values(),
            'stores'               => $stores,
        ];
    }
}
