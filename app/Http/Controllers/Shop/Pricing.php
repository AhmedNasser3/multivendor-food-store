<?php

namespace App\Http\Controllers\Shop;

use Illuminate\Support\Facades\DB;

// كل الأسعار بتتحسب هنا من الداتابيز، عمرنا ما ناخد سعر من الفرونت
class Pricing
{
    public static function offer(int $id): array
    {
        $o = DB::table('offers')->where('id', $id)->whereNull('deleted_at')->first();
        abort_if(! $o || ! $o->is_active || ($o->starts_at && $o->starts_at > now())
            || ($o->ends_at && $o->ends_at <= now()), 422, 'العرض انتهى أو غير متاح');

        $original = 0;
        foreach (DB::table('offer_items')->where('offer_id', $id)->get() as $row) {
            if (! $row->product_id) {
                abort_if($o->discount_type === 'percent' || ! $row->custom_name, 422, 'العرض غير متاح');
                continue;
            }
            $p = DB::table('products')->where('id', $row->product_id)->whereNull('deleted_at')->where('is_available', true)->first();
            abort_if(! $p, 422, 'صنف في العرض غير متاح');
            $price = $p->base_price;
            if (DB::table('product_variants')->where('product_id', $p->id)->exists()) {
                $v = DB::table('product_variants')->where('id', $row->product_variant_id)->where('is_available', true)->first();
                abort_if(! $v, 422, 'حجم في العرض غير متاح');
                $price = $v->price;
            }
            $original += $price * $row->quantity;
        }
        $price = $o->discount_type === 'percent' ? (int) round($original * (100 - $o->value) / 100) : (int) $o->value;

        return ['offer' => $o, 'price' => $price];
    }

    public static function line(array $in): array
    {
        if (! empty($in['offer_id'])) {
            ['offer' => $o, 'price' => $unit] = self::offer((int) $in['offer_id']);
            $qty = (int) ($in['quantity'] ?? 1);

            return [
                'product' => (object) ['id' => null, 'store_id' => $o->store_id, 'name' => $o->name],
                'offer_id' => $o->id, 'variant' => null, 'quantity' => $qty, 'notes' => $in['notes'] ?? null,
                'unit_price' => $unit, 'line_total' => $unit * $qty, 'options' => [],
            ];
        }

        $p = DB::table('products')->where('id', $in['product_id'])->whereNull('deleted_at')->first();
        abort_if(! $p || ! $p->is_available, 422, 'المنتج غير متاح حاليًا');

        $variants = DB::table('product_variants')->where('product_id', $p->id)->get();
        $variant = null;
        if ($variants->isNotEmpty()) {
            $variant = $variants->firstWhere('id', $in['variant_id'] ?? null);
            abort_if(! $variant || ! $variant->is_available, 422, "اختار حجم متاح لـ {$p->name}");
        }

        $ids = collect($in['options'] ?? [])->map(fn ($i) => (int) $i)->unique()->sort()->values();
        $groups = DB::table('option_groups')
            ->join('product_option_group as pg', 'pg.option_group_id', '=', 'option_groups.id')
            ->where('pg.product_id', $p->id)->select('option_groups.*')->get();
        $options = DB::table('options')->whereIn('option_group_id', $groups->pluck('id'))
            ->whereIn('id', $ids)->where('is_available', true)->get();
        abort_if($options->count() !== $ids->count(), 422, 'في إضافة غير متاحة');

        foreach ($groups as $g) {
            $n = $options->where('option_group_id', $g->id)->count();
            $min = max($g->min_select, $g->is_required ? 1 : 0);
            abort_if($n < $min || $n > $g->max_select, 422, "راجع اختيارات: {$g->name}");
        }

        $unit = max(0, ($variant->price ?? $p->base_price) + $options->sum('price_delta'));
        $qty = (int) ($in['quantity'] ?? 1);

        return [
            'product' => $p, 'variant' => $variant, 'quantity' => $qty,
            'notes' => $in['notes'] ?? null, 'unit_price' => $unit, 'line_total' => $unit * $qty,
            'options' => $options->map(fn ($o) => [
                'option_id' => $o->id, 'option_name' => $o->name, 'price_delta' => $o->price_delta,
                'group_name' => $groups->firstWhere('id', $o->option_group_id)->name,
            ])->values()->all(),
        ];
    }

    public static function cartInputs(int $cartId): array
    {
        return DB::table('cart_items')->where('cart_id', $cartId)->get()->map(fn ($i) => [
            'item_id' => $i->id, 'offer_id' => $i->offer_id, 'product_id' => $i->product_id, 'variant_id' => $i->product_variant_id,
            'quantity' => $i->quantity, 'notes' => $i->notes,
            'options' => DB::table('cart_item_options')->where('cart_item_id', $i->id)->pluck('option_id')->all(),
        ])->all();
    }

    public static function store(int $id): object
    {
        $s = DB::table('stores')->where('id', $id)->whereNull('deleted_at')->first();
        abort_if(! $s || $s->status !== 'active', 422, 'المتجر غير متاح');
        return $s;
    }
}
