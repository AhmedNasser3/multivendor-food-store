<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\StoreType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class StoreTypeController extends Controller
{
    public function index()
    {
        return response()->json(['data' => StoreType::withStoresCount()->ordered()->get()]);
    }

    /** للتاجر وقت إنشاء المتجر: المفعّل فقط */
    public function active()
    {
        return response()->json([
            'data' => StoreType::where('is_active', true)->ordered()->get(['id', 'name', 'name_en', 'icon']),
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $data['sort_order'] = (int) StoreType::max('sort_order') + 1;
        $type = StoreType::create($data);

        return response()->json(['data' => $this->fresh($type->id)], 201);
    }

    public function update(Request $request, StoreType $storeType)
    {
        $storeType->update($this->validated($request, $storeType));

        return response()->json(['data' => $this->fresh($storeType->id)]);
    }

    public function destroy(StoreType $storeType)
    {
        // بنشمل المتاجر المحذوفة soft delete لأن الـ foreign key لسه مربوط بيها
        $used = DB::table('stores')->where('store_type_id', $storeType->id)->exists();
        abort_if($used, 422, 'لا يمكن حذف قسم مرتبط بمتاجر');

        $storeType->delete();

        return response()->noContent();
    }

    public function reorder(Request $request)
    {
        $ids = $request->validate([
            'ids' => ['required', 'array'],
            'ids.*' => ['integer', 'distinct', 'exists:store_types,id'],
        ])['ids'];

        abort_if(count($ids) !== StoreType::count(), 422, 'القائمة اتغيرت، حدّث الصفحة وحاول تاني');

        DB::transaction(function () use ($ids) {
            foreach ($ids as $i => $id) {
                StoreType::whereKey($id)->update(['sort_order' => $i + 1]);
            }
        });

        return response()->noContent();
    }

    private function fresh(int $id): StoreType
    {
        return StoreType::withStoresCount()->findOrFail($id);
    }

    private function validated(Request $request, ?StoreType $type = null): array
    {
        $sometimes = $type ? 'sometimes' : 'required';

        return $request->validate([
            'name' => [$sometimes, 'required', 'string', 'max:100', Rule::unique('store_types', 'name')->ignore($type)],
            'name_en' => ['nullable', 'string', 'max:100'],
            'icon' => ['sometimes', 'required', 'string', 'max:30'],
            'is_active' => ['sometimes', 'boolean'],
        ], [
            'name.required' => 'اكتب اسم القسم',
            'name.unique' => 'القسم موجود مسبقاً',
        ]);
    }
}
