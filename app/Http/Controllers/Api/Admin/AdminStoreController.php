<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\StoreResource;
use App\Models\Store;
use App\Support\ActivityLog;
use Illuminate\Http\Request;

class AdminStoreController extends Controller
{
    private const WITH = ['owner:id,name,email,phone', 'storeType'];

    public function index(Request $request)
    {
        $v = $request->validate([
            'status' => ['nullable', 'in:pending,active,suspended,closed'],
            'q'      => ['nullable', 'string', 'max:100'],
        ]);

        return StoreResource::collection(
            Store::with(self::WITH)
                ->when($v['status'] ?? null, fn ($q, $s) => $q->where('status', $s))
                ->when($v['q'] ?? null, fn ($q, $t) => $q->where(fn ($w) => $w
                    ->where('name', 'like', "%{$t}%")->orWhere('phone', 'like', "%{$t}%")->orWhere('city', 'like', "%{$t}%")))
                ->latest()->paginate(18)
        )->additional(['counts' => Store::selectRaw('status, count(*) c')->groupBy('status')->pluck('c', 'status')]);
    }

    /** قبول / رفض / إيقاف / إعادة تفعيل */
    public function status(Request $request, Store $store): StoreResource
    {
        $data = $request->validate([
            'status' => ['required', 'in:active,suspended,closed'],
            'reason' => ['nullable', 'required_unless:status,active', 'string', 'max:255'],
        ]);
        $active = $data['status'] === Store::STATUS_ACTIVE;

        $store->update([
            'status'            => $data['status'],
            'suspension_reason' => $active ? null : $data['reason'],
            'approved_at'       => $active ? ($store->approved_at ?? now()) : $store->approved_at,
            'approved_by'       => $active ? ($store->approved_by ?? $request->user()->id) : $store->approved_by,
        ]);

        ActivityLog::record($request->user()->id, 'store.' . $data['status'], $store, $store->id);

        return new StoreResource($store->load(self::WITH));
    }

    public function destroy(Request $request, Store $store)
    {
        ActivityLog::record($request->user()->id, 'store.deleted', $store, $store->id);
        $store->delete();

        return response()->noContent();
    }
}
