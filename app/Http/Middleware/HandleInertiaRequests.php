<?php

namespace App\Http\Middleware;

use App\Enums\OrderStatus;
use App\Models\Order;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user(),
            ],
            'navCounts' => fn () => $this->navCounts($request),
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }

    /**
     * The numbers shown beside the sidebar menu on every store page.
     *
     * @return array{lowStock: int, utangCents: int}
     */
    private function navCounts(Request $request): array
    {
        $store = $request->user()?->store;

        if ($store === null) {
            return ['lowStock' => 0, 'utangCents' => 0];
        }

        return [
            'lowStock' => $store->products()->lowStock()->count(),
            'utangCents' => (int) $store->orders()
                ->where('status', OrderStatus::Pending)
                ->whereNotNull('customer_id')
                ->select('id', 'total_cents')
                ->withSum('payments', 'amount_cents')
                ->get()
                ->sum(fn (Order $order) => $order->balanceCents()),
        ];
    }
}
