<?php

namespace App\Http\Requests\Auth;

use App\Support\AuthMessages;
use App\Support\Phone;
use Illuminate\Foundation\Http\FormRequest;

class CustomerRegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'phone' => Phone::normalize($this->input('phone')),
            'email' => $this->filled('email') ? mb_strtolower(trim($this->input('email'))) : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'name'     => ['required', 'string', 'min:2', 'max:120'],
            'phone'    => ['required', 'regex:' . Phone::REGEX, 'unique:users,phone'],
            'email'    => ['nullable', 'email:rfc', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6', 'max:100', 'confirmed'],
            'terms'    => ['accepted'],
        ];
    }

    public function messages(): array
    {
        return [
            'phone.regex'         => AuthMessages::get('phone_format'),
            'phone.unique'        => AuthMessages::get('phone_unique'),
            'email.unique'        => AuthMessages::get('email_unique'),
            'password.confirmed'  => AuthMessages::get('password_confirm'),
            'terms.accepted'      => AuthMessages::get('terms'),
        ];
    }
}
