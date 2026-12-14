<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatus;
use App\Enums\Plan;
use App\Models\Order;
use App\Models\Store;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class SuperadminController extends Controller
{
    private const MAINTENANCE_CACHE_KEY = 'tindaflow.maintenance_mode';

    /**
     * Display the TindaFlow platform administration console.
     */
    public function index(): Response
    {
        $thirtyDaysAgo = now()->subDays(30);
        $startOfToday = now()->startOfDay();

        $stores = Store::query()
            ->with('user:id,name,email')
            ->withCount('orders')
            ->withSum([
                'orders as gmv_30d_cents' => fn ($query) => $query
                    ->where('status', '!=', OrderStatus::Refunded)
                    ->where('created_at', '>=', $thirtyDaysAgo),
            ], 'total_cents')
            ->latest()
            ->get()
            ->map(fn (Store $store): array => [
                'id' => $store->id,
                'name' => $store->name,
                'code' => $store->code,
                'location' => $store->location ?? 'Philippines',
                'ownerName' => $store->user->name ?? 'Store Owner',
                'ownerEmail' => $store->user->email ?? '',
                'plan' => $store->plan->value,
                'planLabel' => $store->plan === Plan::Pro ? 'Pro' : 'Starter',
                'billingCycle' => $store->billing_cycle->value,
                'onTrial' => $store->onTrial(),
                'gmv30dCents' => (int) ($store->getAttribute('gmv_30d_cents') ?? 0),
                'ordersCount' => (int) ($store->getAttribute('orders_count') ?? 0),
                'status' => 'Active',
            ])
            ->values();

        $activeStores = $stores->count();
        $proStores = $stores->where('plan', Plan::Pro->value)->count();
        $pendingUpgrades = $stores
            ->where('plan', Plan::Starter->value)
            ->values()
            ->all();

        $gmv30dCents = (int) Order::query()
            ->where('status', '!=', OrderStatus::Refunded)
            ->where('created_at', '>=', $thirtyDaysAgo)
            ->sum('total_cents');

        $storesAddedToday = Store::query()
            ->where('created_at', '>=', $startOfToday)
            ->count();

        return Inertia::render('superadmin', [
            'metrics' => [
                'activeStores' => $activeStores,
                'storesAddedToday' => $storesAddedToday,
                'proStores' => $proStores,
                'gmv30dCents' => $gmv30dCents,
                'pendingUpgradesCount' => count($pendingUpgrades),
            ],
            'stores' => $stores->all(),
            'pendingUpgrades' => $pendingUpgrades,
            'maintenanceMode' => (bool) Cache::get(self::MAINTENANCE_CACHE_KEY, false),
        ]);
    }

    /**
     * Toggle platform maintenance mode state.
     */
    public function toggleMaintenance(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'enabled' => ['required', 'boolean'],
        ]);

        $enabled = (bool) $validated['enabled'];
        Cache::forever(self::MAINTENANCE_CACHE_KEY, $enabled);

        Inertia::flash('toast', [
            'type' => $enabled ? 'warning' : 'success',
            'message' => $enabled
                ? 'Maintenance Mode enabled across PH edge.'
                : 'Maintenance Mode disabled.',
        ]);

        return back();
    }

    /**
     * Approve and upgrade a tenant store to the Pro tier.
     */
    public function approvePro(Store $store): RedirectResponse
    {
        $store->update([
            'plan' => Plan::Pro,
            'trial_ends_at' => null,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Approved Pro tier for {$store->name}.",
        ]);

        return back();
    }
}
