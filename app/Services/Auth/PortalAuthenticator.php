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

class PortalAuthenticator
{
    public const CUSTOMER = 'customer';
    public const STORE = 'store';
    public const ADMIN = 'admin';

    private const MAX_ATTEMPTS = 5;

    public function attempt(Request $request, string $portal): User
    {
        $this->validatePortal($portal);

        $login = (string) $request->input('login');
        $password = (string) $request->input('password');

        $key = 'login:' . $portal . '|' . Str::lower($login) . '|' . $request->ip();

        if (RateLimiter::tooManyAttempts($key, self::MAX_ATTEMPTS)) {
            throw ValidationException::withMessages([
                'login' => AuthMessages::get('throttle', [
                    'seconds' => RateLimiter::availableIn($key),
                ]),
            ]);
        }

        $field = filter_var($login, FILTER_VALIDATE_EMAIL) ? 'email' : 'phone';
        $user = User::where($field, $login)->first();

        $hash = $user?->password ?? Hash::make(Str::random(12));

        if (!Hash::check($password, $hash) || !$user) {
            RateLimiter::hit($key, 60);

            throw ValidationException::withMessages([
                'login' => AuthMessages::get('failed'),
            ]);
        }

        if (!$user->is_active) {
            throw ValidationException::withMessages([
                'login' => AuthMessages::get('inactive'),
            ]);
        }

        $this->assertPortalAccess($user, $portal);

        RateLimiter::clear($key);

        $this->loginUser(
            $request,
            $user,
            $request->boolean('remember'),
            $portal
        );

        return $user;
    }

    public function loginUser(
        Request $request,
        User $user,
        bool $remember = false,
        ?string $portal = null
    ): void {
        if ($portal !== null) {
            $this->validatePortal($portal);
            $this->assertPortalAccess($user, $portal);
        }

        Auth::guard('web')->logout();

        Auth::guard('web')->login($user, $remember);

        $request->session()->regenerate();

        if ($portal !== null) {
            $request->session()->put('auth_portal', $portal);
        }

        $user->forceFill([
            'last_login_at' => now(),
        ])->save();
    }

    public function currentUser(Request $request, string $portal): ?User
    {
        $this->validatePortal($portal);

        $user = Auth::guard('web')->user();

        if (!$user || !$user->is_active) {
            return null;
        }

        if ($request->session()->get('auth_portal') !== $portal) {
            return null;
        }

        return $this->hasPortalAccess($user, $portal) ? $user : null;
    }

    public function logout(Request $request): void
    {
        Auth::guard('web')->logout();

        if ($request->hasSession()) {
            $request->session()->forget('auth_portal');
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }
    }

    private function hasPortalAccess(User $user, string $portal): bool
    {
        return match ($portal) {
            self::CUSTOMER => true,
            self::STORE => $user->storeMemberships()
                ->where('status', 'active')
                ->exists(),
            self::ADMIN => $user->platformRoles()->exists(),
            default => false,
        };
    }

    private function assertPortalAccess(User $user, string $portal): void
    {
        if (!$this->hasPortalAccess($user, $portal)) {
            throw ValidationException::withMessages([
                'login' => AuthMessages::get(
                    $portal === self::STORE ? 'portal_store' : 'portal_admin'
                ),
            ]);
        }
    }

    private function validatePortal(string $portal): void
    {
        if (!in_array($portal, [
            self::CUSTOMER,
            self::STORE,
            self::ADMIN,
        ], true)) {
            throw ValidationException::withMessages([
                'login' => 'Invalid portal.',
            ]);
        }
    }
}