<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Support\StoreAdmin;
use App\Support\StoreResources;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class StoreManageController extends Controller
{
    private const IMAGES = ['image_path', 'path', 'logo_path', 'cover_path'];
    // أعمدة ليها قيمة افتراضية: لو جت فاضية نسيبها زي ما هي
    private const DEFAULTED = ['sort_order', 'min_select', 'max_select', 'price_delta', 'seats', 'min_order_amount',
        'delivery_fee', 'commission_rate', 'tax_rate', 'avg_prep_minutes', 'currency', 'timezone', 'store_type_id'];

    public function show(int $store)
    {
        $s = StoreAdmin::store($store);
        $s->logo_url = StoreAdmin::url($s->logo_path);
        $s->cover_url = StoreAdmin::url($s->cover_path);
        $orders = DB::table('orders')->where('store_id', $store);
        $count = fn (string $t) => DB::table($t)->where('store_id', $store)->whereNull('deleted_at')->count();

        return response()->json([
            'store' => $s,
            'owner' => DB::table('users')->where('id', $s->owner_id)->first(['id', 'name', 'phone', 'email']),
            'stats' => [
                'products' => $count('products'),
                'categories' => $count('categories'),
                'staff' => DB::table('store_members')->where('store_id', $store)->count(),
                'orders' => (clone $orders)->count(),
                'sales' => (int) (clone $orders)->where('status', 'completed')->sum('total_amount'),
                'rating' => $s->rating_avg,
            ],
            'roles' => DB::table('roles')->where('scope', 'store')->get(['id', 'name']),
            'types' => Schema::hasColumn('stores', 'store_type_id') ? DB::table('store_types')->get(['id', 'name']) : [],
        ]);
    }

    public function update(Request $request, int $store)
    {
        StoreAdmin::store($store);
        $str = 'nullable|string|max:255';
        $money = 'nullable|integer|min:0';
        $rules = [
            'name' => 'sometimes|required|string|max:255', 'description' => 'nullable|string',
            'phone' => 'nullable|string|max:20', 'phone2' => 'nullable|string|max:20', 'whatsapp' => 'nullable|string|max:20',
            'email' => 'nullable|email|max:255', 'city' => 'nullable|string|max:100', 'area' => 'nullable|string|max:100',
            'address_line' => $str, 'latitude' => 'nullable|numeric|between:-90,90', 'longitude' => 'nullable|numeric|between:-180,180',
            'facebook_url' => 'nullable|url:http,https|max:255', 'instagram_url' => 'nullable|url:http,https|max:255',
            'tiktok_url' => 'nullable|url:http,https|max:255', 'website_url' => 'nullable|url:http,https|max:255',
            'currency' => 'nullable|string|size:3', 'timezone' => 'nullable|timezone',
            'commission_rate' => 'nullable|numeric|between:0,100', 'tax_rate' => 'nullable|numeric|between:0,100',
            'min_order_amount' => $money, 'delivery_fee' => $money, 'delivery_radius_km' => 'nullable|numeric|between:0,999',
            'avg_prep_minutes' => 'nullable|integer|between:0,65535',
            'supports_pickup' => 'boolean', 'supports_delivery' => 'boolean', 'supports_dine_in' => 'boolean', 'is_accepting_orders' => 'boolean',
            'logo_path' => 'nullable|string', 'cover_path' => 'nullable|string', 'owner_login' => $str,
        ];
        if (Schema::hasColumn('stores', 'store_type_id')) {
            $rules['store_type_id'] = 'nullable|exists:store_types,id';
        }
        $data = $this->clean($request->validate($rules), $store);

        DB::transaction(function () use (&$data, $store) {
            if ($login = $data['owner_login'] ?? null) {
                $user = $this->findUser($login) ?? StoreAdmin::fail('owner_login', 'مفيش مستخدم بالجوال أو الإيميل ده');
                $data['owner_id'] = $user->id;
                // المالك الجديد ياخد نفس دور المالك القديم
                $oldOwner = DB::table('stores')->where('id', $store)->value('owner_id');
                $role = DB::table('store_members')->where('store_id', $store)->where('user_id', $oldOwner)->value('role_id');
                if ($role) {
                    DB::table('store_members')->updateOrInsert(['store_id' => $store, 'user_id' => $user->id],
                        ['role_id' => $role, 'status' => 'active', 'updated_at' => now()]);
                }
            }
            unset($data['owner_login']);
            DB::table('stores')->where('id', $store)->update($data + ['updated_at' => now()]);
            StoreAdmin::log($store, 'store.update', 'stores', $store);
        });

        return response()->json(['ok' => true]);
    }

    public function index(Request $request, int $store, string $resource)
    {
        StoreAdmin::store($store);
        $def = StoreResources::get($resource, $store, null);
        $query = $this->scoped($def, $store);

        if ($resource === 'members') {
            $query->join('users', 'users.id', '=', 'store_members.user_id')
                ->join('roles', 'roles.id', '=', 'store_members.role_id')
                ->addSelect('users.name as user_name', 'users.phone as user_phone', 'users.email as user_email', 'roles.name as role_name');
        }
        if ($resource === 'reviews') {
            $query->join('users', 'users.id', '=', 'reviews.user_id')->addSelect('users.name as user_name');
        }
        if ($resource === 'product_variants') {
            $query->addSelect('products.name as product_name');
        }
        if ($resource === 'offer_items') {
            $query->leftJoin('products', 'products.id', '=', 'offer_items.product_id')->addSelect('products.name as product_name');
        }
        if ($def['parent'] && $request->filled('parent')) {
            $query->where("{$def['table']}.{$def['parent'][0]}", $request->integer('parent'));
        }
        if ($def['search'] && $request->filled('q')) {
            $query->where("{$def['table']}.{$def['search']}", 'like', '%' . $request->string('q') . '%');
        }
        $def['order'] ? $query->orderBy("{$def['table']}.{$def['order']}") : $query->orderByDesc("{$def['table']}.id");

        $page = $query->paginate(min($request->integer('per_page', 20), 500));
        $rows = collect($page->items())->map(function ($row) use ($resource) {
            foreach (['image_path', 'path'] as $col) {
                if (property_exists($row, $col)) $row->image_url = StoreAdmin::url($row->$col);
            }
            if ($resource === 'products') {
                $row->option_group_ids = DB::table('product_option_group')->where('product_id', $row->id)->pluck('option_group_id');
            }
            unset($row->token); // رمز الدعوة ما يطلعش للواجهة

            return $row;
        });

        return response()->json(['rows' => $rows, 'page' => $page->currentPage(), 'pages' => $page->lastPage(), 'total' => $page->total()]);
    }

    public function store(Request $request, int $store, string $resource)
    {
        StoreAdmin::store($store);
        $def = StoreResources::get($resource, $store, null);
        abort_if(! empty($def['read_only']) || ! empty($def['no_create']), 405);
        $data = $this->clean($request->validate($def['rules']), $store);

        $id = DB::transaction(function () use ($data, $def, $store, $resource) {
            $groups = $data['option_group_ids'] ?? null;
            unset($data['option_group_ids']);

            if (! $def['parent']) $data['store_id'] = $store;
            if (empty($def['no_timestamps'])) $data += ['created_at' => now(), 'updated_at' => now()];

            if ($resource === 'members') $data = $this->memberData($data, $store);
            if ($resource === 'products') $data += ['slug' => (Str::slug($data['name']) ?: 'item') . '-' . Str::lower(Str::random(6)), 'created_by' => auth()->id()];
            if ($resource === 'coupons') $data += ['created_by' => auth()->id()];
            if ($resource === 'invitations') $data += ['token' => Str::random(64), 'invited_by' => auth()->id()];
            if ($resource === 'payouts') $data = $this->payoutData($data) + ['created_by' => auth()->id()];

            $this->singleDefault($resource, $data);
            $id = DB::table($def['table'])->insertGetId($data);
            if ($groups !== null) $this->syncGroups($id, $groups);
            StoreAdmin::log($store, "{$resource}.create", $def['table'], $id);

            return $id;
        });

        return response()->json(['id' => $id], 201);
    }

    public function edit(Request $request, int $store, string $resource, int $id)
    {
        StoreAdmin::store($store);
        $def = StoreResources::get($resource, $store, $id);
        abort_if(! empty($def['read_only']), 405);
        $row = $this->find($def, $store, $id);
        $data = $this->clean($request->validate($def['rules']), $store);

        if ($resource === 'members' && $row->user_id == StoreAdmin::store($store)->owner_id
            && ($data['status'] !== 'active' || (int) $data['role_id'] !== (int) $row->role_id)) {
            StoreAdmin::fail('status', 'ما ينفعش توقف المالك أو تغير دوره. انقل الملكية الأول');
        }

        DB::transaction(function () use ($data, $def, $store, $resource, $id, $row) {
            $groups = $data['option_group_ids'] ?? null;
            unset($data['option_group_ids']);

            if (empty($def['no_timestamps'])) $data['updated_at'] = now();
            if ($resource === 'reviews' && ($data['reply'] ?? null) !== $row->reply) {
                $data += ['replied_by' => auth()->id(), 'replied_at' => now()];
            }
            if ($resource === 'payouts') $data = $this->payoutData($data, $row);

            $this->singleDefault($resource, $data, $id);
            DB::table($def['table'])->where('id', $id)->update($data);
            if ($groups !== null) $this->syncGroups($id, $groups);
            if ($resource === 'reviews') $this->refreshRating($store);
            StoreAdmin::log($store, "{$resource}.update", $def['table'], $id);
        });

        return response()->json(['ok' => true]);
    }

    public function destroy(int $store, string $resource, int $id)
    {
        StoreAdmin::store($store);
        $def = StoreResources::get($resource, $store, $id);
        abort_if(! empty($def['read_only']), 405);
        $row = $this->find($def, $store, $id);

        if ($resource === 'members' && $row->user_id == StoreAdmin::store($store)->owner_id) {
            StoreAdmin::fail('id', 'ما ينفعش تحذف المالك الأساسي. انقل الملكية الأول');
        }

        try {
            DB::transaction(function () use ($def, $store, $resource, $id) {
                $q = DB::table($def['table'])->where('id', $id);
                $def['soft'] ? $q->update(['deleted_at' => now()]) : $q->delete();
                if ($resource === 'reviews') $this->refreshRating($store);
                StoreAdmin::log($store, "{$resource}.delete", $def['table'], $id);
            });
        } catch (QueryException $e) {
            if ($e->getCode() !== '23000') throw $e;
            StoreAdmin::fail('id', 'ما ينفعش يتحذف لأنه مرتبط ببيانات تانية. وقفه بدل الحذف');
        }

        return response()->json(['ok' => true]);
    }

    private function scoped(array $def, int $store)
    {
        $t = $def['table'];
        $q = DB::table($t)->select("$t.*");
        if ($def['parent']) {
            [$col, $parent] = $def['parent'];
            $q->join($parent, "$parent.id", '=', "$t.$col")->where("$parent.store_id", $store);
            if (in_array($parent, ['products', 'offers'])) $q->whereNull("$parent.deleted_at");
        } else {
            $q->where("$t.store_id", $store);
        }
        if ($def['soft']) $q->whereNull("$t.deleted_at");

        return $q;
    }

    private function find(array $def, int $store, int $id): object
    {
        $row = $this->scoped($def, $store)->where("{$def['table']}.id", $id)->first();
        abort_if(! $row, 404);

        return $row;
    }

    private function clean(array $data, int $store): array
    {
        foreach ($data as $key => $value) {
            if (in_array($key, self::DEFAULTED) && $value === null) unset($data[$key]);
            if (in_array($key, self::IMAGES) && $value !== null) $data[$key] = StoreAdmin::image($value, $store, $key);
        }

        return $data;
    }

    private function findUser(string $login): ?object
    {
        return DB::table('users')->whereNull('deleted_at')
            ->where(fn ($q) => $q->where('phone', $login)->orWhere('email', $login))->first();
    }

    private function memberData(array $data, int $store): array
    {
        $login = $data['login'];
        $user = $this->findUser($login);
        $userId = $user?->id;

        if (! $userId) {
            if (empty($data['name']) || empty($data['password'])) {
                StoreAdmin::fail('login', 'المستخدم مش موجود. اكتب الاسم وكلمة المرور عشان يتعمل له حساب');
            }
            $isEmail = filter_var($login, FILTER_VALIDATE_EMAIL);
            if (! $isEmail && strlen($login) > 20) StoreAdmin::fail('login', 'رقم الجوال طويل');
            $userId = DB::table('users')->insertGetId([
                'name' => $data['name'], 'email' => $isEmail ? $login : null, 'phone' => $isEmail ? null : $login,
                'password' => Hash::make($data['password']), 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        if (DB::table('store_members')->where('store_id', $store)->where('user_id', $userId)->exists()) {
            StoreAdmin::fail('login', 'الشخص ده مضاف للمتجر بالفعل');
        }
        unset($data['login'], $data['name'], $data['password']);

        return $data + ['user_id' => $userId, 'joined_at' => now(), 'invited_by' => auth()->id()];
    }

    private function payoutData(array $data, ?object $row = null): array
    {
        $data['net_amount'] = $data['gross_amount'] - $data['commission_amount'];
        $data['paid_at'] = $data['status'] === 'paid' ? ($row?->paid_at ?? now()) : null;

        return $data;
    }

    private function singleDefault(string $resource, array $data, ?int $id = null): void
    {
        if ($resource === 'product_variants' && ! empty($data['is_default'])) {
            DB::table('product_variants')->where('product_id', $data['product_id'])
                ->when($id, fn ($q) => $q->where('id', '!=', $id))->update(['is_default' => false]);
        }
    }

    private function syncGroups(int $product, array $groups): void
    {
        DB::table('product_option_group')->where('product_id', $product)->delete();
        DB::table('product_option_group')->insert(array_map(
            fn ($g) => ['product_id' => $product, 'option_group_id' => $g], array_unique($groups)));
    }

    private function refreshRating(int $store): void
    {
        $q = DB::table('reviews')->where('store_id', $store)->where('is_visible', true);
        DB::table('stores')->where('id', $store)->update([
            'rating_avg' => round((float) (clone $q)->avg('rating'), 2), 'rating_count' => $q->count(),
        ]);
    }
}
