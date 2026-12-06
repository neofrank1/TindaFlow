import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    BookMarked,
    Boxes,
    ReceiptText,
    Copy,
    LayoutGrid,
    LogOut,
    Menu,
    Plus,
    Settings,
    ShieldCheck,
    Store,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import PosDrawer from '@/components/dashboard/pos-drawer';
import {
    hourlySales,
    initialInventory,
    initialMetrics,
    initialOrders,
    initialSuki,
    peso,
} from '@/components/dashboard/sample-data';
import type { Order, Payment } from '@/components/dashboard/sample-data';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { home, logout } from '@/routes';
import { edit } from '@/routes/profile';

type StoreInfo = {
    name: string;
    code: string;
    location: string | null;
    businessType: string;
    plan: string;
    trialEndsAt: string | null;
};

type View = 'dashboard' | 'inventory' | 'utang';

const titles: Record<View, string> = {
    dashboard: 'Dashboard',
    inventory: 'Paninda & Stock',
    utang: 'Suki Utang',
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

export default function Dashboard({ store }: { store: StoreInfo | null }) {
    const { auth } = usePage().props;
    const getInitials = useInitials();

    const [view, setView] = useState<View>('dashboard');
    const [sidebar, setSidebar] = useState(false);
    const [drawer, setDrawer] = useState(false);
    const [metrics, setMetrics] = useState(initialMetrics);
    const [orders, setOrders] = useState<Order[]>(initialOrders);
    const [inventory, setInventory] = useState(initialInventory);
    const [suki, setSuki] = useState(initialSuki);
    const [hour, setHour] = useState<{ hour: string; amount: number } | null>(
        null,
    );
    const [toast, setToast] = useState<string | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const nextOrder = useRef(10483);

    useEffect(
        () => () => {
            if (timer.current) {
                clearTimeout(timer.current);
            }
        },
        [],
    );

    const notify = (message: string) => {
        setToast(message);

        if (timer.current) {
            clearTimeout(timer.current);
        }

        timer.current = setTimeout(() => setToast(null), 3000);
    };

    const go = (v: View) => {
        setView(v);
        setSidebar(false);
    };

    const lowItems = inventory.filter((i) => i.stock <= i.lowThreshold);
    const totalUtang = suki.reduce((n, u) => n + u.balance, 0);
    const average =
        metrics.ordersCount > 0 ? metrics.todaysSales / metrics.ordersCount : 0;
    const payTotal =
        metrics.payments.Cash +
        metrics.payments['E-wallet'] +
        metrics.payments.Utang;
    const cashPct = Math.round((metrics.payments.Cash / payTotal) * 100);
    const walletPct = Math.round(
        (metrics.payments['E-wallet'] / payTotal) * 100,
    );
    const utangPct = Math.max(0, 100 - cashPct - walletPct);
    const peak = hourlySales.reduce((a, b) => (b.amount > a.amount ? b : a));
    const maxHour = peak.amount;
    const top = [...inventory]
        .sort((a, b) => b.soldToday - a.soldToday)
        .slice(0, 4);

    const restock = (id: string) => {
        const item = inventory.find((i) => i.id === id);

        if (!item) {
            return;
        }

        setInventory((list) =>
            list.map((i) => (i.id === id ? { ...i, stock: i.stock + 10 } : i)),
        );
        notify(`Restocked +10 ${item.name} (${item.stock + 10} in stock)`);
    };

    const settle = (id: string) => {
        const u = suki.find((s) => s.id === id);

        if (!u) {
            return;
        }

        setMetrics((m) => ({ ...m, todaysSales: m.todaysSales + u.balance }));
        setSuki((list) => list.filter((s) => s.id !== id));
        notify(`Settled ${peso(u.balance)} utang from ${u.name}!`);
    };

    const toggleStatus = (id: string) =>
        setOrders((list) =>
            list.map((o) =>
                o.id === id
                    ? { ...o, status: o.status === 'Paid' ? 'Pending' : 'Paid' }
                    : o,
            ),
        );

    const complete = (
        lines: { id: string; qty: number }[],
        payment: Payment,
    ) => {
        const total = lines.reduce(
            (n, l) =>
                n + (inventory.find((i) => i.id === l.id)?.price ?? 0) * l.qty,
            0,
        );
        const id = `#${nextOrder.current++}`;

        setInventory((list) =>
            list.map((i) => {
                const line = lines.find((l) => l.id === i.id);

                return line
                    ? {
                          ...i,
                          stock: Math.max(0, i.stock - line.qty),
                          soldToday: i.soldToday + line.qty,
                      }
                    : i;
            }),
        );
        setMetrics((m) => ({
            todaysSales: m.todaysSales + total,
            ordersCount: m.ordersCount + 1,
            payments: { ...m.payments, [payment]: m.payments[payment] + 1 },
        }));
        setOrders((list) => [
            {
                id,
                time: new Date().toLocaleTimeString('en-PH', {
                    hour: 'numeric',
                    minute: '2-digit',
                }),
                payment,
                status: payment === 'Utang' ? 'Pending' : 'Paid',
                total,
            },
            ...list,
        ]);
        setDrawer(false);
        notify(`Sale ${id} recorded (${peso(total)} via ${payment})!`);
    };

    const copyCode = async () => {
        if (!store) {
            return;
        }

        try {
            await navigator.clipboard.writeText(store.code);
            notify(`Copied store code: ${store.code}`);
        } catch {
            notify('Could not copy. Select the code and copy it manually.');
        }
    };

    const navBase =
        'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs transition-all';
    const navOn =
        'border border-slate-700/80 bg-navy-800 font-semibold text-white';
    const navOff =
        'font-medium text-slate-400 hover:bg-navy-850 hover:text-white';

    const storeName = store?.name ?? 'your store';

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex min-h-screen bg-navy-900 font-landing text-slate-50 antialiased selection:bg-sky-400/30">
                {sidebar && (
                    <div
                        className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
                        onClick={() => setSidebar(false)}
                    />
                )}

                <aside
                    className={cn(
                        'fixed top-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col justify-between border-r border-slate-800/80 bg-navy-950 transition-transform duration-200 lg:sticky',
                        sidebar
                            ? 'translate-x-0'
                            : '-translate-x-full lg:translate-x-0',
                    )}
                >
                    <div>
                        <div className="flex h-16 items-center justify-between border-b border-slate-800/70 px-5">
                            <Link
                                href={home()}
                                className="flex items-center gap-2.5"
                            >
                                <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 shadow-lg shadow-sky-400/20">
                                    <Store className="size-4 text-navy-950" />
                                </span>
                                <span className="font-display text-base font-extrabold tracking-tight text-white">
                                    Tinda
                                    <span className="text-sky-400">Flow</span>
                                </span>
                            </Link>
                            <button
                                type="button"
                                onClick={() => setSidebar(false)}
                                aria-label="Close menu"
                                className="p-1.5 text-slate-400 hover:text-white lg:hidden"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="p-3.5">
                            <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                                Platform
                            </p>
                            <nav className="space-y-1" aria-label="Dashboard">
                                <button
                                    type="button"
                                    onClick={() => go('dashboard')}
                                    aria-current={
                                        view === 'dashboard'
                                            ? 'page'
                                            : undefined
                                    }
                                    className={cn(
                                        navBase,
                                        view === 'dashboard' ? navOn : navOff,
                                    )}
                                >
                                    <LayoutGrid className="size-4 text-sky-400" />{' '}
                                    Dashboard
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDrawer(true)}
                                    className={cn(
                                        navBase,
                                        'justify-between',
                                        navOff,
                                    )}
                                >
                                    <span className="flex items-center gap-3">
                                        <ReceiptText className="size-4 text-emerald-400" />{' '}
                                        Quick POS counter
                                    </span>
                                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400">
                                        +
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => go('inventory')}
                                    aria-current={
                                        view === 'inventory'
                                            ? 'page'
                                            : undefined
                                    }
                                    className={cn(
                                        navBase,
                                        'justify-between',
                                        view === 'inventory' ? navOn : navOff,
                                    )}
                                >
                                    <span className="flex items-center gap-3">
                                        <Boxes className="size-4 text-amber-300" />{' '}
                                        Paninda & stock
                                    </span>
                                    <span className="rounded-full bg-amber-300 px-1.5 py-0.5 text-[10px] font-extrabold text-navy-950 tabular-nums">
                                        {lowItems.length}
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => go('utang')}
                                    aria-current={
                                        view === 'utang' ? 'page' : undefined
                                    }
                                    className={cn(
                                        navBase,
                                        'justify-between',
                                        view === 'utang' ? navOn : navOff,
                                    )}
                                >
                                    <span className="flex items-center gap-3">
                                        <BookMarked className="size-4 text-sky-400" />{' '}
                                        Suki utang
                                    </span>
                                    <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                                        ₱{totalUtang.toLocaleString('en-PH')}
                                    </span>
                                </button>
                                {auth.user?.is_superadmin && (
                                    <Link
                                        href="/superadmin"
                                        className={cn(navBase, navOff)}
                                    >
                                        <ShieldCheck className="size-4 text-rose-400" />{' '}
                                        Superadmin
                                    </Link>
                                )}
                            </nav>
                        </div>
                    </div>

                    <div className="border-t border-slate-800/80 p-3.5">
                        <div className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-navy-900/80 p-2.5">
                            <div className="flex min-w-0 items-center gap-2.5">
                                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-800 font-display text-xs font-bold text-slate-200">
                                    {getInitials(auth.user.name)}
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate text-xs font-semibold text-white">
                                        {auth.user.name}
                                    </p>
                                    <p className="truncate text-[10px] text-slate-400">
                                        Store owner
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center">
                                <Link
                                    href={edit()}
                                    title="Settings"
                                    aria-label="Settings"
                                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-navy-800 hover:text-white"
                                >
                                    <Settings className="size-3.5" />
                                </Link>
                                <Link
                                    href={logout()}
                                    as="button"
                                    onClick={() => router.flushAll()}
                                    title="Sign out"
                                    aria-label="Sign out"
                                    data-test="logout-button"
                                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-navy-800 hover:text-rose-400"
                                >
                                    <LogOut className="size-3.5" />
                                </Link>
                            </div>
                        </div>
                    </div>
                </aside>

                <div className="flex min-w-0 flex-1 flex-col">
                    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-800/70 bg-navy-900/90 px-4 backdrop-blur-md sm:px-7">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setSidebar(true)}
                                aria-label="Open menu"
                                className="rounded-lg border border-slate-700 bg-navy-800 p-2 text-slate-300 lg:hidden"
                            >
                                <Menu className="size-4" />
                            </button>
                            <span className="text-xs font-medium text-slate-300">
                                {titles[view]}
                            </span>
                        </div>
                        <span className="hidden items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-300/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200 sm:inline-flex">
                            Sample figures for the design
                        </span>
                    </header>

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
                                            ` • ${store.location}`}{' '}
                                        •{' '}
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

                        {view === 'dashboard' && (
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

                                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                    <Card className="p-5">
                                        <p className="text-xs font-medium text-slate-400">
                                            Today&apos;s sales
                                        </p>
                                        <p className="mt-2 font-display text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                                            {peso(metrics.todaysSales)}
                                        </p>
                                        <p className="mt-2 text-xs font-semibold text-emerald-400">
                                            +12.4% vs yesterday
                                        </p>
                                    </Card>
                                    <Card className="p-5">
                                        <p className="text-xs font-medium text-slate-400">
                                            Orders
                                        </p>
                                        <p className="mt-2 font-display text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                                            {metrics.ordersCount}
                                        </p>
                                        <p className="mt-2 text-xs font-semibold text-slate-300">
                                            +8 vs yesterday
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
                                            Same as yesterday
                                        </p>
                                    </Card>
                                    <button
                                        type="button"
                                        onClick={() => go('inventory')}
                                        className="rounded-2xl border border-amber-300 bg-amber-100 p-5 text-left text-navy-950 shadow-lg transition-all hover:brightness-95"
                                    >
                                        <p className="text-xs font-semibold text-amber-950/80">
                                            Low stock items
                                        </p>
                                        <p className="mt-2 font-display text-2xl font-extrabold tabular-nums sm:text-3xl">
                                            {lowItems.length}
                                        </p>
                                        <span className="mt-2 inline-block text-xs font-bold text-amber-950 underline underline-offset-2">
                                            Review inventory →
                                        </span>
                                    </button>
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
                                                                {hour.hour.toUpperCase()}
                                                            </strong>{' '}
                                                            · Sales:{' '}
                                                            <strong className="text-sky-400 tabular-nums">
                                                                ₱
                                                                {hour.amount.toLocaleString(
                                                                    'en-PH',
                                                                )}
                                                            </strong>
                                                        </>
                                                    ) : (
                                                        'Hover or tap a bar to inspect hourly sales'
                                                    )}
                                                </p>
                                            </div>
                                            <span className="text-xs font-semibold text-slate-300 tabular-nums">
                                                Peak: {peak.hour.toUpperCase()}{' '}
                                                · ₱
                                                {peak.amount.toLocaleString(
                                                    'en-PH',
                                                )}
                                            </span>
                                        </div>
                                        <div
                                            className="grid h-44 grid-cols-13 items-end gap-1.5 pt-4 sm:h-48 sm:gap-2.5"
                                            style={{
                                                gridTemplateColumns:
                                                    'repeat(13, minmax(0, 1fr))',
                                            }}
                                        >
                                            {hourlySales.map((h) => (
                                                <button
                                                    key={h.hour}
                                                    type="button"
                                                    onMouseEnter={() =>
                                                        setHour(h)
                                                    }
                                                    onFocus={() => setHour(h)}
                                                    onClick={() => setHour(h)}
                                                    aria-label={`${h.hour}: ₱${h.amount}`}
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
                                                            height: `${Math.max(12, Math.round((h.amount / maxHour) * 100))}%`,
                                                        }}
                                                    />
                                                    <span className="text-[10px] font-medium text-slate-400 group-hover:text-white">
                                                        {h.hour}
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    </Card>

                                    <Card className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-4">
                                        <div>
                                            <h3 className="mb-5 font-display text-sm font-bold text-white sm:text-base">
                                                Payment methods
                                            </h3>
                                            <div className="space-y-4">
                                                {[
                                                    [
                                                        'Cash',
                                                        cashPct,
                                                        'bg-sky-400',
                                                    ],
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
                                                ].map(([label, pct, color]) => (
                                                    <div key={label as string}>
                                                        <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                                                            <span className="text-slate-200">
                                                                {
                                                                    label as string
                                                                }
                                                            </span>
                                                            <span className="text-white tabular-nums">
                                                                {pct as number}%
                                                            </span>
                                                        </div>
                                                        <div className="h-2 w-full overflow-hidden rounded-full bg-navy-950">
                                                            <div
                                                                className={cn(
                                                                    'h-full rounded-full transition-all duration-500',
                                                                    color as string,
                                                                )}
                                                                style={{
                                                                    width: `${pct}%`,
                                                                }}
                                                            />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                        <p className="mt-6 border-t border-slate-800/80 pt-3 text-[11px] text-slate-400">
                                            Share of today&apos;s orders by
                                            payment type.
                                        </p>
                                    </Card>
                                </div>

                                <div className="grid gap-5 lg:grid-cols-12">
                                    <Card className="p-5 sm:p-6 lg:col-span-8">
                                        <div className="mb-4 flex items-center justify-between">
                                            <h3 className="font-display text-sm font-bold text-white sm:text-base">
                                                Recent orders
                                            </h3>
                                            <span className="text-[11px] text-slate-400">
                                                Tap status to toggle paid
                                            </span>
                                        </div>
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
                                                    {orders.map((o) => (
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
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        toggleStatus(
                                                                            o.id,
                                                                        )
                                                                    }
                                                                    className={cn(
                                                                        'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold hover:brightness-110',
                                                                        o.status ===
                                                                            'Paid'
                                                                            ? 'border-slate-700 bg-slate-800/90 text-slate-200'
                                                                            : 'border-amber-300/40 bg-amber-300/20 text-amber-200',
                                                                    )}
                                                                >
                                                                    {o.status}
                                                                </button>
                                                            </td>
                                                            <td className="py-3 pl-3 text-right font-mono font-bold text-white tabular-nums">
                                                                {peso(o.total)}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </Card>

                                    <div className="space-y-5 lg:col-span-4">
                                        <Card className="p-5">
                                            <h3 className="mb-4 font-display text-sm font-bold text-white">
                                                Top products today
                                            </h3>
                                            <div className="space-y-3 text-xs">
                                                {top.map((i) => (
                                                    <div
                                                        key={i.id}
                                                        className="flex items-center justify-between gap-2"
                                                    >
                                                        <span className="truncate font-medium text-slate-200">
                                                            {i.name}
                                                        </span>
                                                        <span className="shrink-0 font-bold text-white tabular-nums">
                                                            {i.soldToday} sold
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </Card>
                                        <Card className="p-5">
                                            <div className="mb-4 flex items-center justify-between">
                                                <h3 className="font-display text-sm font-bold text-white">
                                                    Low stock
                                                </h3>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        go('inventory')
                                                    }
                                                    className="text-[11px] font-semibold text-sky-400 hover:underline"
                                                >
                                                    View all
                                                </button>
                                            </div>
                                            <div className="space-y-2.5 text-xs">
                                                {lowItems.length === 0 && (
                                                    <p className="text-slate-400">
                                                        Everything is stocked.
                                                    </p>
                                                )}
                                                {lowItems
                                                    .slice(0, 3)
                                                    .map((i) => (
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
                                                                    restock(
                                                                        i.id,
                                                                    )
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

                        {view === 'inventory' && (
                            <div className="animate-pop space-y-5 motion-reduce:animate-none">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h2 className="font-display text-xl font-extrabold text-white">
                                            Paninda & stock
                                        </h2>
                                        <p className="text-xs text-slate-400">
                                            Restock low items with one click so
                                            you never miss a customer.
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
                                    <div className="custom-scrollbar overflow-x-auto">
                                        <table className="w-full border-collapse text-left">
                                            <thead>
                                                <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400">
                                                    <th className="pr-3 pb-3">
                                                        Product name
                                                    </th>
                                                    <th className="px-3 pb-3">
                                                        Price
                                                    </th>
                                                    <th className="px-3 pb-3">
                                                        Current stock
                                                    </th>
                                                    <th className="pb-3 pl-3 text-right">
                                                        Quick action
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-800/70 text-xs">
                                                {inventory.map((i) => (
                                                    <tr
                                                        key={i.id}
                                                        className="hover:bg-navy-850/70"
                                                    >
                                                        <td className="py-3 pr-3 font-semibold text-white">
                                                            {i.name}
                                                        </td>
                                                        <td className="px-3 py-3 font-mono text-slate-300 tabular-nums">
                                                            {peso(i.price)}
                                                        </td>
                                                        <td className="px-3 py-3">
                                                            <span
                                                                className={cn(
                                                                    'rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums',
                                                                    i.stock <=
                                                                        i.lowThreshold
                                                                        ? 'bg-amber-100 text-navy-950'
                                                                        : 'bg-slate-800 text-slate-200',
                                                                )}
                                                            >
                                                                {i.stock} left
                                                            </span>
                                                        </td>
                                                        <td className="py-3 pl-3 text-right">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    restock(
                                                                        i.id,
                                                                    )
                                                                }
                                                                className="tactile-btn rounded-lg border border-sky-400/40 bg-sky-400/15 px-3 py-1 text-[11px] font-bold text-sky-400 hover:bg-sky-400/25"
                                                            >
                                                                +10 restock
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </Card>
                            </div>
                        )}

                        {view === 'utang' && (
                            <div className="animate-pop space-y-5 motion-reduce:animate-none">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h2 className="font-display text-xl font-extrabold text-white">
                                            Suki utang ledger
                                        </h2>
                                        <p className="text-xs text-slate-400">
                                            Track trusted neighborhood credit
                                            and settle balances cleanly.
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
                                    <p className="text-sm text-slate-400">
                                        No open utang. Everyone is paid up!
                                    </p>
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
                                                        {u.name}
                                                    </h4>
                                                    <span className="rounded-md bg-amber-300/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                                                        {u.due}
                                                    </span>
                                                </div>
                                                <p className="mt-1 text-xs text-slate-400">
                                                    {u.note}
                                                </p>
                                            </div>
                                            <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                                                <div>
                                                    <span className="block text-[10px] text-slate-400">
                                                        Balance
                                                    </span>
                                                    <span className="font-mono text-base font-bold text-amber-200 tabular-nums">
                                                        {peso(u.balance)}
                                                    </span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => settle(u.id)}
                                                    className="tactile-btn rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-400 hover:bg-emerald-500/25"
                                                >
                                                    Mark paid
                                                </button>
                                            </div>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                        )}
                    </main>
                </div>

                <PosDrawer
                    open={drawer}
                    items={inventory}
                    onClose={() => setDrawer(false)}
                    onComplete={complete}
                    onEmpty={() =>
                        notify('Add at least 1 product to complete a sale.')
                    }
                />

                <div
                    role="status"
                    aria-live="polite"
                    className={cn(
                        'pointer-events-none fixed right-5 bottom-5 z-[60] transition-all duration-300',
                        toast
                            ? 'translate-y-0 opacity-100'
                            : 'translate-y-24 opacity-0',
                    )}
                >
                    {toast && (
                        <div className="rounded-2xl border border-sky-400/40 bg-navy-800 px-4 py-3 text-xs font-semibold text-white shadow-2xl">
                            {toast}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
