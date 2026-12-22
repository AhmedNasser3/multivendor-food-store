<?php

namespace App\Http\Controllers\Api\Store;

use App\Http\Controllers\Controller;
use App\Http\Resources\StoreResource;
use App\Models\Store;
use App\Models\StoreMember;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StoreWorkspaceController extends Controller
{
    /** بيانات المتجر + دوري وصلاحياتي فيه (EnsureStoreMember ضمن إني عضو نشط) */
    public function show(Request $request, Store $store): JsonResponse
    {
        /** @var StoreMember $member */
        $member = $request->attributes->get('store_member');
        $member->loadMissing('role.permissions');

        return response()->json([
            'store'       => (new StoreResource($store->load('storeType')))->resolve(),
            'my_role'     => $member->role->slug,
            'permissions' => $member->role->permissions->pluck('slug')->values(),
        ]);
    }
}
