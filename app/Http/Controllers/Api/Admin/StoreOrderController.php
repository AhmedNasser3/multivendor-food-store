<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Support\StoreAdmin;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class StoreOrderController extends Controller
{
    private const STATUSES = 'pending,accepted,preparing,ready,out_for_delivery,completed,cancelled,rejected';

    public function index(Request $request, int $store)
    {
        StoreAdmin::store($store);
        $q = DB::table('orders')->join('users', 'users.id', '=', 'orders.customer_id')
            ->where('orders.store_id', $store)
            ->select('orders.*', 'users.name as customer_name', 'users.phone as customer_phone');

        if ($request->filled('status')) $q->where('orders.status', $request->string('status'));
        if ($request->filled('q')) {
            $like = '%' . $request->string('q') . '%';
            $q->where(fn ($w) => $w->where('order_number', 'like', $like)->orWhere('users.name', 'like', $like)->orWhere('users.phone', 'like', $like));
        }
        $page = $q->orderByDesc('orders.id')->paginate(20);

        return response()->json(['rows' => $page->items(), 'page' => $page->currentPage(), 'pages' => $page->lastPage(), 'total' => $page->total()]);
    }

    public function show(int $store, int $id)
    {
        $order = $this->order($store, $id);
        $items = DB::table('order_items')->where('order_id', $id)->get();
        $options = DB::table('order_item_options')->whereIn('order_item_id', $items->pluck('id'))->get()->groupBy('order_item_id');
        $items->each(fn ($i) => $i->options = $options->get($i->id, collect())->values());

        return response()->json([
            'order' => $order,
            'customer' => DB::table('users')->where('id', $order->customer_id)->first(['name', 'phone', 'email']),
            'items' => $items,
            'history' => DB::table('order_status_histories')->where('order_id', $id)->orderBy('id')->get(),
            'payments' => DB::table('payments')->where('order_id', $id)->get(['id', 'method', 'status', 'amount', 'provider']),
            'delivery' => DB::table('deliveries')->where('order_id', $id)->first(),
        ]);
    }

    public function store(Request $request, int $store)
    {
        $s = StoreAdmin::store($store);
        $data = $request->validate([
            'customer_phone' => 'required|string', 'type' => 'required|in:pickup,delivery,dine_in',
            'payment_method' => 'required|in:cash,card,wallet', 'table_number' => 'nullable|string|max:20',
            'address' => 'nullable|required_if:type,delivery|string|max:500', 'customer_notes' => 'nullable|string|max:1000',
            'items' => 'required|array|min:1', 'items.*.product_id' => 'required|integer',
            'items.*.variant_id' => 'nullable|integer', 'items.*.quantity' => 'required|integer|min:1|max:999',
        ]);
        $customer = DB::table('users')->whereNull('deleted_at')->where('phone', $data['customer_phone'])->first()
            ?? StoreAdmin::fail('customer_phone', 'مفيش عميل مسجل بالرقم ده');

        $id = DB::transaction(function () use ($data, $s, $store, $customer) {
            $lines = [];
            foreach ($data['items'] as $item) {
                $p = DB::table('products')->where('store_id', $store)->whereNull('deleted_at')->where('id', $item['product_id'])->first()
                    ?? StoreAdmin::fail('items', 'منتج مش تبع المتجر');
                $hasVariants = DB::table('product_variants')->where('product_id', $p->id)->exists();
                $v = empty($item['variant_id']) ? null
                    : DB::table('product_variants')->where('product_id', $p->id)->where('id', $item['variant_id'])->first();
                if ($hasVariants && ! $v) StoreAdmin::fail('items', "اختار حجم للمنتج: {$p->name}");
                $price = $v ? $v->price : $p->base_price;
                $lines[] = ['product_id' => $p->id, 'product_variant_id' => $v?->id, 'product_name' => $p->name,
                    'variant_name' => $v?->name, 'unit_price' => $price, 'quantity' => $item['quantity'],
                    'line_total' => $price * $item['quantity'], 'created_at' => now(), 'updated_at' => now()];
            }
            $subtotal = array_sum(array_column($lines, 'line_total'));
            $tax = (int) round($subtotal * $s->tax_rate / 100);
            $fee = $data['type'] === 'delivery' ? $s->delivery_fee : 0;
            $total = $subtotal + $tax + $fee;
            $commission = (int) round($subtotal * $s->commission_rate / 100);

            $id = DB::table('orders')->insertGetId([
                'order_number' => 'A' . now()->format('ymd') . Str::upper(Str::random(6)),
                'store_id' => $store, 'customer_id' => $customer->id, 'type' => $data['type'],
                'payment_method' => $data['payment_method'], 'table_number' => $data['table_number'] ?? null,
                'delivery_address' => $data['type'] === 'delivery' ? json_encode(['text' => $data['address']], JSON_UNESCAPED_UNICODE) : null,
                'customer_notes' => $data['customer_notes'] ?? null,
                'subtotal' => $subtotal, 'tax_amount' => $tax, 'delivery_fee' => $fee, 'total_amount' => $total,
                'commission_amount' => $commission, 'store_net_amount' => $total - $commission, 'currency' => $s->currency,
                'placed_at' => now(), 'created_at' => now(), 'updated_at' => now(),
            ]);
            DB::table('order_items')->insert(array_map(fn ($l) => $l + ['order_id' => $id], $lines));
            DB::table('order_status_histories')->insert(['order_id' => $id, 'to_status' => 'pending', 'changed_by' => auth()->id()]);
            StoreAdmin::log($store, 'order.create', 'orders', $id);

            return $id;
        });

        return response()->json(['id' => $id], 201);
    }

    public function update(Request $request, int $store, int $id)
    {
        $order = $this->order($store, $id);
        $data = $request->validate([
            'status' => 'required|in:' . self::STATUSES,
            'payment_status' => 'required|in:unpaid,paid,partially_refunded,refunded,failed',
            'table_number' => 'nullable|string|max:20', 'customer_notes' => 'nullable|string|max:1000',
            'note' => 'nullable|string|max:255',
        ]);
        $note = $data['note'] ?? null;
        unset($data['note']);

        DB::transaction(function () use ($data, $note, $order, $store, $id) {
            if ($data['status'] !== $order->status) {
                $stamp = ['accepted' => 'accepted_at', 'preparing' => 'preparing_at', 'ready' => 'ready_at',
                    'completed' => 'completed_at', 'cancelled' => 'cancelled_at'][$data['status']] ?? null;
                if ($stamp) $data[$stamp] = now();
                if ($data['status'] === 'cancelled') $data += ['cancelled_by' => auth()->id(), 'cancellation_reason' => $note];
                DB::table('order_status_histories')->insert(['order_id' => $id, 'from_status' => $order->status,
                    'to_status' => $data['status'], 'changed_by' => auth()->id(), 'note' => $note]);
            }
            DB::table('orders')->where('id', $id)->update($data + ['updated_at' => now()]);
            StoreAdmin::log($store, 'order.update', 'orders', $id);
        });

        return response()->json(['ok' => true]);
    }

    public function destroy(int $store, int $id)
    {
        $this->order($store, $id);
        if (DB::table('payments')->where('order_id', $id)->exists()) {
            StoreAdmin::fail('id', 'الطلب عليه مدفوعات، ألغيه بدل ما تحذفه');
        }
        try {
            DB::transaction(function () use ($store, $id) {
                $items = DB::table('order_items')->where('order_id', $id)->pluck('id');
                DB::table('order_item_options')->whereIn('order_item_id', $items)->delete();
                DB::table('order_items')->where('order_id', $id)->delete();
                DB::table('order_status_histories')->where('order_id', $id)->delete();
                DB::table('deliveries')->where('order_id', $id)->delete();
                DB::table('orders')->where('id', $id)->delete();
                StoreAdmin::log($store, 'order.delete', 'orders', $id);
            });
        } catch (QueryException $e) {
            if ($e->getCode() !== '23000') throw $e;
            StoreAdmin::fail('id', 'الطلب مرتبط ببيانات تانية، ألغيه بدل ما تحذفه');
        }

        return response()->json(['ok' => true]);
    }

    private function order(int $store, int $id): object
    {
        StoreAdmin::store($store);
        $order = DB::table('orders')->where('store_id', $store)->where('id', $id)->first();
        abort_if(! $order, 404);

        return $order;
    }
}
