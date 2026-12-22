<?php

namespace App\Models\Concerns;

use App\Models\Store;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;

/**
 * ضيفه في موديل User:  use HasRolesAndStores;
 * ملحوظة: عرّف موديلات Role و Store و StoreMember بنفس أسماء الجداول.
 */
trait HasRolesAndStores
{
    public function platformRoles(): BelongsToMany
    {
        return $this->belongsToMany(\App\Models\Role::class, 'platform_role_user')->withTimestamps();
    }

    public function storeMemberships(): HasMany
    {
        return $this->hasMany(\App\Models\StoreMember::class);
    }

    public function stores(): BelongsToMany
    {
        return $this->belongsToMany(Store::class, 'store_members')
            ->withPivot(['role_id', 'status'])->withTimestamps();
    }

    public function isSuperAdmin(): bool
    {
        return $this->platformRoles->contains('slug', 'super_admin');
    }

    public function hasPlatformPermission(string $slug): bool
    {
        if (! $this->is_active) return false;
        if ($this->isSuperAdmin()) return true;

        return DB::table('platform_role_user as pru')
            ->join('permission_role as pr', 'pr.role_id', '=', 'pru.role_id')
            ->join('permissions as p', 'p.id', '=', 'pr.permission_id')
            ->where('pru.user_id', $this->id)->where('p.slug', $slug)->exists();
    }

    public function hasStorePermission(Store|int $store, string $slug): bool
    {
        if (! $this->is_active) return false;
        if ($this->isSuperAdmin()) return true;

        $storeId = $store instanceof Store ? $store->id : $store;

        return DB::table('store_members as sm')
            ->join('permission_role as pr', 'pr.role_id', '=', 'sm.role_id')
            ->join('permissions as p', 'p.id', '=', 'pr.permission_id')
            ->where('sm.user_id', $this->id)->where('sm.store_id', $storeId)
            ->where('sm.status', 'active')->where('p.slug', $slug)->exists();
    }
}
