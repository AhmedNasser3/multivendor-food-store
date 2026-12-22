<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Store extends Model
{
    use SoftDeletes;

    public const STATUS_PENDING = 'pending';
    public const STATUS_ACTIVE = 'active';
    public const STATUS_SUSPENDED = 'suspended';
    public const STATUS_CLOSED = 'closed';

    protected $fillable = [
        'owner_id', 'store_type_id', 'name', 'slug', 'description', 'logo_path', 'cover_path', 'phone', 'email',
        'status', 'approved_at', 'approved_by', 'suspension_reason',
        'city', 'area', 'address_line', 'latitude', 'longitude',
        'currency', 'timezone', 'commission_rate', 'tax_rate',
        'supports_pickup', 'supports_delivery', 'supports_dine_in',
        'min_order_amount', 'delivery_fee', 'delivery_radius_km', 'avg_prep_minutes', 'is_accepting_orders',
    ];

    protected function casts(): array
    {
        return [
            'store_type_id'       => 'integer',
            'approved_at'         => 'datetime',
            'supports_pickup'     => 'boolean',
            'supports_delivery'   => 'boolean',
            'supports_dine_in'    => 'boolean',
            'is_accepting_orders' => 'boolean',
        ];
    }

    public static function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'store';
        $slug = $base;
        $i = 2;

        while (static::withTrashed()->where('slug', $slug)->exists()) {
            $slug = $base . '-' . $i++;
        }

        return $slug;
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function storeType(): BelongsTo
    {
        return $this->belongsTo(StoreType::class);
    }

    public function members(): HasMany
    {
        return $this->hasMany(StoreMember::class);
    }
}
