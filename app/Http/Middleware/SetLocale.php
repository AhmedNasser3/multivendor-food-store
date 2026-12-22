<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        $lang = substr((string) $request->header('Accept-Language', 'ar'), 0, 2);
        app()->setLocale($lang === 'en' ? 'en' : 'ar');

        return $next($request);
    }
}
