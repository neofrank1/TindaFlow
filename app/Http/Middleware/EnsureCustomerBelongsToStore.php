<?php

namespace App\Http\Middleware;

use App\Models\Customer;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureCustomerBelongsToStore
{
    /** @param Closure(Request): Response $next */
    public function handle(Request $request, Closure $next): Response
    {
        $store = $request->user()?->store;
        $customer = $request->route('customer');

        abort_if($store === null, 403);
        abort_unless($customer instanceof Customer && $customer->store_id === $store->id, 404);

        return $next($request);
    }
}
