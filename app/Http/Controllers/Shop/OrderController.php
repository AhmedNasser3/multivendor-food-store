<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderController extends Controller
{
    private const TYPES = ['pickup' => 'supports_pickup', 'delivery' => 'supports_delivery', 'dine_in' => 'supports_dine_in'];

    public function options(int $storeId)
    {
        $s = Pricing::store($storeId);
        return [
            'name' => $s->name, 'accepting' => (bool) $s->is_accepting_orders,
            'types' => array_keys(array_filter(self::TYPES, fn ($col) => $s->$col)),
            'delivery_fee' => $s->delivery_fee, 'min_order' => $s->min_order_amount, 'tax_rate' => (float) $s->tax_rate,
            'tables' => DB::table('store_tables')->where('store_id', $storeId)->where('is_active', true)
                ->get(['label', 'seats', 'area']),
        ];
    }

    public function store(Request $r)
    {
        $d = $r->validate([
            'store_id' => 'required|integer',
            'type' => 'required|in:pickup,delivery,dine_in',
            'notes' => 'nullable|string|max:500',
            'table_number' => 'required_if:type,dine_in|nullable|string|max:20',
            'scheduled_for' => 'required_if:type,dine_in|nullable|date|after:now',
            'address' => 'required_if:type,delivery|nullable|array',
            'address.recipient_name' => 'required_if:type,delivery|string|max:100',
            'address.phone' => 'required_if:type,delivery|string|max:20',
            'address.city' => 'required_if:type,delivery|string|max:100',
            'address.street' => 'required_if:type,delivery|string|max:255',
            'address.area' => 'nullable|string|max:100',
            'address.building' => 'nullable|string|max:100',
            // شراء مباشر: من غير ما يلمس السلة
            'buy_now' => 'nullable|array',
            'buy_now.product_id' => 'nullable|integer',
            'buy_now.offer_id' => 'nullable|integer',
            'buy_now.variant_id' => 'nullable|integer',
            'buy_now.quantity' => 'required_with:buy_now|integer|min:1|max:50',
            'buy_now.options' => 'array',
        ]);
        $userId = $r->user()->id;

        return DB::transaction(function () use ($d, $userId) {
            // القفل بيمنع الطلب المزدوج وحجز نفس الترابيزة مرتين
            DB::table('stores')->where('id', $d['store_id'])->lockForUpdate()->first();
            $s = Pricing::store($d['store_id']);
            abort_if(! $s->is_accepting_orders, 422, 'المتجر مش بيستقبل طلبات دلوقتي');
            abort_if(! $s->{self::TYPES[$d['type']]}, 422, 'الخدمة دي مش متاحة في المتجر ده');

            $cart = null;
            if (! empty($d['buy_now'])) {
                $inputs = [$d['buy_now']];
            } else {
                $cart = DB::table('carts')->where(['user_id' => $userId, 'store_id' => $s->id])->first();
                $inputs = $cart ? Pricing::cartInputs($cart->id) : [];
            }
            abort_if(! $inputs, 422, 'السلة فاضية');

            abort_if(collect($inputs)->contains(fn ($i) => empty($i['product_id']) && empty($i['offer_id'])), 422, 'منتج غير صالح');
            $lines = collect($inputs)->map(fn ($i) => Pricing::line($i));
            abort_if($lines->contains(fn ($l) => $l['product']->store_id != $s->id), 422, 'منتج من متجر مختلف');
            $subtotal = $lines->sum('line_total');
            abort_if($subtotal < $s->min_order_amount, 422, 'الحد الأدنى للطلب '.($s->min_order_amount / 100).' ج.م');

            $when = empty($d['scheduled_for']) ? null
                : Carbon::parse($d['scheduled_for'])->setTimezone(config('app.timezone'));
            $table = null;
            if ($d['type'] === 'dine_in') {
                $table = $d['table_number'];
                abort_if(! DB::table('store_tables')->where(['store_id' => $s->id, 'label' => $table, 'is_active' => true])->exists(), 422, 'الترابيزة غير موجودة');
                $taken = DB::table('orders')->where(['store_id' => $s->id, 'table_number' => $table])
                    ->whereNotIn('status', ['cancelled', 'rejected', 'completed'])
                    ->where('scheduled_for', '>', $when->copy()->subMinutes(90))
                    ->where('scheduled_for', '<', $when->copy()->addMinutes(90))->exists();
                abort_if($taken, 422, 'الترابيزة محجوزة في الوقت ده');
            }

            $delivery = $d['type'] === 'delivery';
            $fee = $delivery ? $s->delivery_fee : 0;
            $tax = (int) round($subtotal * $s->tax_rate / 100);
            $commission = (int) round($subtotal * $s->commission_rate / 100);
            $total = $subtotal + $fee + $tax;

            $orderId = DB::table('orders')->insertGetId([
                'order_number' => 'O'.date('ymd').Str::upper(Str::random(8)),
                'store_id' => $s->id, 'customer_id' => $userId, 'type' => $d['type'],
                'subtotal' => $subtotal, 'delivery_fee' => $fee, 'tax_amount' => $tax, 'total_amount' => $total,
                'commission_amount' => $commission, 'store_net_amount' => $total - $commission,
                'currency' => $s->currency, 'customer_notes' => $d['notes'] ?? null, 'table_number' => $table,
                'delivery_address' => $delivery ? json_encode($d['address'], JSON_UNESCAPED_UNICODE) : null,
                'scheduled_for' => $when, 'placed_at' => now(), 'created_at' => now(), 'updated_at' => now(),
            ]);

            foreach ($lines as $l) {
                $itemId = DB::table('order_items')->insertGetId([
                    'order_id' => $orderId, 'product_id' => $l['product']->id, 'product_variant_id' => $l['variant']->id ?? null,
                    'product_name' => $l['product']->name, 'variant_name' => $l['variant']->name ?? null,
                    'unit_price' => $l['unit_price'], 'quantity' => $l['quantity'], 'line_total' => $l['line_total'],
                    'notes' => $l['notes'], 'created_at' => now(), 'updated_at' => now(),
                ]);
                foreach ($l['options'] as $o) {
                    DB::table('order_item_options')->insert($o + ['order_item_id' => $itemId]);
                }
            }
            DB::table('order_status_histories')->insert(['order_id' => $orderId, 'to_status' => 'pending', 'changed_by' => $userId]);
            if ($delivery) {
                DB::table('deliveries')->insert(['order_id' => $orderId, 'fee' => $fee, 'created_at' => now(), 'updated_at' => now()]);
            }
            if ($cart) {
                DB::table('carts')->where('id', $cart->id)->delete();
            }

            return response()->json(['id' => $orderId], 201);
        });
    }

    public function index(Request $r)
    {
        return DB::table('orders as o')->join('stores as s', 's.id', '=', 'o.store_id')
            ->where('o.customer_id', $r->user()->id)->orderByDesc('o.id')->limit(50)
            ->get(['o.*', 's.name as store_name'])
            ->each(fn ($o) => $o->items = DB::table('order_items')->where('order_id', $o->id)->get());
    }

    public function cancel(Request $r, int $id)
    {
        DB::transaction(function () use ($r, $id) {
            $o = DB::table('orders')->where(['id' => $id, 'customer_id' => $r->user()->id])->lockForUpdate()->first();
            abort_if(! $o, 404);
            abort_if($o->status !== 'pending', 422, 'مينفعش تلغي الطلب بعد ما المتجر قبله');
            DB::table('orders')->where('id', $id)->update(['status' => 'cancelled', 'cancelled_at' => now(), 'cancelled_by' => $r->user()->id]);
            DB::table('order_status_histories')->insert(['order_id' => $id, 'from_status' => 'pending', 'to_status' => 'cancelled', 'changed_by' => $r->user()->id]);
        });
        return response()->noContent();
    }
}
