<?php

namespace App\Services\Auth;

use App\Models\User;
use App\Support\AuthMessages;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * نقطة دخول واحدة لكل بوابات الدخول. اليوزر واحد والجلسة واحدة،
 * بس كل بوابة بتتحقق إن الحساب "يستاهل" يدخلها.
 */
class PortalAuthenticator
{
    public const CUSTOMER = 'customer';
    public const STORE = 'store';
    public const ADMIN = 'admin';

    private const MAX_ATTEMPTS = 5;

    public function attempt(Request $request, string $portal): User
    {
        $login = (string) $request->input('login');
        $password = (string) $request->input('password');

        $key = 'login:' . $portal . '|' . Str::lower($login) . '|' . $request->ip();

        if (RateLimiter::tooManyAttempts($key, self::MAX_ATTEMPTS)) {
            throw ValidationException::withMessages([
                'login' => AuthMessages::get('throttle', ['seconds' => RateLimiter::availableIn($key)]),
            ]);
        }

        $field = filter_var($login, FILTER_VALIDATE_EMAIL) ? 'email' : 'phone';
        $user = User::where($field, $login)->first();

        // نعمل Hash::check حتى لو اليوزر مش موجود عشان نقلل فرق التوقيت
        $hash = $user?->password ?? Hash::make(Str::random(12));

        if (! Hash::check($password, $hash) || ! $user) {
            RateLimiter::hit($key, 60);
            throw ValidationException::withMessages(['login' => AuthMessages::get('failed')]);
        }

        if (! $user->is_active) {
            throw ValidationException::withMessages(['login' => AuthMessages::get('inactive')]);
        }

        $this->assertPortalAccess($user, $portal);

        RateLimiter::clear($key);
        $this->loginUser($request, $user, $request->boolean('remember'));

        return $user;
    }

    public function loginUser(Request $request, User $user, bool $remember = false): void
    {
        Auth::guard('web')->login($user, $remember);
        $request->session()->regenerate();

        $user->forceFill(['last_login_at' => now()])->save();
    }

    public function logout(Request $request): void
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
    }

    private function assertPortalAccess(User $user, string $portal): void
    {
        $ok = match ($portal) {
            self::STORE => $user->storeMemberships()->where('status', 'active')->exists(),
            self::ADMIN => $user->platformRoles()->exists(),
            default     => true,
        };

        if (! $ok) {
            throw ValidationException::withMessages([
                'login' => AuthMessages::get($portal === self::STORE ? 'portal_store' : 'portal_admin'),
            ]);
        }
    }
}
