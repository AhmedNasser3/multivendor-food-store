<?php

use App\Http\Middleware\EnsurePlatformAdmin;
use App\Http\Middleware\EnsureStoreMember;
use App\Http\Middleware\SetLocale;
use App\Support\AuthMessages;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))

    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )

    ->withMiddleware(function (Middleware $middleware) {

        /*
         * Enable Sanctum Stateful API.
         * This enables session and CSRF middleware
         * for requests coming from configured SPA domains.
         */
        $middleware->statefulApi();

        /*
         * Append custom API middleware.
         */
        $middleware->api(
            append: [
                SetLocale::class,
            ]
        );

        /*
         * Register custom middleware aliases.
         */
        $middleware->alias([
            'store.member'   => EnsureStoreMember::class,
            'platform.admin' => EnsurePlatformAdmin::class,
        ]);
    })

    ->withExceptions(function (Exceptions $exceptions) {

        /*
         * Return JSON for unauthenticated API requests.
         */
        $exceptions->render(
            function (AuthenticationException $exception, Request $request) {

                if ($request->is('api/*')) {
                    return response()->json([
                        'message' => AuthMessages::get('unauthenticated'),
                    ], 401);
                }

                return null;
            }
        );
    })

    ->create();