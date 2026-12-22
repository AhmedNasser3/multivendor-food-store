<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\Store;
use App\Models\StoreMember;
use App\Models\User;
use App\Support\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminUserController extends Controller
{
    public function index(Request $request)
    {
        $v = $request->validate([
            'type' => ['nullable', 'in:customers,staff,admins'],
            'q'    => ['nullable', 'string', 'max:100'],
        ]);
        $type = $v['type'] ?? null;

        $page = User::with('platformRoles')
            ->when($type === 'customers', fn ($q) => $q->whereDoesntHave('platformRoles')->whereDoesntHave('storeMemberships'))
            ->when($type === 'staff', fn ($q) => $q->whereHas('storeMemberships'))
            ->when($type === 'admins', fn ($q) => $q->whereHas('platformRoles'))
            ->when($v['q'] ?? null, fn ($q, $t) => $q->where(fn ($w) => $w
                ->where('name', 'like', "%{$t}%")->orWhere('email', 'like', "%{$t}%")->orWhere('phone', 'like', "%{$t}%")))
            ->latest()->paginate(18);

        $members = DB::table('store_members as m')
            ->join('stores as s', 's.id', '=', 'm.store_id')
            ->join('roles as r', 'r.id', '=', 'm.role_id')
            ->whereNull('s.deleted_at')
            ->whereIn('m.user_id', $page->getCollection()->pluck('id'))
            ->get(['m.user_id', 'm.store_id', 'm.role_id', 's.name as store', 's.owner_id', 'r.name as role'])
            ->groupBy('user_id');

        return response()->json([
            'data' => $page->getCollection()->map(fn (User $u) => [
                'id' => $u->id, 'name' => $u->name, 'email' => $u->email, 'phone' => $u->phone,
                'is_active' => $u->is_active,
                'platform_role_id' => $u->platformRoles->first()?->id,
                'platform_role' => $u->platformRoles->first()?->name,
                'stores' => ($members[$u->id] ?? collect())->map(fn ($m) => [
                    'store_id' => $m->store_id, 'store' => $m->store, 'role_id' => $m->role_id,
                    'role' => $m->role, 'is_primary_owner' => $m->owner_id == $u->id,
                ])->values(),
            ]),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()],
        ]);
    }

    public function options()
    {
        return response()->json([
            'roles' => Role::with('permissions:id,name')->get(['id', 'name', 'slug', 'scope']),
            'stores' => Store::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function active(Request $request, User $user)
    {
        $this->guardTarget($request, $user);
        $on = $request->validate(['is_active' => ['required', 'boolean']])['is_active'];
        $user->forceFill(['is_active' => $on])->save();

        if (! $on) {
            $user->tokens()->delete();
            DB::table('sessions')->where('user_id', $user->id)->delete();
        }
        ActivityLog::record($request->user()->id, $on ? 'user.unblocked' : 'user.blocked', $user);

        return response()->noContent();
    }

    public function platformRole(Request $request, User $user)
    {
        $this->guardTarget($request, $user);
        $id = $request->validate(['role_id' => ['nullable', 'exists:roles,id']])['role_id'] ?? null;
        abort_if($id && Role::findOrFail($id)->scope !== Role::SCOPE_PLATFORM, 422, 'الدور ليس دور منصة');

        $user->platformRoles()->sync($id ? [$id => ['assigned_by' => $request->user()->id]] : []);
        ActivityLog::record($request->user()->id, 'user.platform_role', $user);

        return response()->noContent();
    }

    public function setStore(Request $request, User $user, Store $store)
    {
        $this->guardTarget($request, $user);
        $id = $request->validate(['role_id' => ['required', 'exists:roles,id']])['role_id'];
        abort_if(Role::findOrFail($id)->scope !== Role::SCOPE_STORE, 422, 'الدور ليس دور متجر');
        abort_if($store->owner_id === $user->id, 422, 'لا يمكن تغيير دور المالك الأساسي');

        StoreMember::updateOrCreate(
            ['store_id' => $store->id, 'user_id' => $user->id],
            ['role_id' => $id, 'status' => 'active'],
        );
        ActivityLog::record($request->user()->id, 'user.store_role', $user, $store->id);

        return response()->noContent();
    }

    public function removeStore(Request $request, User $user, Store $store)
    {
        $this->guardTarget($request, $user);
        abort_if($store->owner_id === $user->id, 422, 'لا يمكن إزالة المالك الأساسي');

        StoreMember::where('store_id', $store->id)->where('user_id', $user->id)->delete();
        ActivityLog::record($request->user()->id, 'user.store_removed', $user, $store->id);

        return response()->noContent();
    }

    /** ممنوع تعدّل نفسك، وممنوع تعدّل أدمن إلا لو معاك صلاحية إدارة المشرفين */
    private function guardTarget(Request $request, User $user): void
    {
        $actor = $request->user();
        abort_if($actor->id === $user->id, 422, 'لا يمكنك تعديل حسابك');
        abort_if($user->platformRoles()->exists() && ! $actor->hasPlatformPermission('platform.admins.manage'), 403, 'ليست لديك صلاحية');
    }
}
