<?php

namespace App\Http\Controllers\Api\Store;

use App\Http\Controllers\Controller;
use App\Models\{Category, OptionGroup, Product, Store};
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class StoreMenuController extends Controller
{
    private const IMAGE = ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'];

    public function index(Request $request): JsonResponse
    {
        return $this->menu($this->store($request));
    }

    public function saveCategory(Request $request, ?int $id = null): JsonResponse
    {
        $store = $this->store($request);
        $category = $id ? $this->category($store, $id) : new Category([
            'store_id' => $store->id,
            'sort_order' => Category::where('store_id', $store->id)->max('sort_order') + 1,
        ]);
        $data = $this->input($request, [
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['required', 'boolean'],
            'remove_image' => ['sometimes', 'boolean'],
        ]);

        $this->persist($request, $store, $category, $data);

        return $this->menu($store);
    }

    public function saveProduct(Request $request, ?int $id = null): JsonResponse
    {
        $store = $this->store($request);
        $product = $id ? $this->product($store, $id) : new Product([
            'store_id' => $store->id,
            'slug' => Str::lower(Str::random(12)),
            'sort_order' => Product::where('store_id', $store->id)->max('sort_order') + 1,
            'created_by' => $request->user()->id,
        ]);
        $price = ['required', 'numeric', 'min:0', 'max:1000000'];
        $data = $this->input($request, [
            'category_id' => ['required', 'integer'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'price' => $price,
            'is_available' => ['required', 'boolean'],
            'is_featured' => ['required', 'boolean'],
            'prep_minutes' => ['nullable', 'integer', 'min:1', 'max:600'],
            'calories' => ['nullable', 'integer', 'min:0', 'max:20000'],
            'remove_image' => ['sometimes', 'boolean'],
            'variants' => ['present', 'array', 'max:10'],
            'variants.*.id' => ['nullable', 'integer'],
            'variants.*.name' => ['required', 'string', 'max:100'],
            'variants.*.price' => $price,
            'variants.*.is_available' => ['required', 'boolean'],
            'groups' => ['present', 'array', 'max:10'],
            'groups.*.id' => ['nullable', 'integer'],
            'groups.*.name' => ['required', 'string', 'max:100'],
            'groups.*.is_required' => ['required', 'boolean'],
            'groups.*.max_select' => ['required', 'integer', 'min:1', 'max:30'],
            'groups.*.options' => ['required', 'array', 'min:1', 'max:30'],
            'groups.*.options.*.id' => ['nullable', 'integer'],
            'groups.*.options.*.name' => ['required', 'string', 'max:100'],
            'groups.*.options.*.price' => $price,
            'groups.*.options.*.is_available' => ['required', 'boolean'],
        ]);
        $this->category($store, $data['category_id']);

        $variants = $data['variants'];
        $groups = $data['groups'];
        // السعر بالقرش؛ لو فيه أحجام، السعر الأساسي = أقل حجم
        $data['base_price'] = $this->minor($variants ? min(array_column($variants, 'price')) : $data['price']);
        unset($data['price'], $data['variants'], $data['groups']);

        DB::transaction(function () use ($request, $store, $product, $data, $variants, $groups) {
            $this->persist($request, $store, $product, $data);

            $this->sync($product->variants(), $variants, fn ($v, $i) => [
                'name' => $v['name'], 'price' => $this->minor($v['price']),
                'is_available' => $v['is_available'], 'is_default' => $i === 0, 'sort_order' => $i,
            ]);

            $old = $product->optionGroups()->get()->keyBy('id');
            $pivot = [];
            foreach ($groups as $i => $g) {
                $group = $old->get($g['id'] ?? 0) ?? new OptionGroup(['store_id' => $store->id]);
                $group->fill([
                    'name' => $g['name'], 'is_required' => $g['is_required'], 'sort_order' => $i,
                    'min_select' => $g['is_required'] ? 1 : 0,
                    'max_select' => min($g['max_select'], count($g['options'])),
                ])->save();
                $this->sync($group->options(), $g['options'], fn ($o, $j) => [
                    'name' => $o['name'], 'price_delta' => $this->minor($o['price']),
                    'is_available' => $o['is_available'], 'sort_order' => $j,
                ]);
                $pivot[$group->id] = ['sort_order' => $i];
            }
            $product->optionGroups()->sync($pivot);
            OptionGroup::whereIn('id', $old->keys()->diff(array_keys($pivot)))->delete();
        });

        return $this->menu($store);
    }

    public function deleteCategory(Request $request, int $id): JsonResponse
    {
        $store = $this->store($request);
        $category = $this->category($store, $id);
        if ($category->products()->exists()) {
            throw ValidationException::withMessages(['category' => 'انقل أو احذف أصناف القسم الأول.']);
        }
        $category->delete();

        return $this->menu($store);
    }

    public function deleteProduct(Request $request, int $id): JsonResponse
    {
        $store = $this->store($request);
        $this->product($store, $id)->delete(); // soft delete: الطلبات القديمة مش بتتأثر

        return $this->menu($store);
    }

    public function reorder(Request $request): JsonResponse
    {
        $store = $this->store($request);
        $data = $request->validate([
            'type' => ['required', 'in:categories,products'],
            'ids' => ['required', 'array', 'max:500'],
            'ids.*' => ['integer', 'distinct'],
        ]);
        $model = $data['type'] === 'categories' ? Category::class : Product::class;

        DB::transaction(function () use ($model, $store, $data) {
            foreach ($data['ids'] as $i => $id) {
                $model::where('store_id', $store->id)->whereKey($id)->update(['sort_order' => $i]);
            }
        });

        return $this->menu($store);
    }

    // البيانات جاية JSON في حقل data مع الصورة (multipart)
    private function input(Request $request, array $rules): array
    {
        $request->merge(json_decode((string) $request->input('data'), true) ?: []);
        $request->validate(['image' => self::IMAGE]);

        return $request->validate($rules);
    }

    private function persist(Request $request, Store $store, Category|Product $model, array $data): void
    {
        $old = $model->image_path;
        $remove = $data['remove_image'] ?? false;
        unset($data['remove_image']);

        if ($request->hasFile('image')) {
            $data['image_path'] = $request->file('image')->store("stores/{$store->id}/menu", 'public');
        } elseif ($remove) {
            $data['image_path'] = null;
        }
        $model->fill($data)->save();

        if ($old && $old !== $model->image_path) {
            DB::afterCommit(fn () => Storage::disk('public')->delete($old));
        }
    }

    private function sync($relation, array $rows, callable $map): void
    {
        $old = (clone $relation)->get()->keyBy('id');
        $kept = [];
        foreach ($rows as $i => $row) {
            $item = $old->get($row['id'] ?? 0) ?? $relation->make();
            $item->fill($map($row, $i))->save();
            $kept[] = $item->id;
        }
        $old->except($kept)->each->delete();
    }

    private function minor(float|int|string $value): int
    {
        return (int) round($value * 100);
    }

    private function store(Request $request): Store
    {
        return Store::where('owner_id', $request->user()->id)->oldest('id')->firstOrFail();
    }

    private function category(Store $store, int $id): Category
    {
        return Category::where('store_id', $store->id)->findOrFail($id);
    }

    private function product(Store $store, int $id): Product
    {
        return Product::where('store_id', $store->id)->findOrFail($id);
    }

    private function menu(Store $store): JsonResponse
    {
        $url = fn (?string $p) => $p ? "/storage/{$p}" : null;
        $categories = Category::where('store_id', $store->id)
            ->with(['products.variants', 'products.optionGroups.options'])
            ->orderBy('sort_order')->orderBy('id')->get();

        return response()->json(['data' => [
            'currency' => $store->currency ?? 'EGP',
            'categories' => $categories->map(fn ($c) => [
                'id' => $c->id, 'name' => $c->name, 'description' => $c->description,
                'is_active' => $c->is_active, 'image_url' => $url($c->image_path),
                'products' => $c->products->map(fn ($p) => [
                    ...$p->only(['id', 'category_id', 'name', 'description', 'is_available', 'is_featured', 'prep_minutes', 'calories']),
                    'price' => $p->base_price / 100,
                    'image_url' => $url($p->image_path),
                    'variants' => $p->variants->map(fn ($v) => [
                        'id' => $v->id, 'name' => $v->name, 'price' => $v->price / 100, 'is_available' => (bool) $v->is_available,
                    ]),
                    'groups' => $p->optionGroups->map(fn ($g) => [
                        'id' => $g->id, 'name' => $g->name, 'is_required' => (bool) $g->is_required, 'max_select' => $g->max_select,
                        'options' => $g->options->map(fn ($o) => [
                            'id' => $o->id, 'name' => $o->name, 'price' => $o->price_delta / 100, 'is_available' => (bool) $o->is_available,
                        ]),
                    ]),
                ]),
            ]),
        ]]);
    }
}
