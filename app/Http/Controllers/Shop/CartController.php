<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpException;

class CartController extends Controller
{
    public function product(int $id)
    {
        $p = DB::table('products')->where('id', $id)->whereNull('deleted_at')->first();
        abort_if(! $p, 404);
        $groups = DB::table('option_groups')
            ->join('product_option_group as pg', 'pg.option_group_id', '=', 'option_groups.id')
            ->where('pg.product_id', $id)->orderBy('pg.sort_order')->select('option_groups.*')->get();
        foreach ($groups as $g) {
            $g->options = DB::table('options')->where('option_group_id', $g->id)
                ->where('is_available', true)->orderBy('sort_order')->get();
        }
        $variants = DB::table('product_variants')->where('product_id', $id)
            ->where('is_available', true)->orderBy('sort_order')->get();

        return ['product' => $p, 'variants' => $variants, 'groups' => $groups];
    }

    public function offer(int $id)
    {
        $o = Pricing::offer($id)['offer'];
        return ['product' => ['name' => $o->name, 'store_id' => $o->store_id], 'variants' => [], 'groups' => []];
    }

    public function counts(Request $r)
    {
        $u = $r->user()->id;
        return [
            'cart' => (int) DB::table('cart_items')->join('carts', 'carts.id', '=', 'cart_id')
                ->where('user_id', $u)->sum('quantity'),
            'wishlist' => DB::table('wishlist_items')->where('user_id', $u)->count(),
        ];
    }

    // سلة منفصلة لكل متجر
    public function index(Request $r)
    {
        return DB::table('carts')->where('user_id', $r->user()->id)->get()->map(function ($c) {
            $items = collect(Pricing::cartInputs($c->id))->map(function ($in) {
                try {
                    $l = Pricing::line($in);
                } catch (HttpException $e) {
                    return ['id' => $in['item_id'], 'quantity' => $in['quantity'], 'error' => $e->getMessage(),
                        'name' => DB::table('products')->where('id', $in['product_id'])->value('name'), 'line_total' => 0];
                }
                return ['id' => $in['item_id'], 'quantity' => $l['quantity'], 'line_total' => $l['line_total'],
                    'name' => trim($l['product']->name.' '.($l['variant']->name ?? '')),
                    'extras' => collect($l['options'])->pluck('option_name')->implode('، ')];
            });
            return ['store_id' => $c->store_id, 'items' => $items, 'subtotal' => $items->sum('line_total'),
                'store_name' => DB::table('stores')->where('id', $c->store_id)->value('name')];
        })->filter(fn ($c) => $c['items']->isNotEmpty())->values();
    }

    public function add(Request $r)
    {
        $d = $r->validate([
            'product_id' => 'required_without:offer_id|integer', 'offer_id' => 'nullable|integer', 'variant_id' => 'nullable|integer',
            'quantity' => 'required|integer|min:1|max:50', 'notes' => 'nullable|string|max:255',
            'options' => 'array', 'options.*' => 'integer',
        ]);
        $l = Pricing::line($d);
        Pricing::store($l['product']->store_id);

        DB::transaction(function () use ($r, $d, $l) {
            DB::table('users')->where('id', $r->user()->id)->lockForUpdate()->first();
            $key = ['user_id' => $r->user()->id, 'store_id' => $l['product']->store_id];
            $cartId = DB::table('carts')->where($key)->value('id')
                ?? DB::table('carts')->insertGetId($key + ['created_at' => now(), 'updated_at' => now()]);
            $ids = collect($l['options'])->pluck('option_id')->sort()->values()->all();

            foreach (Pricing::cartInputs($cartId) as $e) {
                if ($e['offer_id'] == ($l['offer_id'] ?? null) && $e['product_id'] == $l['product']->id && $e['variant_id'] == ($l['variant']->id ?? null)
                    && $e['notes'] === $l['notes'] && collect($e['options'])->sort()->values()->all() == $ids) {
                    DB::table('cart_items')->where('id', $e['item_id'])
                        ->update(['quantity' => min(50, $e['quantity'] + $d['quantity']), 'updated_at' => now()]);
                    return;
                }
            }
            $item = DB::table('cart_items')->insertGetId([
                'cart_id' => $cartId, 'product_id' => $l['product']->id, 'offer_id' => $l['offer_id'] ?? null, 'product_variant_id' => $l['variant']->id ?? null,
                'quantity' => $d['quantity'], 'notes' => $l['notes'], 'created_at' => now(), 'updated_at' => now(),
            ]);
            foreach ($ids as $o) {
                DB::table('cart_item_options')->insert(['cart_item_id' => $item, 'option_id' => $o]);
            }
        });

        return response()->noContent();
    }

    private function mine(Request $r, int $id)
    {
        return DB::table('cart_items')->where('id', $id)
            ->whereIn('cart_id', DB::table('carts')->where('user_id', $r->user()->id)->select('id'));
    }

    public function update(Request $r, int $id)
    {
        $d = $r->validate(['quantity' => 'required|integer|min:1|max:50']);
        $this->mine($r, $id)->update($d);
        return response()->noContent();
    }

    public function remove(Request $r, int $id)
    {
        $this->mine($r, $id)->delete();
        return response()->noContent();
    }

    public function wishlist(Request $r)
    {
        return DB::table('wishlist_items as w')->join('products as p', 'p.id', '=', 'w.product_id')
            ->join('stores as s', 's.id', '=', 'p.store_id')
            ->where('w.user_id', $r->user()->id)->whereNull('p.deleted_at')->orderByDesc('w.created_at')
            ->get(['p.id', 'p.name', 'p.base_price', 'p.is_available', 's.name as store_name']);
    }

    public function toggleWish(Request $r, int $productId)
    {
        $key = ['user_id' => $r->user()->id, 'product_id' => $productId];
        if (DB::table('wishlist_items')->where($key)->delete()) {
            return ['saved' => false];
        }
        abort_if(! DB::table('products')->where('id', $productId)->whereNull('deleted_at')->exists(), 404);
        DB::table('wishlist_items')->insertOrIgnore($key + ['created_at' => now(), 'updated_at' => now()]);
        return ['saved' => true];
    }
}
