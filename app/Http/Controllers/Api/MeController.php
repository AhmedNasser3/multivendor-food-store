<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Services\Auth\PortalAuthenticator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MeController extends Controller
{
    public function __construct(
        private readonly PortalAuthenticator $auth
    ) {}

    public function show(Request $request): UserResource|JsonResponse
    {
        $portal = (string) $request->query('portal', '');

        if (! in_array($portal, [
            PortalAuthenticator::ADMIN,
            PortalAuthenticator::STORE,
            PortalAuthenticator::CUSTOMER,
        ], true)) {
            return response()->json(null);
        }

        $user = $this->auth->currentUser($request, $portal);

        if (! $user) {
            return response()->json(null);
        }

        return new UserResource($user);
    }
}