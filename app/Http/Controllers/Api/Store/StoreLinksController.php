<?php

namespace App\Http\Controllers\Api\Store;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StoreLinksController extends Controller
{
    private const FIELDS = ['whatsapp', 'facebook_url', 'instagram_url', 'tiktok_url', 'website_url'];

    public function show(Request $request): JsonResponse
    {
        return $this->payload($this->storeId($request));
    }

    public function update(Request $request): JsonResponse
    {
        $id = $this->storeId($request);
        $url = 'nullable|url:http,https|max:255';

        $data = $request->validate([
            'whatsapp' => ['nullable', 'string', 'max:20', 'regex:/^\+?[0-9 ]{8,19}$/'],
            'facebook_url' => $url,
            'instagram_url' => $url,
            'tiktok_url' => $url,
            'website_url' => $url,
        ]);

        DB::table('stores')->where('id', $id)->update($data + ['updated_at' => now()]);

        return $this->payload($id);
    }

    private function storeId(Request $request): int
    {
        $id = DB::table('stores')
            ->where('owner_id', $request->user()->id)
            ->whereNull('deleted_at')
            ->orderBy('id')
            ->value('id');

        abort_unless($id, 403, 'غير مسموح');

        return (int) $id;
    }

    private function payload(int $id): JsonResponse
    {
        $store = DB::table('stores')->where('id', $id)->first([...self::FIELDS, 'slug', 'status']);

        return response()->json(['data' => $store]);
    }
}
