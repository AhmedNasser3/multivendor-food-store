<?php

namespace App\Http\Controllers\Api\Store;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\StoreRegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\Role;
use App\Models\Store;
use App\Models\StoreMember;
use App\Models\User;
use App\Services\Auth\PortalAuthenticator;
use App\Support\ActivityLog;
use App\Support\AuthMessages;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

class StoreAuthController extends Controller
{
    public function __construct(private readonly PortalAuthenticator $auth)
    {
    }

    /** تسجيل صاحب متجر: يوزر + متجر (pending لحد ما الأدمن يوافق) + عضوية store_owner في معاملة واحدة */
    public function register(StoreRegisterRequest $request): JsonResponse
    {
        $user = DB::transaction(function () use ($request) {
            $ownerRoleId = Role::where('slug', 'store_owner')->where('scope', Role::SCOPE_STORE)->value('id');
            abort_if(! $ownerRoleId, 500, AuthMessages::get('roles_missing'));

            $user = User::create([
                'name'     => $request->string('owner_name')->trim()->toString(),
                'phone'    => $request->input('phone'),
                'email'    => $request->input('email'),
                'password' => $request->input('password'),
                'locale'   => app()->getLocale(),
            ]);

            $store = Store::create([
                'owner_id'          => $user->id,
                'store_type_id'     => $request->integer('store_type_id'),
                'name'              => $request->string('store_name')->trim()->toString(),
                'slug'              => Store::uniqueSlug($request->string('store_name')->toString()),
                'phone'             => $request->input('store_phone') ?: $user->phone,
                'email'             => $user->email,
                'status'            => Store::STATUS_PENDING,
                'city'              => $request->input('city'),
                'area'              => $request->input('area'),
                'address_line'      => $request->input('address_line'),
                'supports_delivery' => $request->boolean('supports_delivery'),
            ]);

            StoreMember::create([
                'store_id'  => $store->id,
                'user_id'   => $user->id,
                'role_id'   => $ownerRoleId,
                'status'    => 'active',
                'joined_at' => now(),
            ]);

            ActivityLog::record($user->id, 'store.registered', $store, $store->id);

            return $user;
        });

        $this->auth->loginUser($request, $user);

        return (new UserResource($user))->response()->setStatusCode(201);
    }

    public function login(LoginRequest $request): UserResource
    {
        return new UserResource($this->auth->attempt($request, PortalAuthenticator::STORE));
    }

    public function logout(Request $request): Response
    {
        $this->auth->logout($request);

        return response()->noContent();
    }
}
