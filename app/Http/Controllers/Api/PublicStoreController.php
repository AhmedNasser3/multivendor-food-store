<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/** كل اللي بيظهر للعميل: المتاجر المفعّلة بس، ومن غير أي بيانات داخلية. */
class PublicStoreController extends Controller
{
    public function home(): JsonResponse
    {
        $stores = $this->activeStores()->orderByDesc('rating_avg')->orderByDesc('id')->limit(200)->get();
        $hours = DB::table('store_opening_hours')->whereIn('store_id', $stores->pluck('id'))->get()->groupBy('store_id');

        return response()->json(['data' => [
            'stores' => $stores->map(fn ($s) => $this->card($s, $hours->get($s->id, collect())))->values(),
            'offers' => $this->liveOffers($stores)->take(20)->values(),
            'products' => $this->latestProducts($stores),
            // كل الأقسام: الفرونت هو اللي بيفرّق حسب is_active
            'store_types' => DB::table('store_types')->orderBy('sort_order')->orderBy('id')
                ->get(['id', 'name', 'name_en', 'icon', 'is_active']),
        ]]);
    }

    public function show(string $slug): JsonResponse
    {
        $store = $this->activeStores()->where('slug', $slug)->first();
        abort_unless($store, 404);

        $hours = DB::table('store_opening_hours')->where('store_id', $store->id)
            ->orderBy('day_of_week')->orderBy('opens_at')->get();

        $categories = DB::table('categories')->where('store_id', $store->id)
            ->where('is_active', true)->whereNull('deleted_at')
            ->orderBy('sort_order')->orderBy('id')->get();

        $products = DB::table('products')->where('store_id', $store->id)
            ->whereIn('category_id', $categories->pluck('id'))->whereNull('deleted_at')
            ->orderBy('sort_order')->orderBy('id')->get();

        $ids = $products->pluck('id');
        $variants = DB::table('product_variants')->whereIn('product_id', $ids)
            ->where('is_available', true)->orderBy('sort_order')->get()->groupBy('product_id');
        $links = DB::table('product_option_group')->whereIn('product_id', $ids)
            ->orderBy('sort_order')->get()->groupBy('product_id');
        $groupIds = $links->flatten(1)->pluck('option_group_id')->unique();
        $groups = DB::table('option_groups')->where('store_id', $store->id)
            ->whereIn('id', $groupIds)->get()->keyBy('id');
        $options = DB::table('options')->whereIn('option_group_id', $groupIds)
            ->where('is_available', true)->orderBy('sort_order')->get()->groupBy('option_group_id');

        $map = fn ($p) => [
            'id' => (int) $p->id,
            'slug' => $p->slug,
            'name' => $p->name,
            'description' => $p->description,
            'image_url' => $this->url($p->image_path),
            'price' => $p->base_price / 100,
            'is_available' => (bool) $p->is_available,
            'is_featured' => (bool) $p->is_featured,
            'prep_minutes' => $p->prep_minutes,
            'calories' => $p->calories,
            'variants' => $variants->get($p->id, collect())
                ->map(fn ($v) => ['id' => (int) $v->id, 'name' => $v->name, 'price' => $v->price / 100])->values(),
            'groups' => $links->get($p->id, collect())
                ->map(function ($link) use ($groups, $options) {
                    $group = $groups->get($link->option_group_id);

                    return $group ? [
                        'id' => (int) $group->id,
                        'name' => $group->name,
                        'is_required' => (bool) $group->is_required,
                        'max_select' => (int) $group->max_select,
                        'options' => $options->get($group->id, collect())
                            ->map(fn ($o) => ['id' => (int) $o->id, 'name' => $o->name, 'price' => $o->price_delta / 100])->values(),
                    ] : null;
                })->filter()->values(),
        ];

        return response()->json(['data' => $this->card($store, $hours) + [
            'email' => $store->email,
            'address' => $store->address_line,
            'latitude' => $store->latitude,
            'longitude' => $store->longitude,
            'facebook_url' => $store->facebook_url,
            'instagram_url' => $store->instagram_url,
            'tiktok_url' => $store->tiktok_url,
            'website_url' => $store->website_url,
            'min_order' => $store->min_order_amount / 100,
            'delivery_fee' => $store->delivery_fee / 100,
            'hours' => $hours->map(fn ($h) => [
                'day' => (int) $h->day_of_week,
                'opens_at' => $h->opens_at ? substr($h->opens_at, 0, 5) : null,
                'closes_at' => $h->closes_at ? substr($h->closes_at, 0, 5) : null,
                'is_closed' => (bool) $h->is_closed,
            ])->values(),
            'categories' => $categories->map(fn ($c) => [
                'id' => (int) $c->id,
                'name' => $c->name,
                'description' => $c->description,
                'image_url' => $this->url($c->image_path),
                'products' => $products->where('category_id', $c->id)->map($map)->values(),
            ])->values(),
            'offers' => $this->liveOffers(collect([$store]))->values(),
        ]]);
    }

    private function latestProducts(Collection $stores): Collection
    {
        $byId = $stores->keyBy('id');
        // شوية أصناف من كل قسم، عشان "الرائجة" متبقاش كلها من قسم واحد
        $products = $stores->groupBy('store_type_id')->flatMap(fn ($group) => DB::table('products')
            ->join('categories', 'categories.id', '=', 'products.category_id')
            ->whereIn('products.store_id', $group->pluck('id'))
            ->where('categories.is_active', true)->whereNull('categories.deleted_at')
            ->where('products.is_available', true)->whereNull('products.deleted_at')
            ->orderByDesc('products.is_featured')->orderByDesc('products.id')
            ->limit(12)->get(['products.*']))->values();
        $sizes = DB::table('product_variants')->whereIn('product_id', $products->pluck('id'))
            ->where('is_available', true)->get()->groupBy('product_id');

        return $products->map(function ($p) use ($byId, $sizes) {
            $store = $byId->get($p->store_id);

            return [
                'id' => (int) $p->id,
                'slug' => $p->slug,
                'name' => $p->name,
                'image_url' => $this->url($p->image_path),
                'price' => ($sizes->has($p->id) ? $sizes->get($p->id)->min('price') : $p->base_price) / 100,
                'currency' => $store->currency,
                'store' => ['slug' => $store->slug, 'name' => $store->name],
            ];
        })->values();
    }

    private function activeStores()
    {
        return DB::table('stores')->where('status', 'active')->whereNull('deleted_at');
    }

    private function url(?string $path): ?string
    {
        return $path ? Storage::disk('public')->url($path) : null;
    }

    private function card(object $s, Collection $hours): array
    {
        return [
            'slug' => $s->slug,
            'type_id' => isset($s->store_type_id) ? (int) $s->store_type_id : null,
            'name' => $s->name,
            'description' => $s->description,
            'logo_url' => $this->url($s->logo_path),
            'cover_url' => $this->url($s->cover_path),
            'phone' => $s->phone,
            'whatsapp' => $this->whatsapp($s->whatsapp),
            'city' => $s->city,
            'area' => $s->area,
            'currency' => $s->currency,
            'rating' => $s->rating_count ? (float) $s->rating_avg : null,
            'rating_count' => (int) $s->rating_count,
            'prep_minutes' => (int) $s->avg_prep_minutes,
            'pickup' => (bool) $s->supports_pickup,
            'delivery' => (bool) $s->supports_delivery,
            'dine_in' => (bool) $s->supports_dine_in,
            'is_accepting' => (bool) $s->is_accepting_orders,
            'is_open' => $this->isOpen($hours, $s->timezone),
        ];
    }

    // wa.me محتاج رقم دولي من غير + أو أصفار في الأول
    private function whatsapp(?string $number): ?string
    {
        $digits = preg_replace('/\D/', '', (string) $number);
        if (str_starts_with($digits, '00')) {
            $digits = substr($digits, 2);
        } elseif (preg_match('/^05\d{8}$/', $digits)) {
            $digits = '966' . substr($digits, 1); // سعودي
        } elseif (preg_match('/^01\d{9}$/', $digits)) {
            $digits = '2' . $digits; // مصري
        }

        return $digits ?: null;
    }

    private function isOpen(Collection $hours, string $timezone): ?bool
    {
        if ($hours->isEmpty()) {
            return null;
        }

        $now = Carbon::now($timezone);
        $time = $now->format('H:i:s');
        $today = $now->dayOfWeek;
        $yesterday = ($today + 6) % 7;

        return $hours->contains(function ($h) use ($time, $today, $yesterday) {
            if ($h->is_closed || ! $h->opens_at || ! $h->closes_at) {
                return false;
            }
            $overnight = $h->closes_at <= $h->opens_at;

            if ((int) $h->day_of_week === $today) {
                return $time >= $h->opens_at && ($overnight || $time < $h->closes_at);
            }

            return $overnight && (int) $h->day_of_week === $yesterday && $time < $h->closes_at;
        });
    }

    private function liveOffers(Collection $stores): Collection
    {
        $byStore = $stores->keyBy('id');
        $now = now();

        $offers = DB::table('offers')->whereIn('store_id', $byStore->keys())
            ->where('is_active', true)->whereNull('deleted_at')
            ->where(fn ($q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', $now))
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>', $now))
            ->orderByDesc('id')->limit(100)->get();

        $items = DB::table('offer_items')->whereIn('offer_id', $offers->pluck('id'))->get()->groupBy('offer_id');
        $productIds = $items->flatten(1)->pluck('product_id')->filter()->unique();
        $products = DB::table('products')->whereIn('id', $productIds)->whereNull('deleted_at')
            ->where('is_available', true)->get()->keyBy('id');
        $variants = DB::table('product_variants')->whereIn('product_id', $productIds)->get()->groupBy('product_id');

        return $offers->map(function ($offer) use ($byStore, $items, $products, $variants) {
            $rows = $items->get($offer->id, collect());
            if ($rows->isEmpty()) {
                return null;
            }

            $labels = [];
            $original = 0;
            $known = true;
            $image = $offer->image_path;

            foreach ($rows as $row) {
                if (! $row->product_id) {
                    if (! $row->custom_name) {
                        return null;
                    }
                    $labels[] = "{$row->quantity} × {$row->custom_name}";
                    $known = false;
                    continue;
                }

                $product = $products->get($row->product_id);
                if (! $product) {
                    return null; // صنف اتحذف أو مش متاح: العرض يختفي
                }

                $price = $product->base_price;
                $label = $product->name;
                $sizes = $variants->get($product->id, collect());
                if ($sizes->isNotEmpty()) {
                    $size = $sizes->first(fn ($v) => $v->id == $row->product_variant_id && $v->is_available);
                    if (! $size) {
                        return null;
                    }
                    $price = $size->price;
                    $label .= " ({$size->name})";
                }

                $labels[] = "{$row->quantity} × {$label}";
                $original += $price * $row->quantity;
                $image ??= $product->image_path;
            }

            $percent = $offer->discount_type === 'percent';
            if ($percent && ! $known) {
                return null;
            }
            $final = $percent ? (int) round($original * (100 - $offer->value) / 100) : $offer->value;
            if ($known && $final >= $original) {
                return null; // السعر الأصلي نزل عن سعر العرض
            }

            $store = $byStore->get($offer->store_id);

            return [
                'id' => (int) $offer->id,
                'name' => $offer->name,
                'description' => $offer->description,
                'image_url' => $this->url($image),
                'items' => $labels,
                'original_price' => $known ? $original / 100 : null,
                'final_price' => $final / 100,
                'percent' => $percent ? (int) $offer->value : null,
                'ends_at' => $offer->ends_at
                    ? Carbon::parse($offer->ends_at, config('app.timezone'))->setTimezone($store->timezone)->format('Y-m-d H:i')
                    : null,
                'currency' => $store->currency,
                'store' => ['slug' => $store->slug, 'name' => $store->name],
            ];
        })->filter()->values();
    }
}
