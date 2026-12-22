<?php

namespace App\Http\Controllers\Api\Store;

use App\Http\Controllers\Controller;
use App\Models\Offer;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class StoreOfferController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return $this->payload($this->store($request));
    }

    public function save(Request $request, ?int $id = null): JsonResponse
    {
        $store = $this->store($request);
        $offer = $id ? Offer::where('store_id', $store->id)->findOrFail($id) : new Offer();

        $request->validate(['image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048']);

        $data = Validator::make(json_decode((string) $request->input('data'), true) ?: [], [
            'name' => 'required|string|max:150',
            'description' => 'nullable|string|max:1000',
            'type' => 'required|in:discount,bundle',
            'discount_type' => 'required|in:percent,price',
            'value' => 'required|numeric|min:0.01|max:1000000',
            'starts_at' => 'nullable|date',
            'ends_at' => 'nullable|date',
            'is_active' => 'required|boolean',
            'remove_image' => 'sometimes|boolean',
            'items' => 'required|array|min:1|max:20',
            'items.*.product_id' => 'nullable|integer',
            'items.*.variant_id' => 'nullable|integer',
            'items.*.name' => 'nullable|string|max:100',
            'items.*.quantity' => 'required|integer|min:1|max:50',
        ])->validate();

        $bundle = $data['type'] === 'bundle';
        $discountType = $bundle ? 'price' : $data['discount_type'];
        $products = $this->products($store->id)->keyBy('id');
        $items = [];
        $original = 0;
        $known = true; // هل نقدر نحسب السعر الأصلي؟

        if (! $bundle && count($data['items']) !== 1) {
            $this->fail('خصم الصنف لازم يكون على صنف واحد');
        }

        foreach ($data['items'] as $row) {
            $quantity = $bundle ? (int) $row['quantity'] : 1;
            $productId = $row['product_id'] ?? null;

            if (! $productId) {
                $name = trim($row['name'] ?? '');
                if (! $bundle || $name === '') {
                    $this->fail('اختار الصنف أو اكتب اسمه');
                }
                $known = false;
                $items[] = ['product_id' => null, 'product_variant_id' => null, 'custom_name' => $name, 'quantity' => $quantity];
                continue;
            }

            $product = $products->get($productId) ?? $this->fail('فيه صنف مش موجود في المنيو');
            $variantId = null;
            $price = $product['price'];

            if (count($product['variants'])) {
                $variant = collect($product['variants'])->firstWhere('id', $row['variant_id'] ?? null)
                    ?? $this->fail("اختار حجم {$product['name']}");
                $variantId = $variant['id'];
                $price = $variant['price'];
            }

            $original += (int) round($price * 100) * $quantity;
            $items[] = ['product_id' => $product['id'], 'product_variant_id' => $variantId, 'custom_name' => null, 'quantity' => $quantity];
        }

        if ($bundle && array_sum(array_column($items, 'quantity')) < 2) {
            $this->fail('العرض المجمّع لازم يكون فيه قطعتين على الأقل');
        }

        if ($discountType === 'percent') {
            $value = (int) $data['value'];
            if ($value < 1 || $value > 99 || $value != $data['value']) {
                $this->fail('النسبة لازم تكون رقم صحيح من 1 إلى 99');
            }
        } else {
            $value = (int) round($data['value'] * 100);
            if ($known && $value >= $original) {
                $this->fail('سعر العرض لازم يكون أقل من السعر الأصلي');
            }
        }

        $startsAt = $this->toAppTime($data['starts_at'] ?? null, $store->timezone);
        $endsAt = $this->toAppTime($data['ends_at'] ?? null, $store->timezone);
        if ($startsAt && $endsAt && $endsAt->lte($startsAt)) {
            $this->fail('وقت النهاية لازم يكون بعد وقت البداية');
        }

        $oldImage = $offer->image_path;
        $newImage = $request->file('image')?->store("stores/{$store->id}/offers", 'public');
        $image = $newImage ?? (empty($data['remove_image']) ? $oldImage : null);

        DB::transaction(function () use ($offer, $store, $data, $discountType, $value, $startsAt, $endsAt, $image, $items) {
            $offer->fill([
                'store_id' => $store->id,
                'name' => $data['name'],
                'description' => $data['description'] ?? null,
                'image_path' => $image,
                'type' => $data['type'],
                'discount_type' => $discountType,
                'value' => $value,
                'starts_at' => $startsAt,
                'ends_at' => $endsAt,
                'is_active' => $data['is_active'],
            ])->save();

            $offer->items()->delete();
            $offer->items()->createMany($items);
        });

        if ($oldImage && $oldImage !== $image) {
            Storage::disk('public')->delete($oldImage);
        }

        return $this->payload($store);
    }

    public function toggle(Request $request, int $id): JsonResponse
    {
        $store = $this->store($request);
        $offer = Offer::where('store_id', $store->id)->findOrFail($id);
        $offer->update(['is_active' => ! $offer->is_active]);

        return $this->payload($store);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $store = $this->store($request);
        Offer::where('store_id', $store->id)->findOrFail($id)->delete();

        return $this->payload($store);
    }

    // مالك المتجر بس هو اللي يدير العروض
    private function store(Request $request): object
    {
        $store = DB::table('stores')
            ->where('owner_id', $request->user()->id)
            ->whereNull('deleted_at')
            ->orderBy('id')
            ->first();

        abort_unless($store, 403, 'غير مسموح');

        return $store;
    }

    private function fail(string $message): never
    {
        throw ValidationException::withMessages(['items' => $message]);
    }

    private function toAppTime(?string $value, string $timezone): ?Carbon
    {
        return $value ? Carbon::parse($value, $timezone)->setTimezone(config('app.timezone')) : null;
    }

    private function products(int $storeId): Collection
    {
        $products = DB::table('products')
            ->where('store_id', $storeId)
            ->whereNull('deleted_at')
            ->orderBy('name')
            ->get(['id', 'name', 'base_price']);

        $variants = DB::table('product_variants')
            ->whereIn('product_id', $products->pluck('id'))
            ->orderBy('sort_order')
            ->get(['id', 'product_id', 'name', 'price'])
            ->groupBy('product_id');

        return $products->map(fn ($p) => [
            'id' => (int) $p->id,
            'name' => $p->name,
            'price' => $p->base_price / 100,
            'variants' => $variants->get($p->id, collect())->map(fn ($v) => [
                'id' => (int) $v->id,
                'name' => $v->name,
                'price' => $v->price / 100,
            ])->values()->all(),
        ]);
    }

    private function payload(object $store): JsonResponse
    {
        $products = $this->products($store->id);
        $byId = $products->keyBy('id');
        $timezone = $store->timezone;

        $offers = Offer::with('items')
            ->where('store_id', $store->id)
            ->latest('id')
            ->get()
            ->map(function (Offer $offer) use ($byId, $timezone) {
                $original = 0;
                $known = true;
                $broken = $offer->items->isEmpty();

                $items = $offer->items->map(function ($item) use ($byId, &$original, &$known, &$broken) {
                    $product = $item->product_id ? $byId->get($item->product_id) : null;
                    $price = null;
                    $label = $item->custom_name;

                    if ($product) {
                        $label = $product['name'];
                        if (count($product['variants'])) {
                            $variant = collect($product['variants'])->firstWhere('id', $item->product_variant_id);
                            if ($variant) {
                                $label .= " ({$variant['name']})";
                                $price = $variant['price'];
                            } else {
                                $broken = true;
                            }
                        } else {
                            $price = $product['price'];
                        }
                    } elseif (! $item->custom_name) {
                        $broken = true;
                        $label = 'صنف محذوف';
                    }

                    if ($price === null) {
                        $known = false;
                    } else {
                        $original += $price * $item->quantity;
                    }

                    return [
                        'product_id' => $product ? $item->product_id : null,
                        'variant_id' => $item->product_variant_id,
                        'name' => $item->custom_name ?? '',
                        'label' => $label,
                        'quantity' => $item->quantity,
                    ];
                })->values();

                $value = $offer->discount_type === 'percent' ? $offer->value : $offer->value / 100;
                $final = $offer->discount_type === 'percent'
                    ? ($known ? round($original * (100 - $value) / 100, 2) : null)
                    : $value;

                $status = match (true) {
                    $broken => 'broken',
                    ! $offer->is_active => 'off',
                    $offer->ends_at && $offer->ends_at->isPast() => 'ended',
                    $offer->starts_at && $offer->starts_at->isFuture() => 'soon',
                    default => 'live',
                };

                $local = fn (?Carbon $date) => $date?->copy()->setTimezone($timezone)->format('Y-m-d\TH:i');

                return [
                    'id' => $offer->id,
                    'name' => $offer->name,
                    'description' => $offer->description,
                    'image_url' => $offer->image_path ? Storage::disk('public')->url($offer->image_path) : null,
                    'type' => $offer->type,
                    'discount_type' => $offer->discount_type,
                    'value' => $value,
                    'starts_at' => $local($offer->starts_at),
                    'ends_at' => $local($offer->ends_at),
                    'is_active' => $offer->is_active,
                    'items' => $items,
                    'original_price' => $known ? round($original, 2) : null,
                    'final_price' => $final,
                    'status' => $status,
                ];
            });

        return response()->json(['data' => [
            'currency' => $store->currency,
            'products' => $products->values(),
            'offers' => $offers,
        ]]);
    }
}
