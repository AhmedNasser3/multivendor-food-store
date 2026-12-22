<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\AdminRegisterRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\UserResource;
use App\Models\Role;
use App\Models\User;
use App\Services\Auth\PortalAuthenticator;
use App\Support\AuthMessages;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AdminAuthController extends Controller
{
    public function __construct(private readonly PortalAuthenticator $auth)
    {
    }

    /**
     * تسجيل أدمن: مقفول إلا لو PLATFORM_ADMIN_REGISTRATION_ENABLED=true
     * ومحتاج PLATFORM_ADMIN_REGISTRATION_KEY. أول واحد = super_admin، الباقي = admin.
     */
    public function register(AdminRegisterRequest $request): JsonResponse
    {
        abort_unless(config('platform.admin_registration_enabled'), 403, AuthMessages::get('admin_reg_off'));

        $expected = (string) config('platform.admin_registration_key');
        $given = (string) $request->input('registration_key');

        if ($expected === '' || ! hash_equals($expected, $given)) {
            throw ValidationException::withMessages(['registration_key' => AuthMessages::get('bad_key')]);
        }

        $user = DB::transaction(function () use ($request) {
            $superExists = DB::table('platform_role_user as pru')
                ->join('roles as r', 'r.id', '=', 'pru.role_id')
                ->where('r.slug', 'super_admin')
                ->lockForUpdate()
                ->exists();

            $roleId = Role::where('slug', $superExists ? 'admin' : 'super_admin')
                ->where('scope', Role::SCOPE_PLATFORM)
                ->value('id');
            abort_if(! $roleId, 500, AuthMessages::get('roles_missing'));

            $user = User::create([
                'name'     => $request->string('name')->trim()->toString(),
                'email'    => $request->input('email'),
                'phone'    => $request->input('phone'),
                'password' => $request->input('password'),
                'locale'   => app()->getLocale(),
            ]);

            $user->platformRoles()->attach($roleId);

            return $user;
        });

        $this->auth->loginUser($request, $user);

        return (new UserResource($user))->response()->setStatusCode(201);
    }

    public function login(LoginRequest $request): UserResource
    {
        return new UserResource($this->auth->attempt($request, PortalAuthenticator::ADMIN));
    }

    public function logout(Request $request): Response
    {
        $this->auth->logout($request);

        return response()->noContent();
    }
}
