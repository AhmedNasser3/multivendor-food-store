<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class FavoriteStoreController extends Controller
{
    public function index(Request $request)
    {
        $stores = DB::table('store_favorites as f')
            ->join('stores as s', 's.id', '=', 'f.store_id')
            ->where('f.user_id', $request->user()->id)
            ->where('s.status', 'active')
            ->whereNull('s.deleted_at')
            ->orderByDesc('f.created_at')
            ->get(['s.id', 's.slug', 's.name', 's.logo_path'])
            ->map(fn ($s) => [
                'id' => $s->id,
                'slug' => $s->slug,
                'name' => $s->name,
                'logo_url' => $s->logo_path ? Storage::disk('public')->url($s->logo_path) : null,
            ]);

        return response()->json(['data' => $stores]);
    }

    public function toggle(Request $request, string $slug)
    {
        $storeId = DB::table('stores')->where('slug', $slug)->whereNull('deleted_at')->value('id');
        abort_unless($storeId, 404, 'المتجر غير موجود');

        $key = ['user_id' => $request->user()->id, 'store_id' => $storeId];

        if (DB::table('store_favorites')->where($key)->delete()) {
            return response()->json(['data' => ['saved' => false]]);
        }

        DB::table('store_favorites')->insertOrIgnore($key + ['created_at' => now(), 'updated_at' => now()]);

        return response()->json(['data' => ['saved' => true]]);
    }
}
