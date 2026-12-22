<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use SoftDeletes;
    protected $guarded = ["id"];
    protected $casts = ["is_available" => "boolean", "is_featured" => "boolean"];
    public function variants() { return $this->hasMany(ProductVariant::class)->orderBy("sort_order"); }
    public function optionGroups() { return $this->belongsToMany(OptionGroup::class, "product_option_group")->withPivot("sort_order")->orderByPivot("sort_order"); }
}
