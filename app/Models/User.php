<?php

namespace App\Models;

use App\Models\Concerns\HasRolesAndStores;
use App\Support\Phone;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes, HasRolesAndStores;

    protected $fillable = [
        'name', 'email', 'phone', 'password', 'avatar_path', 'locale', 'is_active',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'phone_verified_at' => 'datetime',
            'last_login_at'     => 'datetime',
            'password'          => 'hashed',
            'is_active'         => 'boolean',
        ];
    }

    protected function phone(): Attribute
    {
        return Attribute::make(set: fn (?string $v) => Phone::normalize($v));
    }

    protected function email(): Attribute
    {
        return Attribute::make(set: fn (?string $v) => $v ? Str::lower(trim($v)) : null);
    }
}
