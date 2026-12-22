<?php

namespace App\Http\Requests\Store;

use App\Models\Store;
use Illuminate\Foundation\Http\FormRequest;

class UpdateStoreProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $hasLogo = Store::where('owner_id', $this->user()->id)->oldest('id')->value('logo_path');
        $image = ['image', 'mimes:jpg,jpeg,png,webp', 'max:2048'];
        $phone = ['nullable', 'string', 'regex:/^\+?[0-9]{8,15}$/'];

        // الاسم مش موجود هنا عن قصد: تغييره من الدعم بس
        return [
            'phone'           => ['required', 'string', 'regex:/^\+?[0-9]{8,15}$/'],
            'phone2'          => $phone,
            'whatsapp'        => $phone,
            'email'           => ['nullable', 'email', 'max:255'],
            'description'     => ['nullable', 'string', 'max:1000'],
            'city'            => ['required', 'string', 'max:100'],
            'area'            => ['nullable', 'string', 'max:100'],
            'address_line'    => ['nullable', 'string', 'max:255'],
            'logo'            => [$hasLogo ? 'nullable' : 'required', ...$image],
            'cover'           => ['nullable', ...$image],
            'remove_cover'    => ['sometimes', 'boolean'],
            'gallery'         => ['sometimes', 'array', 'max:8'],
            'gallery.*'       => $image,
            'remove_images'   => ['sometimes', 'array'],
            'remove_images.*' => ['integer'],
        ];
    }
}
