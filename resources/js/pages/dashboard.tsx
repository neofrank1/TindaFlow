import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Copy, Plus } from 'lucide-react';
import { useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { toast } from 'sonner';
import CustomersPanel from '@/components/dashboard/customers-panel';
import {
    InventoryTable,
    StarterPackLoader,
} from '@/components/dashboard/inventory-panel';
import OrdersPanel from '@/components/dashboard/orders-panel';
import PosDrawer from '@/components/dashboard/pos-drawer';
import StoreNav from '@/components/dashboard/store-nav';
import type { View } from '@/components/dashboard/store-nav';
import TakePayment from '@/components/dashboard/take-payment';
import { hourLabel, peso } from '@/components/dashboard/types';
import type {
    DashboardData,
    InventoryItem,
    StoreInfo,
} from '@/components/dashboard/types';
import { showViewLoader } from '@/hooks/use-page-loader';
import StoreShell from '@/layouts/store-shell';
import { cn } from '@/lib/utils';

const titles: Record<View, string> = {
    dashboard: 'Dashboard',
    orders: 'Orders',
    inventory: 'Paninda & Stock',
    utang: 'Suki Utang',
    customers: 'Suki',
};

function Card({
    className,
    children,
}: {
    className?: string;
    children: ReactNode;
}) {
    return (
        <div
            className={cn(
                'rounded-2xl border border-slate-700/20 bg-navy-800 transition-colors hover:border-sky-400/30',
                className,
            )}
        >
            {children}
        </div>
    );
}

function Empty({ children }: { children: ReactNode }) {
    return (
        <p className="rounded-xl border border-dashed border-slate-700/80 px-4 py-6 text-center text-xs text-slate-400">
            {children}
        </p>
    );
}

/** "+12%" style comparison against yesterday, or a plain note when there is nothing to compare. */
function versus(now: number, before: number, unit = ''): string {
    if (before === 0) {
        return now === 0 ? 'No sales yet' : 'First sales to compare';
    }

    if (now === before) {
        return 'Same as yesterday';
    }

    const diff = now - before;

    if (unit) {
        return `${diff > 0 ? '+' : ''}${diff} ${unit} vs yesterday`;
    }

    const pct = Math.round((diff / before) * 100);

    return `${pct > 0 ? '+' : ''}${pct}% vs yesterday`;
}

const flowTone = (now: number, before: number) =>
    before > 0 && now < before ? 'text-rose-400' : 'text-emerald-400';

function AddProduct() {
    const form = useForm({ name: '', price: '', stock: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/products', {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Product added.');
                form.reset();
            },
        });
    };

    const field =
        'w-full rounded-xl border border-slate-700 bg-navy-900 px-3 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none';

    return (
        <Card className="p-5">
            <h3 className="mb-3 font-display text-sm font-bold text-white">
                Add a product
            </h3>
            <form
                onSubmit={submit}
                className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-start"
            >
                <div>
                    <input
                        className={field}
                        placeholder="Product name"
                        aria-label="Product name"
                        value={form.data.name}
                        onChange={(e) => form.setData('name', e.target.value)}
                    />
                    {form.errors.name && (
                        <p className="mt-1 text-[11px] text-rose-400">
                            {form.errors.name}
                        </p>
                    )}
                </div>
                <div>
                    <input
                        className={field}
                        placeholder="Price (₱)"
                        aria-label="Price in pesos"
                        inputMode="decimal"
                        value={form.data.price}
                        onChange={(e) => form.setData('price', e.target.value)}
                    />
                    {form.errors.price && (
                        <p className="mt-1 text-[11px] text-rose-400">
                            {form.errors.price}
                        </p>
                    )}
                </div>
                <div>
                    <input
                        className={field}
                        placeholder="Stock"
                        aria-label="Starting stock"
                        inputMode="numeric"
                        value={form.data.stock}
                        onChange={(e) => form.setData('stock', e.target.value)}
                    />
                    {form.errors.stock && (
                        <p className="mt-1 text-[11px] text-rose-400">
                            {form.errors.stock}
                        </p>
                    )}
                </div>
                <button
                    type="submit"
                    disabled={form.processing}
                    className="tactile-btn rounded-xl bg-sky-400 px-4 py-2.5 text-xs font-extrabold text-navy-950 hover:bg-sky-300 disabled:opacity-60"
                >
                    Add
                </button>
            </form>
        </Card>
    );
}

export default function Dashboard({
    store,
    data,
    starterPacks = [],
}: {
    store: StoreInfo | null;
    data: DashboardData | null;
    starterPacks?: string[];
}) {
    const { url } = usePage();
    const params = new URL(url, window.location.origin).searchParams;
    const [view, setView] = useState<View>(() => {
        const requested = params.get('view');

        return requested === 'inventory' ||
            requested === 'utang' ||
            requested === 'customers' ||
            requested === 'orders'
            ? requested
            : 'dashboard';
    });
    const [drawer, setDrawer] = useState(() => params.get('pos') === '1');
    const [hour, setHour] = useState<{ hour: number; cents: number } | null>(
        null,
    );

    const go = (v: View) => {
        if (v === 'customers' || view === 'customers') {
            if (timer.current) {
                clearTimeout(timer.current);
            }
            router.get('/dashboard', { view: v });
            return;
        }
        if (v !== view) {
            showViewLoader(titles[v]);
        }

        setView(v);
    };

    const [query, setQuery] = useState('');
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Reload only the dashboard data for a search or an orders page.
    const reload = (params: { q?: string; orders_page?: number }) =>
        router.get(
            '/dashboard',
            {
                q: params.q || undefined,
                orders_page:
                    params.orders_page && params.orders_page > 1
                        ? params.orders_page
                        : undefined,
            },
            {
                only: ['data'],
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );

    const search = (value: string) => {
        setQuery(value);

        if (timer.current) {
            clearTimeout(timer.current);
        }

        timer.current = setTimeout(() => reload({ q: value.trim() }), 300);
    };

    const inventory: InventoryItem[] = data?.inventory ?? [];
    const productCount = data?.productCount ?? 0;
    const suki = data?.utang ?? [];
    const hourly = data?.hourly ?? [];
    const lowItems = data?.lowStock ?? [];
    const lowCount = data?.lowStockCount ?? 0;
    const alerts = store?.lowStockAlerts ?? true;
    const todaysSales = data?.todaysSalesCents ?? 0;
    const ordersCount = data?.ordersCount ?? 0;
    const average = ordersCount > 0 ? Math.round(todaysSales / ordersCount) : 0;
    const yesterdayAverage =
        data && data.yesterdayOrdersCount > 0
            ? Math.round(data.yesterdaySalesCents / data.yesterdayOrdersCount)
            : 0;
    const payments = data?.payments ?? { cash: 0, ewallet: 0, utang: 0 };
    const payTotal = payments.cash + payments.ewallet + payments.utang;
    const pct = (n: number) =>
        payTotal > 0 ? Math.round((n / payTotal) * 100) : 0;
    const cashPct = pct(payments.cash);
    const walletPct = pct(payments.ewallet);
    const utangPct = payTotal > 0 ? Math.max(0, 100 - cashPct - walletPct) : 0;
    const maxHour = Math.max(0, ...hourly.map((h) => h.cents));
    const peak = maxHour > 0 ? hourly.find((h) => h.cents === maxHour) : null;
    const hasHourly = maxHour > 0;

    const [restocking, setRestocking] = useState<number | null>(null);

    const restock = (item: InventoryItem) => {
        if (restocking !== null) {
            return;
        }

        router.post(
            `/products/${item.id}/restock`,
            {},
            {
                preserveScroll: true,
                onStart: () => setRestocking(item.id),
                onFinish: () => setRestocking(null),
                onSuccess: () =>
                    toast.success(
                        `Restocked +10 ${item.name} (${item.stock + 10} in stock)`,
                    ),
            },
        );
    };

    const copyCode = async () => {
        if (!store) {
            return;
        }

        try {
            await navigator.clipboard.writeText(store.code);
            toast.success(`Copied store code: ${store.code}`);
        } catch {
            toast.error(
                'Could not copy. Select the code and copy it manually.',
            );
        }
    };

    const storeName = store?.name ?? 'your store';

    return (
        <>
            <Head title={titles[view]} />
            <StoreShell
                title={titles[view]}
                nav={
                    <StoreNav
                        active={view}
                        onView={go}
                        onPos={
                            view === 'customers'
                                ? undefined
                                : () => setDrawer(true)
                        }
                    />
                }
            >
                <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-7">
                    {store && (
                        <Card className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
                            <div>
                                <h1 className="font-display text-base font-bold text-white sm:text-lg">
                                    Mabuhay! {store.name} is ready.
                                </h1>
                                <p className="mt-1 text-xs text-slate-400">
                                    {store.businessType}
                                    {store.location &&
                                        ` • ${store.location}`} •{' '}
                                    <span className="font-medium text-slate-300">
                                        {store.plan}
                                    </span>
                                    {store.trialEndsAt &&
                                        ` (trial until ${store.trialEndsAt})`}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={copyCode}
                                title="Copy store code"
                                className="tactile-btn group self-start rounded-xl border border-slate-800 bg-navy-900/90 px-3.5 py-2 text-left hover:border-sky-400/40 hover:bg-navy-850 sm:self-auto sm:text-right"
                            >
                                <span className="flex items-center gap-1 text-[10px] font-medium text-slate-400 transition-colors group-hover:text-sky-400">
                                    Store code <Copy className="size-3" />
                                </span>
                                <span className="font-mono text-sm font-bold tracking-wider text-white sm:text-base">
                                    {store.code}
                                </span>
                            </button>
                        </Card>
                    )}

                    {!store && (
                        <Card className="p-6 text-center">
                            <h2 className="font-display text-lg font-bold text-white">
                                No store on this account yet
                            </h2>
                            <p className="mt-1 text-xs text-slate-400">
                                Register a store to start ringing up sales and
                                tracking paninda.
                            </p>
                        </Card>
                    )}

                    {store && view === 'dashboard' && (
                        <div className="space-y-6">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                                        Dashboard
                                    </h2>
                                    <p className="mt-0.5 text-xs text-slate-400">
                                        Daily summary for {storeName}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setDrawer(true)}
                                    className="tactile-btn inline-flex items-center gap-2 rounded-xl bg-sky-400 px-4 py-2.5 font-display text-xs font-extrabold text-navy-950 shadow-lg shadow-sky-400/20 hover:bg-sky-300 sm:text-sm"
                                >
                                    <Plus className="size-4" /> New sale
                                </button>
                            </div>

                            <div
                                className={cn(
                                    'grid gap-4 sm:grid-cols-2',
                                    alerts
                                        ? 'xl:grid-cols-5'
                                        : 'xl:grid-cols-4',
                                )}
                            >
                                <Card className="p-5">
                                    <p className="text-xs font-medium text-slate-400">
                                        Today&apos;s sales
                                    </p>
                                    <p className="mt-2 font-display text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                                        {peso(todaysSales)}
                                    </p>
                                    <p
                                        className={cn(
                                            'mt-2 text-xs font-semibold',
                                            flowTone(
                                                todaysSales,
                                                data?.yesterdaySalesCents ?? 0,
                                            ),
                                        )}
                                    >
                                        {versus(
                                            todaysSales,
                                            data?.yesterdaySalesCents ?? 0,
                                        )}
                                    </p>
                                    {(data?.utangTodayCents ?? 0) > 0 && (
                                        <p className="mt-1 text-[11px] text-amber-200">
                                            Includes{' '}
                                            {peso(data?.utangTodayCents ?? 0)}{' '}
                                            on utang, not yet collected
                                        </p>
                                    )}
                                </Card>
                                <Card className="p-5">
                                    <p className="text-xs font-medium text-slate-400">
                                        Collected today
                                    </p>
                                    <p className="mt-2 font-display text-2xl font-extrabold text-emerald-400 tabular-nums sm:text-3xl">
                                        {peso(data?.collectedTodayCents ?? 0)}
                                    </p>
                                    <p className="mt-2 text-xs text-slate-400">
                                        Includes payments on older utang
                                    </p>
                                </Card>
                                <Card className="p-5">
                                    <p className="text-xs font-medium text-slate-400">
                                        Orders
                                    </p>
                                    <p className="mt-2 font-display text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                                        {ordersCount}
                                    </p>
                                    <p className="mt-2 text-xs font-semibold text-slate-300">
                                        {versus(
                                            ordersCount,
                                            data?.yesterdayOrdersCount ?? 0,
                                            'orders',
                                        )}
                                    </p>
                                </Card>
                                <Card className="p-5">
                                    <p className="text-xs font-medium text-slate-400">
                                        Average order
                                    </p>
                                    <p className="mt-2 font-display text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                                        {peso(average)}
                                    </p>
                                    <p className="mt-2 text-xs font-medium text-slate-400">
                                        {yesterdayAverage > 0
                                            ? `${peso(yesterdayAverage)} yesterday`
                                            : 'Per order, today'}
                                    </p>
                                </Card>
                                {alerts && (
                                    <button
                                        type="button"
                                        onClick={() => go('inventory')}
                                        className="rounded-2xl border border-amber-300 bg-amber-100 p-5 text-left text-navy-950 shadow-lg transition-all hover:brightness-95"
                                    >
                                        <p className="text-xs font-semibold text-amber-950/80">
                                            Low stock items
                                        </p>
                                        <p className="mt-2 font-display text-2xl font-extrabold tabular-nums sm:text-3xl">
                                            {lowCount}
                                        </p>
                                        <span className="mt-2 inline-block text-xs font-bold text-amber-950 underline underline-offset-2">
                                            Review inventory →
                                        </span>
                                    </button>
                                )}
                            </div>

                            <div className="grid gap-5 lg:grid-cols-12">
                                <Card className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-8">
                                    <div className="mb-6 flex items-center justify-between gap-2">
                                        <div>
                                            <h3 className="font-display text-sm font-bold text-white sm:text-base">
                                                Sales by hour
                                            </h3>
                                            <p
                                                className="mt-0.5 text-[11px] text-slate-400"
                                                aria-live="polite"
                                            >
                                                {hour ? (
                                                    <>
                                                        Selected{' '}
                                                        <strong className="text-white">
                                                            {hourLabel(
                                                                hour.hour,
                                                            ).toUpperCase()}
                                                        </strong>{' '}
                                                        · Sales:{' '}
                                                        <strong className="text-sky-400 tabular-nums">
                                                            {peso(hour.cents)}
                                                        </strong>
                                                    </>
                                                ) : (
                                                    'Hover or tap a bar to inspect hourly sales'
                                                )}
                                            </p>
                                        </div>
                                        {peak && (
                                            <span className="text-xs font-semibold text-slate-300 tabular-nums">
                                                Peak:{' '}
                                                {hourLabel(
                                                    peak.hour,
                                                ).toUpperCase()}{' '}
                                                · {peso(peak.cents)}
                                            </span>
                                        )}
                                    </div>
                                    {hasHourly ? (
                                        <div
                                            className="grid h-44 items-end gap-1.5 pt-4 sm:h-48 sm:gap-2.5"
                                            style={{
                                                gridTemplateColumns: `repeat(${hourly.length}, minmax(0, 1fr))`,
                                            }}
                                        >
                                            {hourly.map((h) => (
                                                <button
                                                    key={h.hour}
                                                    type="button"
                                                    onMouseEnter={() =>
                                                        setHour(h)
                                                    }
                                                    onFocus={() => setHour(h)}
                                                    onClick={() => setHour(h)}
                                                    aria-label={`${hourLabel(h.hour)}: ${peso(h.cents)}`}
                                                    className="group flex h-full cursor-pointer flex-col items-center justify-end gap-2"
                                                >
                                                    <span
                                                        className={cn(
                                                            'w-full rounded-md transition-all duration-200 sm:rounded-lg',
                                                            h === peak
                                                                ? 'bg-red-500 hover:bg-red-400'
                                                                : 'bg-[#2B435D] hover:bg-sky-400',
                                                        )}
                                                        style={{
                                                            height: `${Math.max(4, Math.round((h.cents / maxHour) * 100))}%`,
                                                        }}
                                                    />
                                                    <span className="text-[10px] font-medium text-slate-400 group-hover:text-white">
                                                        {hourLabel(h.hour)}
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    ) : (
                                        <Empty>
                                            No sales yet today. Ring up your
                                            first sale and the hourly chart will
                                            fill in.
                                        </Empty>
                                    )}
                                </Card>

                                <Card className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-4">
                                    <div>
                                        <h3 className="mb-5 font-display text-sm font-bold text-white sm:text-base">
                                            Payment methods
                                        </h3>
                                        <div className="space-y-4">
                                            {[
                                                ['Cash', cashPct, 'bg-sky-400'],
                                                [
                                                    'E-wallet (GCash / Maya)',
                                                    walletPct,
                                                    'bg-sky-400',
                                                ],
                                                [
                                                    'Suki utang / credit',
                                                    utangPct,
                                                    'bg-amber-300',
                                                ],
                                            ].map(([label, share, color]) => (
                                                <div key={label as string}>
                                                    <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                                                        <span className="text-slate-200">
                                                            {label as string}
                                                        </span>
                                                        <span className="text-white tabular-nums">
                                                            {share as number}%
                                                        </span>
                                                    </div>
                                                    <div className="h-2 w-full overflow-hidden rounded-full bg-navy-950">
                                                        <div
                                                            className={cn(
                                                                'h-full rounded-full transition-all duration-500',
                                                                color as string,
                                                            )}
                                                            style={{
                                                                width: `${share}%`,
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <p className="mt-6 border-t border-slate-800/80 pt-3 text-[11px] text-slate-400">
                                        {payTotal > 0
                                            ? 'Share of today’s orders by payment type.'
                                            : 'Fills in after your first sale today.'}
                                    </p>
                                </Card>
                            </div>

                            <div className="grid gap-5 lg:grid-cols-12">
                                <Card className="p-5 sm:p-6 lg:col-span-8">
                                    <div className="mb-4 flex items-center justify-between">
                                        <h3 className="font-display text-sm font-bold text-white sm:text-base">
                                            Recent orders
                                        </h3>
                                        <button
                                            type="button"
                                            onClick={() => go('orders')}
                                            className="text-[11px] font-semibold text-sky-400 hover:underline"
                                        >
                                            View all
                                        </button>
                                    </div>
                                    {data && data.recentOrders.length > 0 ? (
                                        <div className="custom-scrollbar overflow-x-auto">
                                            <table className="w-full border-collapse text-left">
                                                <thead>
                                                    <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400">
                                                        <th className="pr-3 pb-3">
                                                            Order
                                                        </th>
                                                        <th className="px-3 pb-3">
                                                            Time
                                                        </th>
                                                        <th className="px-3 pb-3">
                                                            Payment
                                                        </th>
                                                        <th className="px-3 pb-3">
                                                            Status
                                                        </th>
                                                        <th className="pb-3 pl-3 text-right">
                                                            Total
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-800/70 text-xs">
                                                    {data.recentOrders.map(
                                                        (o) => (
                                                            <tr
                                                                key={o.id}
                                                                className="transition-colors hover:bg-navy-850/70"
                                                            >
                                                                <td className="py-3 pr-3 font-mono font-bold text-white">
                                                                    {o.id}
                                                                </td>
                                                                <td className="px-3 py-3 text-slate-300 tabular-nums">
                                                                    {o.time}
                                                                </td>
                                                                <td className="px-3 py-3 text-slate-300">
                                                                    {o.payment}
                                                                </td>
                                                                <td className="px-3 py-3">
                                                                    <span
                                                                        className={cn(
                                                                            'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                                                                            o.status ===
                                                                                'Pending'
                                                                                ? 'border-amber-300/40 bg-amber-300/20 text-amber-200'
                                                                                : 'border-slate-700 bg-slate-800/90 text-slate-200',
                                                                        )}
                                                                    >
                                                                        {
                                                                            o.status
                                                                        }
                                                                    </span>
                                                                </td>
                                                                <td className="py-3 pl-3 text-right font-mono font-bold text-white tabular-nums">
                                                                    {peso(
                                                                        o.totalCents,
                                                                    )}
                                                                </td>
                                                            </tr>
                                                        ),
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <Empty>
                                            No orders yet. Your latest sales
                                            will show up here.
                                        </Empty>
                                    )}
                                </Card>

                                <div className="space-y-5 lg:col-span-4">
                                    <Card className="p-5">
                                        <h3 className="mb-4 font-display text-sm font-bold text-white">
                                            Top products today
                                        </h3>
                                        <div className="space-y-3 text-xs">
                                            {data &&
                                            data.topProducts.length > 0 ? (
                                                data.topProducts.map((i) => (
                                                    <div
                                                        key={i.name}
                                                        className="flex items-center justify-between gap-2"
                                                    >
                                                        <span className="truncate font-medium text-slate-200">
                                                            {i.name}
                                                        </span>
                                                        <span className="shrink-0 font-bold text-white tabular-nums">
                                                            {i.sold} sold
                                                        </span>
                                                    </div>
                                                ))
                                            ) : (
                                                <p className="text-slate-400">
                                                    Nothing sold yet today.
                                                </p>
                                            )}
                                        </div>
                                    </Card>
                                    <Card className="p-5">
                                        <div className="mb-4 flex items-center justify-between">
                                            <h3 className="font-display text-sm font-bold text-white">
                                                Low stock
                                            </h3>
                                            <button
                                                type="button"
                                                onClick={() => go('inventory')}
                                                className="text-[11px] font-semibold text-sky-400 hover:underline"
                                            >
                                                View all
                                            </button>
                                        </div>
                                        <div className="space-y-2.5 text-xs">
                                            {lowItems.length === 0 && (
                                                <p className="text-slate-400">
                                                    {productCount === 0
                                                        ? 'No products added yet.'
                                                        : 'Everything is stocked.'}
                                                </p>
                                            )}
                                            {lowItems.map((i) => (
                                                <div
                                                    key={i.id}
                                                    className="flex items-center justify-between gap-2"
                                                >
                                                    <span className="truncate font-medium text-slate-200">
                                                        {i.name}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            restock(i)
                                                        }
                                                        disabled={
                                                            restocking !== null
                                                        }
                                                        title="Click to restock +10"
                                                        className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-navy-950 tabular-nums transition-colors hover:bg-amber-300"
                                                    >
                                                        {i.stock} left
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </Card>
                                </div>
                            </div>
                        </div>
                    )}

                    {store && view === 'orders' && (
                        <div className="space-y-5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="font-display text-xl font-extrabold text-white">
                                        Orders
                                    </h2>
                                    <p className="text-xs text-slate-400">
                                        Newest first, 25 to a page. Open one to
                                        see the items or to refund it.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => go('dashboard')}
                                    className="tactile-btn rounded-xl border border-slate-700 bg-navy-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-navy-750"
                                >
                                    ← Back to dashboard
                                </button>
                            </div>
                            <Card className="p-5">
                                <OrdersPanel orders={data?.orders ?? []} />
                                {(data?.ordersLastPage ?? 1) > 1 && (
                                    <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
                                        <button
                                            type="button"
                                            disabled={
                                                (data?.ordersPage ?? 1) <= 1
                                            }
                                            onClick={() =>
                                                reload({
                                                    q: query.trim(),
                                                    orders_page:
                                                        (data?.ordersPage ??
                                                            1) - 1,
                                                })
                                            }
                                            className="rounded-lg border border-slate-700 px-3 py-1.5 font-semibold text-slate-200 hover:bg-navy-750 disabled:opacity-40"
                                        >
                                            ← Newer
                                        </button>
                                        <span className="text-slate-400 tabular-nums">
                                            Page {data?.ordersPage} of{' '}
                                            {data?.ordersLastPage}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={
                                                (data?.ordersPage ?? 1) >=
                                                (data?.ordersLastPage ?? 1)
                                            }
                                            onClick={() =>
                                                reload({
                                                    q: query.trim(),
                                                    orders_page:
                                                        (data?.ordersPage ??
                                                            1) + 1,
                                                })
                                            }
                                            className="rounded-lg border border-slate-700 px-3 py-1.5 font-semibold text-slate-200 hover:bg-navy-750 disabled:opacity-40"
                                        >
                                            Older →
                                        </button>
                                    </div>
                                )}
                            </Card>
                        </div>
                    )}

                    {store && view === 'inventory' && (
                        <div className="space-y-5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="font-display text-xl font-extrabold text-white">
                                        Paninda & stock
                                    </h2>
                                    <p className="text-xs text-slate-400">
                                        Low stock means 5 or fewer left by
                                        default. Restock with one click so you
                                        never miss a customer.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => go('dashboard')}
                                    className="tactile-btn rounded-xl border border-slate-700 bg-navy-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-navy-750"
                                >
                                    ← Back to dashboard
                                </button>
                            </div>
                            <AddProduct />
                            {productCount === 0 && (
                                <StarterPackLoader chosen={starterPacks} />
                            )}
                            <Card className="p-5">
                                {productCount === 0 ? (
                                    <Empty>
                                        No products yet. Add your first paninda
                                        above or start from a starter pack.
                                    </Empty>
                                ) : (
                                    <>
                                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                                            <input
                                                type="search"
                                                value={query}
                                                onChange={(e) =>
                                                    search(e.target.value)
                                                }
                                                placeholder="Search products"
                                                aria-label="Search products"
                                                className="w-full max-w-xs rounded-xl border border-slate-700 bg-navy-900 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                                            />
                                            <span className="text-[11px] text-slate-400 tabular-nums">
                                                Showing {inventory.length} of{' '}
                                                {data?.inventoryMatches ?? 0}
                                                {query.trim() !== ''
                                                    ? ' matches'
                                                    : ' products'}
                                            </span>
                                        </div>
                                        {inventory.length === 0 ? (
                                            <Empty>
                                                No products match “{query}”.
                                            </Empty>
                                        ) : (
                                            <InventoryTable items={inventory} />
                                        )}
                                    </>
                                )}
                            </Card>
                        </div>
                    )}

                    {store && data && view === 'customers' && (
                        <CustomersPanel
                            customers={data.customers}
                            matches={data.customerMatches}
                            initialQuery={params.get('q') ?? ''}
                        />
                    )}

                    {store && view === 'utang' && (
                        <div className="space-y-5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="font-display text-xl font-extrabold text-white">
                                        Suki utang ledger
                                    </h2>
                                    <p className="text-xs text-slate-400">
                                        Track trusted neighborhood credit and
                                        settle balances cleanly.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => go('dashboard')}
                                    className="tactile-btn rounded-xl border border-slate-700 bg-navy-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-navy-750"
                                >
                                    ← Back to dashboard
                                </button>
                            </div>
                            {suki.length === 0 && (
                                <Empty>
                                    No open utang. Choose Utang when ringing up
                                    a sale to start a suki’s tab.
                                </Empty>
                            )}
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {suki.map((u) => (
                                    <Card
                                        key={u.id}
                                        className="flex flex-col justify-between gap-4 p-5"
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-2">
                                                <h4 className="font-display text-sm font-bold text-white">
                                                    <Link
                                                        className="hover:underline"
                                                        href={`/customers/${u.id}`}
                                                    >
                                                        {u.name}
                                                    </Link>
                                                </h4>
                                                {u.since && (
                                                    <span className="rounded-md bg-amber-300/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                                                        Since {u.since}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-1 text-xs text-slate-400">
                                                {u.orders}{' '}
                                                {u.orders === 1
                                                    ? 'open order'
                                                    : 'open orders'}
                                            </p>
                                        </div>
                                        <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                                            <div>
                                                <span className="block text-[10px] text-slate-400">
                                                    Balance
                                                </span>
                                                <span className="font-mono text-base font-bold text-amber-200 tabular-nums">
                                                    {peso(u.balanceCents)}
                                                </span>
                                            </div>
                                            <TakePayment customer={u} />
                                        </div>
                                    </Card>
                                ))}
                            </div>
                        </div>
                    )}
                </main>
            </StoreShell>

            <PosDrawer
                open={drawer}
                items={inventory}
                totalProducts={productCount}
                query={query}
                onSearch={search}
                utangEnabled={store?.utangEnabled ?? true}
                gcashNumber={store?.gcashNumber ?? null}
                onClose={() => setDrawer(false)}
                onAddProducts={() => {
                    setDrawer(false);
                    go('inventory');
                }}
            />
        </>
    );
}
