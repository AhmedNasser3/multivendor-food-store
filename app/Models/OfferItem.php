<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OfferItem extends Model
{
    public $timestamps = false;

    protected $fillable = ['product_id', 'product_variant_id', 'custom_name', 'quantity'];

    protected $casts = [
        'product_id' => 'integer',
        'product_variant_id' => 'integer',
        'quantity' => 'integer',
    ];
}
