<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StoreResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                  => $this->id,
            'name'                => $this->name,
            'slug'                => $this->slug,
            'status'              => $this->status,
            'store_type'          => $this->whenLoaded('storeType', fn () => $this->storeType?->only(['id', 'name', 'name_en'])),
            'city'                => $this->city,
            'area'                => $this->area,
            'address_line'        => $this->address_line,
            'phone'               => $this->phone,
            'email'               => $this->email,
            'supports_pickup'     => $this->supports_pickup,
            'supports_delivery'   => $this->supports_delivery,
            'supports_dine_in'    => $this->supports_dine_in,
            'is_accepting_orders' => $this->is_accepting_orders,
            'suspension_reason'   => $this->suspension_reason,
            'approved_at'         => $this->approved_at?->toIso8601String(),
            'created_at'          => $this->created_at?->toIso8601String(),
            'owner'               => $this->whenLoaded('owner', fn () => [
                'id'    => $this->owner->id,
                'name'  => $this->owner->name,
                'email' => $this->owner->email,
                'phone' => $this->owner->phone,
            ]),
        ];
    }
}
