<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class StoreType extends Model
{
    protected $fillable = ['name', 'name_en', 'icon', 'sort_order', 'is_active'];

    protected $casts = ['is_active' => 'boolean', 'sort_order' => 'integer', 'stores_count' => 'integer'];

    public function scopeOrdered(Builder $q): Builder
    {
        return $q->orderBy('sort_order')->orderBy('id');
    }

    /** عدد المتاجر (غير المحذوفة) لكل قسم */
    public function scopeWithStoresCount(Builder $q): Builder
    {
        return $q->select('store_types.*')->selectSub(
            DB::table('stores')->selectRaw('count(*)')
                ->whereColumn('stores.store_type_id', 'store_types.id')
                ->whereNull('stores.deleted_at'),
            'stores_count'
        );
    }
}
