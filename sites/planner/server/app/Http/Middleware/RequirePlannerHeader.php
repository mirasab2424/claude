<?php

namespace App\Http\Middleware;

use App\Support\ApiException;
use Closure;
use Illuminate\Http\Request;

/** Чужой сайт не может поставить свой заголовок без CORS, поэтому запрос с нашим cookie он не подделает. */
class RequirePlannerHeader
{
    public function handle(Request $request, Closure $next)
    {
        if ($request->isMethod('POST') && $request->header('X-Planner') !== '1') {
            throw new ApiException(403, 'header', 'Запрос пришёл не из приложения');
        }

        return $next($request)->header('Cache-Control', 'no-store');
    }
}
