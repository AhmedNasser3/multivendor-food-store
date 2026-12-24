<?php

namespace App\Http\Controllers\Api\Store;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class StoreOverviewController extends Controller
{
    public function __invoke(Request $request)
    {
        // الماليات للمالك بس
        $store = DB::table('stores')->where('owner_id', $request->user()->id)->whereNull('deleted_at')->first();
        abort_unless($store, 403, 'البيانات المالية لصاحب المتجر فقط');

        $days = in_array($request->integer('days'), [7, 14, 30]) ? $request->integer('days') : 7;
        $tz = $store->timezone;
        $appTz = config('app.timezone');
        $start = Carbon::now($tz)->startOfDay()->subDays($days - 1);
        $from = $start->copy()->setTimezone($appTz);
        $prevFrom = $start->copy()->subDays($days)->setTimezone($appTz);

        $orders = DB::table('orders')->where('store_id', $store->id)->where('created_at', '>=', $prevFrom)
            ->get(['customer_id', 'status', 'total_amount', 'commission_amount', 'store_net_amount', 'created_at']);

        [$current, $previous] = $orders->partition(fn ($o) => Carbon::parse($o->created_at, $appTz)->gte($from));
        $done = $current->where('status', 'completed');

        $byDay = $done->groupBy(fn ($o) => Carbon::parse($o->created_at, $appTz)->setTimezone($tz)->format('d/m'))
            ->map(fn ($g) => (int) $g->sum('total_amount'));

        $series = collect(range(0, $days - 1))->map(function ($i) use ($start, $byDay) {
            $label = $start->copy()->addDays($i)->format('d/m');
            return ['label' => $label, 'total' => $byDay->get($label, 0)];
        });

        $top = DB::table('order_items as i')
            ->join('orders as o', 'o.id', '=', 'i.order_id')
            ->where('o.store_id', $store->id)->where('o.status', 'completed')->where('o.created_at', '>=', $from)
            ->groupBy('i.product_name')
            ->selectRaw('i.product_name as name, SUM(i.quantity) as qty, SUM(i.line_total) as total')
            ->orderByDesc('total')->limit(5)->get()
            ->map(fn ($p) => ['name' => $p->name, 'qty' => (int) $p->qty, 'total' => (int) $p->total]);

        $payouts = fn () => DB::table('payouts')->where('store_id', $store->id);

        return response()->json([
            'currency' => $store->currency,
            'sales' => (int) $done->sum('total_amount'),
            'prev_sales' => (int) $previous->where('status', 'completed')->sum('total_amount'),
            'net' => (int) $done->sum('store_net_amount'),
            'commission' => (int) $done->sum('commission_amount'),
            'orders' => $current->count(),
            'prev_orders' => $previous->count(),
            'avg' => (int) round($done->avg('total_amount') ?? 0),
            'active_orders' => DB::table('orders')->where('store_id', $store->id)
                ->whereIn('status', ['pending', 'accepted', 'preparing', 'ready', 'out_for_delivery'])->count(),
            'customers' => $current->pluck('customer_id')->unique()->count(),
            'products' => DB::table('products')->where('store_id', $store->id)->whereNull('deleted_at')->count(),
            'rating' => (float) $store->rating_avg,
            'rating_count' => (int) $store->rating_count,
            'payout_pending' => (int) $payouts()->whereIn('status', ['pending', 'processing'])->sum('net_amount'),
            'payout_paid' => (int) $payouts()->where('status', 'paid')->sum('net_amount'),
            'days' => $series,
            'statuses' => (object) $current->countBy('status')->all(),
            'top' => $top,
        ]);
    }
}
