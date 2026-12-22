<?php

namespace App\Http\Controllers\Api\Store;

use App\Http\Controllers\Controller;
use App\Http\Requests\Store\UpdateStoreOperationsRequest;
use App\Models\Store;
use App\Support\StoreSchedule;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StoreOperationsController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return $this->payload($this->store($request));
    }

    public function update(UpdateStoreOperationsRequest $request): JsonResponse
    {
        $store = $this->store($request);
        $data = $request->validated();
        $tables = $data['tables'];
        unset($data['tables']);

        DB::transaction(function () use ($store, $data, $tables) {
            $store->forceFill(['operations' => json_encode($data, JSON_UNESCAPED_UNICODE)])->save();

            $mine = fn () => DB::table('store_tables')->where('store_id', $store->id);
            $ids = $mine()->pluck('id')->all();
            $keep = array_intersect(array_filter(array_column($tables, 'id')), $ids);
            $mine()->whereNotIn('id', $keep)->delete();
            // أسماء مؤقتة عشان تبديل الترقيم ما يخبطش في unique
            foreach ($keep as $id) $mine()->where('id', $id)->update(['label' => "~$id"]);

            foreach ($tables as $t) {
                $row = [
                    'label' => $t['label'], 'seats' => $t['seats'], 'area' => $t['area'] ?? null,
                    'is_active' => $t['is_active'], 'updated_at' => now(),
                ];
                if (in_array($t['id'] ?? null, $keep)) {
                    $mine()->where('id', $t['id'])->update($row);
                } else {
                    DB::table('store_tables')->insert($row + ['store_id' => $store->id, 'created_at' => now()]);
                }
            }
        });

        return $this->payload($store->refresh());
    }

    private function store(Request $request): Store
    {
        return Store::where('owner_id', $request->user()->id)->oldest('id')->firstOrFail();
    }

    private function payload(Store $store): JsonResponse
    {
        $ops = json_decode($store->getRawOriginal('operations') ?? '', true) ?: [
            'open' => true,
            'hours' => array_fill(0, 7, ['off' => false, 'all' => false, 'periods' => [['from' => '09:00', 'to' => '23:00']]]),
            'exceptions' => [],
            'services' => [
                'pickup' => ['on' => true, 'eta' => null],
                'dine' => ['on' => false],
                'delivery' => ['on' => false, 'fee' => null, 'min' => null, 'free' => null, 'eta' => null],
            ],
        ];

        $tables = DB::table('store_tables')->where('store_id', $store->id)->orderBy('id')
            ->get(['id', 'label', 'seats', 'area', 'is_active'])
            ->map(fn ($t) => [...(array) $t, 'is_active' => (bool) $t->is_active]);

        return response()->json(['data' => $ops + [
            'tables' => $tables,
            'is_open_now' => $store->getRawOriginal('operations') ? StoreSchedule::isOpen($ops) : false,
        ]]);
    }
}
