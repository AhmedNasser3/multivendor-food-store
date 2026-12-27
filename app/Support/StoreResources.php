<?php

namespace App\Support;

use Illuminate\Validation\Rule;

/**
 * تعريف كل جزء تابع للمتجر: الجدول، قواعد التحقق، وطريقة ربطه بالمتجر.
 * parent = [عمود الربط, جدول الأب] للجداول اللي ملهاش store_id.
 */
class StoreResources
{
    public static function get(string $key, int $store, ?int $id): array
    {
        // مفتاح أجنبي لازم يكون تبع نفس المتجر
        $own = fn (string $table) => Rule::exists($table, 'id')->where('store_id', $store);
        $storeRole = Rule::exists('roles', 'id')->where('scope', 'store');
        $int = 'nullable|integer|min:0';
        $bool = 'boolean';

        $all = [
            'categories' => ['table' => 'categories', 'soft' => true, 'search' => 'name', 'order' => 'sort_order',
                'rules' => ['name' => 'required|string|max:255', 'description' => 'nullable|string',
                    'image_path' => 'nullable|string', 'sort_order' => "$int|max:65535", 'is_active' => $bool]],

            'products' => ['table' => 'products', 'soft' => true, 'search' => 'name', 'order' => 'sort_order',
                'rules' => ['name' => 'required|string|max:255', 'category_id' => ['nullable', $own('categories')->whereNull('deleted_at')],
                    'description' => 'nullable|string', 'image_path' => 'nullable|string',
                    'base_price' => 'required|integer|min:0', 'is_available' => $bool, 'is_featured' => $bool,
                    'prep_minutes' => "$int|max:65535", 'calories' => "$int|max:65535", 'sort_order' => "$int|max:65535",
                    'option_group_ids' => 'array', 'option_group_ids.*' => $own('option_groups')]],

            'product_variants' => ['table' => 'product_variants', 'parent' => ['product_id', 'products'], 'search' => 'name', 'order' => 'sort_order',
                'rules' => ['product_id' => ['required', $own('products')], 'name' => 'required|string|max:100',
                    'price' => 'required|integer|min:0', 'sku' => 'nullable|string|max:64',
                    'is_default' => $bool, 'is_available' => $bool, 'sort_order' => "$int|max:65535"]],

            'option_groups' => ['table' => 'option_groups', 'search' => 'name', 'order' => 'sort_order',
                'rules' => ['name' => 'required|string|max:100', 'min_select' => "$int|max:255",
                    'max_select' => 'nullable|integer|min:1|max:255', 'is_required' => $bool, 'sort_order' => "$int|max:65535"]],

            'options' => ['table' => 'options', 'parent' => ['option_group_id', 'option_groups'], 'search' => 'name', 'order' => 'sort_order',
                'rules' => ['option_group_id' => ['required', $own('option_groups')], 'name' => 'required|string|max:100',
                    'price_delta' => 'nullable|integer', 'is_available' => $bool, 'sort_order' => "$int|max:65535"]],

            'members' => ['table' => 'store_members',
                'rules' => ['role_id' => ['required', $storeRole], 'status' => 'required|in:active,suspended']
                    + ($id ? [] : ['login' => 'required|string|max:255', 'name' => 'nullable|string|max:255', 'password' => 'nullable|string|min:8'])],

            'invitations' => ['table' => 'store_invitations', 'search' => 'email',
                'rules' => ['email' => 'required|email|max:255', 'role_id' => ['required', $storeRole], 'expires_at' => 'required|date|after:now']],

            'hours' => ['table' => 'store_opening_hours', 'order' => 'day_of_week',
                'rules' => ['day_of_week' => ['required', 'integer', 'between:0,6',
                        Rule::unique('store_opening_hours')->where('store_id', $store)->where('opens_at', request('opens_at'))->ignore($id)],
                    'opens_at' => 'nullable|date_format:H:i', 'closes_at' => 'nullable|date_format:H:i', 'is_closed' => $bool]],

            'tables' => ['table' => 'store_tables', 'search' => 'label', 'order' => 'label',
                'rules' => ['label' => ['required', 'string', 'max:30', Rule::unique('store_tables')->where('store_id', $store)->ignore($id)],
                    'seats' => 'nullable|integer|min:1|max:1000', 'area' => 'nullable|string|max:50', 'is_active' => $bool]],

            'offers' => ['table' => 'offers', 'soft' => true, 'search' => 'name',
                'rules' => ['name' => 'required|string|max:150', 'description' => 'nullable|string', 'image_path' => 'nullable|string',
                    'type' => 'required|in:discount,bundle', 'discount_type' => 'required|in:percent,price',
                    'value' => ['required', 'integer', 'min:0', ...(request('discount_type') === 'percent' ? ['max:100'] : [])],
                    'starts_at' => 'nullable|date', 'ends_at' => 'nullable|date|after_or_equal:starts_at', 'is_active' => $bool]],

            'offer_items' => ['table' => 'offer_items', 'parent' => ['offer_id', 'offers'], 'no_timestamps' => true,
                'rules' => ['offer_id' => ['required', $own('offers')], 'product_id' => ['nullable', $own('products')],
                    'product_variant_id' => ['nullable', Rule::exists('product_variants', 'id')->where('product_id', request('product_id'))],
                    'custom_name' => 'nullable|required_without:product_id|string|max:100', 'quantity' => 'required|integer|min:1|max:65535']],

            'coupons' => ['table' => 'coupons', 'soft' => true, 'search' => 'code',
                'rules' => ['code' => ['required', 'string', 'max:40', Rule::unique('coupons')->ignore($id)], 'name' => 'required|string|max:255',
                    'discount_type' => 'required|in:percent,fixed',
                    'discount_value' => ['required', 'integer', 'min:0', ...(request('discount_type') === 'percent' ? ['max:100'] : [])],
                    'max_discount_amount' => $int, 'min_order_amount' => $int, 'usage_limit' => $int, 'usage_limit_per_user' => "$int|max:65535",
                    'starts_at' => 'nullable|date', 'expires_at' => 'nullable|date|after_or_equal:starts_at', 'is_active' => $bool]],

            // التقييمات: رد وإخفاء وحذف بس، من غير إضافة
            'reviews' => ['table' => 'reviews', 'search' => 'comment', 'no_create' => true,
                'rules' => ['reply' => 'nullable|string', 'is_visible' => $bool]],

            'payouts' => ['table' => 'payouts', 'search' => 'reference',
                'rules' => ['period_start' => 'required|date', 'period_end' => 'required|date|after_or_equal:period_start',
                    'gross_amount' => 'required|integer|min:0', 'commission_amount' => 'required|integer|min:0|lte:gross_amount',
                    'status' => 'required|in:pending,processing,paid,failed', 'reference' => 'nullable|string|max:255']],

            'images' => ['table' => 'store_images', 'rules' => ['path' => 'required|string']],

            'logs' => ['table' => 'activity_logs', 'search' => 'action', 'read_only' => true, 'rules' => []],
        ];

        abort_unless(isset($all[$key]), 404);

        return $all[$key] + ['soft' => false, 'search' => null, 'order' => null, 'parent' => null];
    }
}
