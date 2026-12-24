<?php

namespace App\Http\Controllers\Api\Store;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StoreSalesController extends Controller
{
    private const FLOW = [
        'pickup'   => ['pending', 'accepted', 'preparing', 'ready', 'completed'],
        'dine_in'  => ['pending', 'accepted', 'preparing', 'ready', 'completed'],
        'delivery' => ['pending', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'completed'],
    ];

    private function storeId(Request $r): int
    {
        $uid = $r->user()->id;
        $id = DB::table('stores')->whereNull('deleted_at')->where('owner_id', $uid)->value('id')
            ?? DB::table('store_members')->where(['user_id' => $uid, 'status' => 'active'])->value('store_id');
        abort_unless($id, 403, 'مفيش متجر مربوط بحسابك');
        return $id;
    }

    // المسموح: أي خطوة لقدام، أو إلغاء/رفض. الطلب المنتهي مقفول
    private function next(object $o): array
    {
        $flow = self::FLOW[$o->type] ?? self::FLOW['pickup'];
        $i = array_search($o->status, $flow, true);
        if ($i === false || $o->status === 'completed') return [];
        $next = array_slice($flow, $i + 1);
        if ($o->status === 'pending') $next[] = 'rejected';
        $next[] = 'cancelled';
        return $next;
    }

    private function like(string $q): string
    {
        return '%' . addcslashes($q, '%_\\') . '%';
    }

    public function orders(Request $r)
    {
        $f = $r->validate([
            'q' => 'nullable|string|max:60', 'status' => 'nullable|string|max:20',
            'type' => 'nullable|in:pickup,delivery,dine_in', 'customer' => 'nullable|integer',
            'from' => 'nullable|date', 'to' => 'nullable|date', 'per_page' => 'nullable|integer|in:10,25,50',
        ]);
        $sid = $this->storeId($r);

        $base = DB::table('orders as o')->join('users as u', 'u.id', '=', 'o.customer_id')
            ->where('o.store_id', $sid)
            ->when($f['type'] ?? null, fn ($q, $v) => $q->where('o.type', $v))
            ->when($f['customer'] ?? null, fn ($q, $v) => $q->where('o.customer_id', $v))
            ->when($f['from'] ?? null, fn ($q, $v) => $q->whereDate('o.created_at', '>=', $v))
            ->when($f['to'] ?? null, fn ($q, $v) => $q->whereDate('o.created_at', '<=', $v))
            ->when($f['q'] ?? null, fn ($q, $v) => $q->where(fn ($w) => $w
                ->where('o.order_number', 'like', $this->like($v))
                ->orWhere('u.name', 'like', $this->like($v))
                ->orWhere('u.phone', 'like', $this->like($v))));

        $counts = (clone $base)->groupBy('o.status')->selectRaw('o.status, count(*) c')->pluck('c', 'status');

        $page = $base->when($f['status'] ?? null, fn ($q, $v) => $q->where('o.status', $v))
            ->orderByDesc('o.id')
            ->select('o.id', 'o.order_number', 'o.type', 'o.status', 'o.payment_status', 'o.payment_method',
                'o.total_amount', 'o.currency', 'o.created_at', 'u.name', 'u.phone')
            ->paginate($f['per_page'] ?? 10);

        return response()->json([
            'data' => collect($page->items())->map(function ($o) {
                $o->next = $this->next($o);
                return $o;
            }),
            'meta' => ['page' => $page->currentPage(), 'last' => $page->lastPage(), 'total' => $page->total()],
            'counts' => $counts,
        ]);
    }

    public function order(Request $r, int $id)
    {
        $o = DB::table('orders as o')->join('users as u', 'u.id', '=', 'o.customer_id')
            ->where('o.store_id', $this->storeId($r))->where('o.id', $id)
            ->select('o.*', 'u.name', 'u.phone')->first();
        abort_unless($o, 404);

        $items = DB::table('order_items')->where('order_id', $id)->get();
        $options = DB::table('order_item_options')->whereIn('order_item_id', $items->pluck('id'))->get()->groupBy('order_item_id');
        $items->each(fn ($i) => $i->options = $options->get($i->id, collect())->values());

        $o->items = $items;
        $o->delivery_address = json_decode($o->delivery_address ?? 'null', true);
        $o->history = DB::table('order_status_histories as h')->leftJoin('users as u', 'u.id', '=', 'h.changed_by')
            ->where('h.order_id', $id)->orderBy('h.id')->select('h.to_status', 'h.note', 'h.created_at', 'u.name as by')->get();
        $o->next = $this->next($o);

        return response()->json(['data' => $o]);
    }

    public function status(Request $r, int $id)
    {
        $f = $r->validate(['status' => 'required|string', 'note' => 'nullable|string|max:255']);
        $sid = $this->storeId($r);

        DB::transaction(function () use ($r, $id, $f, $sid) {
            $o = DB::table('orders')->where(['id' => $id, 'store_id' => $sid])->lockForUpdate()->first();
            abort_unless($o, 404);
            $to = $f['status'];
            abort_unless(in_array($to, $this->next($o), true), 422, 'الحالة دي مش متاحة للطلب، حدّث الصفحة');

            $now = now();
            $data = ['status' => $to, 'updated_at' => $now];
            $column = ['accepted' => 'accepted_at', 'preparing' => 'preparing_at', 'ready' => 'ready_at',
                'completed' => 'completed_at', 'cancelled' => 'cancelled_at', 'rejected' => 'cancelled_at'][$to] ?? null;
            if ($column) $data[$column] = $now;
            if (in_array($to, ['cancelled', 'rejected'])) {
                $data += ['cancelled_by' => $r->user()->id, 'cancellation_reason' => $f['note'] ?? null];
            }
            if ($to === 'completed' && $o->payment_method === 'cash') $data['payment_status'] = 'paid';

            DB::table('orders')->where('id', $id)->update($data);
            DB::table('order_status_histories')->insert([
                'order_id' => $id, 'from_status' => $o->status, 'to_status' => $to,
                'changed_by' => $r->user()->id, 'note' => $f['note'] ?? null, 'created_at' => $now,
            ]);

            $delivery = ['out_for_delivery' => ['status' => 'picked_up', 'picked_up_at' => $now],
                'completed' => ['status' => 'delivered', 'delivered_at' => $now]][$to] ?? null;
            if ($delivery) DB::table('deliveries')->where('order_id', $id)->update($delivery + ['updated_at' => $now]);
        });

        return $this->order($r, $id);
    }

    public function customers(Request $r)
    {
        $f = $r->validate(['q' => 'nullable|string|max:60', 'sort' => 'nullable|in:last,orders,spent']);
        $sid = $this->storeId($r);

        $page = DB::table('orders as o')->join('users as u', 'u.id', '=', 'o.customer_id')
            ->where('o.store_id', $sid)
            ->when($f['q'] ?? null, fn ($q, $v) => $q->where(fn ($w) => $w
                ->where('u.name', 'like', $this->like($v))->orWhere('u.phone', 'like', $this->like($v))))
            ->groupBy('u.id', 'u.name', 'u.phone', 'u.email')
            ->selectRaw("u.id, u.name, u.phone, u.email, count(*) as orders,
                sum(case when o.status = 'completed' then o.total_amount else 0 end) as spent,
                min(o.created_at) as first_order, max(o.created_at) as last_order")
            ->orderByDesc(['orders' => 'orders', 'spent' => 'spent'][$f['sort'] ?? ''] ?? 'last_order')
            ->orderByDesc('u.id')
            ->paginate(10);

        $all = DB::table('orders')->where('store_id', $sid);

        return response()->json([
            'data' => $page->items(),
            'meta' => ['page' => $page->currentPage(), 'last' => $page->lastPage(), 'total' => $page->total()],
            'stats' => [
                'customers' => (clone $all)->distinct()->count('customer_id'),
                'returning' => DB::query()->fromSub((clone $all)->select('customer_id')->groupBy('customer_id')->havingRaw('count(*) > 1'), 't')->count(),
                'sales' => (int) (clone $all)->where('status', 'completed')->sum('total_amount'),
            ],
            'currency' => DB::table('stores')->where('id', $sid)->value('currency'),
        ]);
    }
}