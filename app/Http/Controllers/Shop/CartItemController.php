<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** عرض وتعديل حجم وإضافات صنف موجود في السلة */
class CartItemController extends Controller
{
    public function show(Request $request, int $id)
    {
        $item = $this->item($request, $id);

        return response()->json([
            'product_id' => (int) $item->product_id,
            'variant_id' => $item->product_variant_id ? (int) $item->product_variant_id : null,
            'quantity' => (int) $item->quantity,
            'options' => DB::table('cart_item_options')->where('cart_item_id', $id)
                ->pluck('option_id')->map(fn ($v) => (int) $v)->values(),
        ]);
    }

    public function update(Request $request, int $id)
    {
        $item = $this->item($request, $id);
        $data = $request->validate([
            'variant_id' => ['nullable', 'integer'],
            'quantity' => ['required', 'integer', 'min:1', 'max:50'],
            'options' => ['present', 'array'],
            'options.*' => ['integer', 'distinct'],
        ]);

        $product = DB::table('products')->where('id', $item->product_id)
            ->whereNull('deleted_at')->where('is_available', true)->first();
        abort_unless($product, 422, 'المنتج مش متاح حاليًا');

        $variants = DB::table('product_variants')->where('product_id', $product->id)->where('is_available', true);
        $variantId = $data['variant_id'] ?? null;
        if ($variantId) {
            abort_unless((clone $variants)->where('id', $variantId)->exists(), 422, 'الحجم مش متاح');
        } else {
            abort_if($variants->exists(), 422, 'اختار الحجم');
        }

        $groups = DB::table('option_groups')
            ->join('product_option_group', 'option_groups.id', '=', 'product_option_group.option_group_id')
            ->where('product_option_group.product_id', $product->id)
            ->select('option_groups.*')->get();
        $options = DB::table('options')->whereIn('id', $data['options'])
            ->whereIn('option_group_id', $groups->pluck('id'))->where('is_available', true)->get();
        abort_unless($options->count() === count($data['options']), 422, 'فيه إضافة مش متاحة');

        foreach ($groups as $group) {
            $count = $options->where('option_group_id', $group->id)->count();
            $min = max((int) $group->min_select, $group->is_required ? 1 : 0);
            abort_if($count < $min, 422, 'اختار: ' . $group->name);
            abort_if($group->max_select > 0 && $count > $group->max_select, 422, 'اختيارات كتير في: ' . $group->name);
        }

        DB::transaction(function () use ($id, $item, $variantId, $data) {
            DB::table('cart_items')->where('id', $id)->update([
                'product_variant_id' => $variantId,
                'quantity' => $data['quantity'],
                'updated_at' => now(),
            ]);
            DB::table('cart_item_options')->where('cart_item_id', $id)->delete();
            DB::table('cart_item_options')->insert(array_map(
                fn ($option) => ['cart_item_id' => $id, 'option_id' => $option],
                $data['options'],
            ));
            DB::table('carts')->where('id', $item->cart_id)->update(['updated_at' => now()]);
        });

        return response()->json(['ok' => true]);
    }

    /** صنف من سلة المستخدم نفسه بس */
    private function item(Request $request, int $id): object
    {
        $item = DB::table('cart_items')
            ->join('carts', 'carts.id', '=', 'cart_items.cart_id')
            ->where('cart_items.id', $id)
            ->where('carts.user_id', $request->user()->id)
            ->select('cart_items.*')->first();
        abort_unless($item, 404);
        abort_if(! empty($item->offer_id), 422, 'العرض مينفعش يتعدل، احذفه وضيفه تاني');

        return $item;
    }
}
