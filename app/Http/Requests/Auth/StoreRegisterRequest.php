<?php

namespace App\Http\Requests\Auth;

use App\Support\AuthMessages;
use App\Support\Phone;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'phone'       => Phone::normalize($this->input('phone')),
            'store_phone' => Phone::normalize($this->input('store_phone')),
            'email'       => mb_strtolower(trim((string) $this->input('email'))),
        ]);
    }

    public function rules(): array
    {
        return [
            // المالك
            'owner_name'  => ['required', 'string', 'min:2', 'max:120'],
            'phone'       => ['required', 'regex:' . Phone::REGEX, 'unique:users,phone'],
            'email'       => ['required', 'email:rfc', 'max:255', 'unique:users,email'],
            'password'    => ['required', 'string', 'min:8', 'max:100', 'confirmed'],

            // المتجر
            'store_name'        => ['required', 'string', 'min:2', 'max:150'],
            'store_type_id'     => ['required', 'integer', Rule::exists('store_types', 'id')->where('is_active', true)],
            'store_phone'       => ['nullable', 'regex:' . Phone::REGEX],
            'city'              => ['required', 'string', 'max:100'],
            'area'              => ['nullable', 'string', 'max:100'],
            'address_line'      => ['nullable', 'string', 'max:255'],
            'supports_delivery' => ['sometimes', 'boolean'],

            'terms' => ['accepted'],
        ];
    }

    public function messages(): array
    {
        return [
            'store_type_id.required' => AuthMessages::get('store_type'),
            'store_type_id.exists'   => AuthMessages::get('store_type'),
            'phone.regex'        => AuthMessages::get('phone_format'),
            'store_phone.regex'  => AuthMessages::get('phone_format'),
            'phone.unique'       => AuthMessages::get('phone_unique'),
            'email.unique'       => AuthMessages::get('email_unique'),
            'password.confirmed' => AuthMessages::get('password_confirm'),
            'terms.accepted'     => AuthMessages::get('terms'),
        ];
    }
}
