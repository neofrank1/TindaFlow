<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Order;
use App\Models\Store;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    private const TIMEZONE = 'Asia/Manila';

    private const FIRST_HOUR = 8;

    private const LAST_HOUR = 20;

    private const PRODUCT_LIMIT = 100;

    private const ORDERS_PER_PAGE = 25;

    public function __invoke(Request $request): Response
    {
        $store = $request->user()?->store;

        if ($store === null) {
            return Inertia::render('dashboard', ['store' => null, 'data' => null, 'starterPacks' => []]);
        }

        return Inertia::render('dashboard', [
            'store' => [
                'name' => $store->name,
                'code' => $store->code,
                'location' => $store->location,
                'businessType' => $store->business_type->label(),
                'plan' => $store->plan->label(),
                'utangEnabled' => $store->utang_enabled,
                'lowStockAlerts' => $store->low_stock_alerts,
                'gcashNumber' => $store->gcash_number,
                'trialEndsAt' => $store->trial_ends_at?->toFormattedDateString(),
            ],
            'data' => $this->data($store, $request),
            'starterPacks' => $store->starter_packs,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function data(Store $store, Request $request): array
    {
        $search = trim((string) $request->query('q', ''));
        // The database stores times in the app timezone, so convert the Manila
        // day boundaries before they are used in queries.
        $dbTimezone = (string) config('app.timezone');
        $manilaMidnight = Carbon::now(self::TIMEZONE)->startOfDay();
        $startOfToday = $manilaMidnight->copy()->setTimezone($dbTimezone);
        $startOfYesterday = $manilaMidnight->copy()->subDay()->setTimezone($dbTimezone);

        $today = $store->orders()
            ->with('payments:id,order_id,method')
            ->where('status', '!=', OrderStatus::Refunded)
            ->where('created_at', '>=', $startOfToday)
            ->get();

        $yesterday = $store->orders()
            ->where('status', '!=', OrderStatus::Refunded)
            ->where('created_at', '>=', $startOfYesterday)
            ->where('created_at', '<', $startOfToday)
            ->get(['id', 'total_cents']);

        $hours = $today
            ->map(fn (Order $order) => $this->hourOf($order))
            ->all();

        // Show 8 AM to 8 PM at least, and stretch for early or late sales.
        $firstHour = min([self::FIRST_HOUR, ...$hours]);
        $lastHour = max([self::LAST_HOUR, ...$hours]);

        $hourly = [];

        for ($hour = $firstHour; $hour <= $lastHour; $hour++) {
            $hourly[$hour] = 0;
        }

        $payments = ['cash' => 0, 'ewallet' => 0, 'utang' => 0];

        foreach ($today as $order) {
            $hourly[$this->hourOf($order)] += $order->total_cents;

            $payments[$this->paymentGroup($order)]++;
        }

        $soldToday = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.store_id', $store->id)
            ->where('orders.status', '!=', OrderStatus::Refunded->value)
            ->where('orders.created_at', '>=', $startOfToday)
            ->selectRaw('order_items.product_id as product_id, order_items.name as name, SUM(order_items.quantity) as sold')
            ->groupBy('order_items.product_id', 'order_items.name')
            ->orderByDesc('sold')
            ->get();

        $soldByProduct = $soldToday->pluck('sold', 'product_id');

        $inventoryQuery = $store->products()
            ->when($search !== '', fn ($query) => $query->where('name', 'like', '%'.addcslashes($search, '%_\\').'%'));

        $toRow = fn ($product) => [
            'id' => $product->id,
            'name' => $product->name,
            'priceCents' => $product->price_cents,
            'stock' => $product->stock,
            'lowThreshold' => $product->low_stock_threshold,
            'soldToday' => (int) ($soldByProduct[$product->id] ?? 0),
        ];

        $inventory = (clone $inventoryQuery)
            ->orderBy('name')
            ->limit(self::PRODUCT_LIMIT)
            ->get()
            ->map($toRow)
            ->values();

        $lowStockQuery = $store->products()->whereColumn('stock', '<=', 'low_stock_threshold');
        $lowStock = (clone $lowStockQuery)->orderBy('stock')->orderBy('name')->limit(3)->get()->map($toRow)->values();

        $recent = $store->orders()
            ->with('payments:id,order_id,method')
            ->latest()
            ->limit(8)
            ->get()
            ->map(fn (Order $order) => [
                'id' => '#'.$order->id,
                'time' => $order->created_at?->copy()->setTimezone(self::TIMEZONE)->format('M j, g:i A'),
                'payment' => $this->paymentLabel($order),
                'status' => $order->status->label(),
                'totalCents' => $order->total_cents,
            ])
            ->values();

        $ordersPage = $store->orders()
            ->with(['items', 'payments:id,order_id,method', 'customer:id,name'])
            ->latest()
            ->orderByDesc('id')
            ->paginate(self::ORDERS_PER_PAGE, ['*'], 'orders_page');

        $orders = $ordersPage->getCollection()
            ->map(fn (Order $order) => [
                'id' => $order->id,
                'number' => '#'.$order->id,
                'time' => $order->created_at?->copy()->setTimezone(self::TIMEZONE)->format('M j, g:i A'),
                'customer' => $order->customer?->name,
                'payment' => $this->paymentLabel($order),
                'status' => $order->status->label(),
                'totalCents' => $order->total_cents,
                'items' => $order->items->map(fn ($item) => [
                    'name' => $item->name,
                    'quantity' => $item->quantity,
                    'unitPriceCents' => $item->unit_price_cents,
                ])->values(),
            ])
            ->values();

        $utang = $store->orders()
            ->with('customer:id,name')
            ->where('status', OrderStatus::Pending)
            ->whereNotNull('customer_id')
            ->get()
            ->groupBy('customer_id')
            ->map(fn ($orders) => [
                'id' => $orders->first()?->customer_id,
                'name' => $orders->first()?->customer->name ?? 'Suki',
                'balanceCents' => (int) $orders->sum('total_cents'),
                'orders' => $orders->count(),
                'since' => $orders->min('created_at')?->copy()->setTimezone(self::TIMEZONE)->format('M j'),
            ])
            ->sortByDesc('balanceCents')
            ->values();

        return [
            'todaysSalesCents' => (int) $today->sum('total_cents'),
            'yesterdaySalesCents' => (int) $yesterday->sum('total_cents'),
            'utangTodayCents' => (int) $today->filter(fn (Order $order) => $order->status === OrderStatus::Pending)->sum('total_cents'),
            'ordersCount' => $today->count(),
            'yesterdayOrdersCount' => $yesterday->count(),
            'hourly' => collect($hourly)->map(fn ($cents, $hour) => [
                'hour' => $hour,
                'cents' => $cents,
            ])->values(),
            'payments' => $payments,
            'recentOrders' => $recent,
            'orders' => $orders,
            'ordersPage' => $ordersPage->currentPage(),
            'ordersLastPage' => $ordersPage->lastPage(),
            'topProducts' => $soldToday->take(4)->map(fn ($row) => [
                'name' => $row->name,
                'sold' => (int) $row->sold,
            ])->values(),
            'inventory' => $inventory,
            'inventoryMatches' => (clone $inventoryQuery)->count(),
            'productCount' => $store->products()->count(),
            'lowStockCount' => (clone $lowStockQuery)->count(),
            'lowStock' => $lowStock,
            'utang' => $utang,
        ];
    }

    /**
     * The hour of day (Manila time) an order was rung up.
     */
    private function hourOf(Order $order): int
    {
        return $order->created_at?->copy()->setTimezone(self::TIMEZONE)->hour ?? self::FIRST_HOUR;
    }

    /**
     * Group an order as cash, e-wallet or utang (credit).
     */
    private function paymentGroup(Order $order): string
    {
        // An order with a suki attached was sold on credit, even once it is settled.
        if ($order->status === OrderStatus::Pending || $order->customer_id !== null) {
            return 'utang';
        }

        $method = $order->payments->first()?->method;

        return $method === PaymentMethod::Gcash || $method === PaymentMethod::Maya ? 'ewallet' : 'cash';
    }

    private function paymentLabel(Order $order): string
    {
        if ($order->customer_id !== null) {
            return $order->status === OrderStatus::Paid ? 'Utang (paid)' : 'Utang';
        }

        return match ($order->payments->first()?->method) {
            PaymentMethod::Gcash => 'GCash',
            PaymentMethod::Maya => 'Maya',
            default => 'Cash',
        };
    }
}
