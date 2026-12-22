<?php

namespace App\Http\Requests\Auth;

use App\Support\AuthMessages;
use App\Support\Phone;
use Illuminate\Foundation\Http\FormRequest;

class AdminRegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'phone' => Phone::normalize($this->input('phone')),
            'email' => mb_strtolower(trim((string) $this->input('email'))),
        ]);
    }

    public function rules(): array
    {
        return [
            'name'             => ['required', 'string', 'min:2', 'max:120'],
            'email'            => ['required', 'email:rfc', 'max:255', 'unique:users,email'],
            'phone'            => ['nullable', 'regex:' . Phone::REGEX, 'unique:users,phone'],
            'password'         => ['required', 'string', 'min:10', 'max:100', 'confirmed'],
            'registration_key' => ['required', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'phone.regex'        => AuthMessages::get('phone_format'),
            'phone.unique'       => AuthMessages::get('phone_unique'),
            'email.unique'       => AuthMessages::get('email_unique'),
            'password.confirmed' => AuthMessages::get('password_confirm'),
        ];
    }
}
