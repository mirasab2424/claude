<?php

namespace App\Http\Middleware;

use App\Support\ApiException;
use App\Support\Devices;
use Closure;
use Illuminate\Http\Request;

class Authenticate
{
    public function handle(Request $request, Closure $next)
    {
        $device = Devices::find($request) ?? throw new ApiException(401, 'auth', 'Войдите заново');
        $request->attributes->set('device', $device);
        $request->attributes->set('user_id', $device->user_id);

        return $next($request);
    }
}
