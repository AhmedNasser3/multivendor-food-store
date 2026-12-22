<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\CustomerRegisterRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\Auth\PortalAuthenticator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class CustomerAuthController extends Controller
{
    public function __construct(private readonly PortalAuthenticator $auth)
    {
    }

    public function register(CustomerRegisterRequest $request): JsonResponse
    {
        $user = User::create([
            'name'     => $request->string('name')->trim()->toString(),
            'phone'    => $request->input('phone'),
            'email'    => $request->input('email'),
            'password' => $request->input('password'),
            'locale'   => app()->getLocale(),
        ]);

        $this->auth->loginUser(
            $request,
            $user,
            false,
            PortalAuthenticator::CUSTOMER
        );

        return (new UserResource($user))->response()->setStatusCode(201);
    }

    public function login(LoginRequest $request): UserResource
    {
        return new UserResource($this->auth->attempt($request, PortalAuthenticator::CUSTOMER));
    }

    public function logout(Request $request): Response
    {
        $this->auth->logout($request);

        return response()->noContent();
    }
}
