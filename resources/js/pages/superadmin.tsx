import { Head, Link, router, usePage } from '@inertiajs/react';
import { AlertTriangle, ArrowLeft, LogOut, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { peso } from '@/components/dashboard/types';
import SuperadminShell from '@/components/superadmin/superadmin-shell';
import { cn } from '@/lib/utils';
import { dashboard, logout } from '@/routes';
import { maintenance } from '@/routes/superadmin';
import { approvePro } from '@/routes/superadmin/stores';

type TenantStore = {
    id: number;
    name: string;
    code: string;
    location: string;
    ownerName: string;
    ownerEmail: string;
    plan: 'starter' | 'pro';
    planLabel: 'Starter' | 'Pro';
    billingCycle: 'monthly' | 'annual';
    onTrial: boolean;
    gmv30dCents: number;
    ordersCount: number;
    status: string;
};

type Metrics = {
    activeStores: number;
    storesAddedToday: number;
    proStores: number;
    gmv30dCents: number;
    pendingUpgradesCount: number;
};

type Props = {
    metrics: Metrics;
    stores: TenantStore[];
    pendingUpgrades: TenantStore[];
    maintenanceMode: boolean;
};

export default function Superadmin({
    metrics,
    stores,
    pendingUpgrades,
    maintenanceMode,
}: Props) {
    const { auth } = usePage().props;
    const [query, setQuery] = useState('');
    const [togglingMaintenance, setTogglingMaintenance] = useState(false);
    const [approvingId, setApprovingId] = useState<number | null>(null);

    const filteredStores = useMemo(() => {
        const normalized = query.trim().toLowerCase();
        if (!normalized) {
            return stores;
        }

        return stores.filter((store) =>
            [store.name, store.location, store.code, store.ownerName]
                .join(' ')
                .toLowerCase()
                .includes(normalized),
        );
    }, [query, stores]);

    const handleToggleMaintenance = () => {
        setTogglingMaintenance(true);
        router.post(
            maintenance.url(),
            { enabled: !maintenanceMode },
            {
                preserveScroll: true,
                onFinish: () => setTogglingMaintenance(false),
            },
        );
    };

    const handleApprovePro = (storeId: number) => {
        setApprovingId(storeId);
        router.post(
            approvePro.url(storeId),
            {},
            {
                preserveScroll: true,
                onFinish: () => setApprovingId(null),
            },
        );
    };

    return (
        <>
            <Head title="Superadmin Console — TindaFlow Platform Administration" />
            <SuperadminShell
                headerAction={
                    <Link
                        href={dashboard()}
                        className="tactile-btn inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-navy-800 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-slate-200 hover:border-sky-400/40 hover:bg-navy-750"
                    >
                        <ArrowLeft className="size-3 text-slate-400" />
                        <span>Store dashboard</span>
                    </Link>
                }
            >
                <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-7 sm:px-6 lg:px-8">
                    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-700/80 bg-navy-800 p-5 sm:flex-row sm:items-center sm:p-6">
                        <div>
                            <div className="mb-1 flex flex-wrap items-center gap-2">
                                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-400">
                                    AUTHENTICATED • SUPER_ADMIN
                                </span>
                                <span className="font-mono text-xs text-slate-400">
                                    {auth.user.email}
                                </span>
                            </div>
                            <h1 className="font-display text-xl font-extrabold text-white sm:text-2xl">
                                TindaFlow Platform Administration Console
                            </h1>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2 select-none">
                                <input
                                    type="checkbox"
                                    checked={maintenanceMode}
                                    disabled={togglingMaintenance}
                                    onChange={handleToggleMaintenance}
                                    data-test="maintenance-mode-toggle"
                                    className="size-4 cursor-pointer accent-amber-400 disabled:cursor-not-allowed"
                                />
                                <span className="text-xs font-semibold text-slate-200">
                                    Maintenance Mode
                                </span>
                            </label>

                            <Link
                                href={logout()}
                                method="post"
                                as="button"
                                onClick={() => router.flushAll()}
                                data-test="superadmin-logout-button"
                                className="tactile-btn inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-navy-900 px-4 py-2 text-xs font-bold text-slate-200 hover:border-rose-500/40 hover:bg-rose-500/20 hover:text-rose-300"
                            >
                                <LogOut className="size-3.5" />
                                <span>Sign Out</span>
                            </Link>
                        </div>
                    </div>

                    {maintenanceMode && (
                        <div
                            role="status"
                            className="flex items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/15 px-5 py-3.5 text-xs text-amber-200"
                        >
                            <div className="flex items-center gap-2.5">
                                <AlertTriangle className="size-4 shrink-0 text-amber-400" />
                                <span>
                                    <strong>Maintenance Mode Active:</strong>{' '}
                                    New store sign-ups are paused while existing
                                    POS terminals continue operating offline.
                                </span>
                            </div>
                            <span className="shrink-0 font-mono text-[11px] font-bold">
                                EDGE LOCKED
                            </span>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                        <div className="rounded-2xl border border-slate-800 bg-navy-800/90 p-4">
                            <span className="block text-[11px] font-medium text-slate-400">
                                Active Stores
                            </span>
                            <span className="mt-1.5 block font-display text-xl font-extrabold text-white tabular-nums sm:text-2xl">
                                {metrics.activeStores.toLocaleString()}
                            </span>
                            <span className="mt-1 block text-[11px] font-semibold text-emerald-400">
                                +{metrics.storesAddedToday} today
                            </span>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-navy-800/90 p-4">
                            <span className="block text-[11px] font-medium text-slate-400">
                                Platform GMV
                            </span>
                            <span className="mt-1.5 block font-display text-xl font-extrabold text-sky-400 tabular-nums sm:text-2xl">
                                {peso(metrics.gmv30dCents)}
                            </span>
                            <span className="mt-1 block text-[11px] font-medium text-slate-400">
                                Rolling 30d
                            </span>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-navy-800/90 p-4">
                            <span className="block text-[11px] font-medium text-slate-400">
                                Pro Subscribers
                            </span>
                            <span className="mt-1.5 block font-display text-xl font-extrabold text-emerald-400 tabular-nums sm:text-2xl">
                                {metrics.proStores.toLocaleString()}
                            </span>
                            <span className="mt-1 block font-mono text-[11px] text-slate-400">
                                Active Pro tier
                            </span>
                        </div>

                        <div className="rounded-2xl border border-amber-400/30 bg-navy-800/90 p-4">
                            <span className="block text-[11px] font-medium text-amber-200/80">
                                Upgrade Queue
                            </span>
                            <span className="mt-1.5 block font-display text-xl font-extrabold text-amber-400 tabular-nums sm:text-2xl">
                                {metrics.pendingUpgradesCount}
                            </span>
                            <span className="mt-1 block text-[11px] font-medium text-amber-200/70">
                                Starter stores
                            </span>
                        </div>
                    </div>

                    <div className="grid gap-6 lg:grid-cols-12">
                        <div className="space-y-4 rounded-2xl border border-slate-800 bg-navy-800 p-5 sm:p-6 lg:col-span-5">
                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <h2 className="font-display text-base font-bold text-white">
                                        Pending Pro Upgrades
                                    </h2>
                                    <p className="text-xs text-slate-400">
                                        Verify store upgrades &amp; activate Pro
                                        tier
                                    </p>
                                </div>
                                <span className="rounded-full bg-amber-400 px-2.5 py-0.5 font-display text-xs font-extrabold text-navy-950 tabular-nums">
                                    {pendingUpgrades.length}
                                </span>
                            </div>

                            <div className="space-y-3">
                                {pendingUpgrades.length === 0 ? (
                                    <div className="rounded-xl border border-slate-800 bg-navy-900 p-5 text-center text-xs font-semibold text-emerald-400">
                                        All Pro upgrade requests verified!
                                    </div>
                                ) : (
                                    pendingUpgrades.map((store) => (
                                        <div
                                            key={store.id}
                                            className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-navy-900 p-3.5"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-bold text-white">
                                                    {store.name}
                                                </p>
                                                <p className="truncate text-[11px] text-slate-400">
                                                    {store.location} •{' '}
                                                    {store.billingCycle ===
                                                    'annual'
                                                        ? 'Pro Annual (₱7,668)'
                                                        : 'Pro Monthly (₱799)'}
                                                </p>
                                                <p className="mt-0.5 font-mono text-[10px] text-sky-400">
                                                    {store.code}
                                                    {store.onTrial
                                                        ? ' • Free Trial'
                                                        : ''}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                disabled={
                                                    approvingId === store.id
                                                }
                                                onClick={() =>
                                                    handleApprovePro(store.id)
                                                }
                                                data-test={`approve-pro-${store.id}`}
                                                className="tactile-btn shrink-0 rounded-xl bg-emerald-500 px-3 py-1.5 font-display text-xs font-bold text-navy-950 hover:bg-emerald-400 disabled:opacity-60"
                                            >
                                                {approvingId === store.id
                                                    ? 'Approving...'
                                                    : 'Approve'}
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="space-y-4 rounded-2xl border border-slate-800 bg-navy-800 p-5 sm:p-6 lg:col-span-7">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="font-display text-base font-bold text-white">
                                        Tenant Stores Directory
                                    </h2>
                                    <p className="text-xs text-slate-400">
                                        Live status across registered Philippine
                                        stores
                                    </p>
                                </div>
                                <div className="relative">
                                    <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        value={query}
                                        onChange={(e) =>
                                            setQuery(e.target.value)
                                        }
                                        placeholder="Filter store or city..."
                                        className="rounded-xl border border-slate-700 bg-navy-900 py-2 pr-3.5 pl-8.5 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div className="custom-scrollbar overflow-x-auto">
                                <table className="w-full border-collapse text-left">
                                    <thead>
                                        <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400">
                                            <th className="pr-3 pb-3">
                                                Store &amp; Code
                                            </th>
                                            <th className="px-3 pb-3">
                                                Location
                                            </th>
                                            <th className="px-3 pb-3">Tier</th>
                                            <th className="px-3 pb-3">
                                                30d GMV
                                            </th>
                                            <th className="pb-3 pl-3 text-right">
                                                Status
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/70 text-xs">
                                        {filteredStores.map((store) => (
                                            <tr
                                                key={store.id}
                                                className="hover:bg-navy-850/70"
                                            >
                                                <td className="py-3 pr-3">
                                                    <p className="font-semibold text-white">
                                                        {store.name}
                                                    </p>
                                                    <p className="font-mono text-[10px] text-slate-400">
                                                        {store.code}
                                                    </p>
                                                </td>
                                                <td className="px-3 py-3 text-slate-300">
                                                    {store.location}
                                                </td>
                                                <td className="px-3 py-3">
                                                    <span
                                                        className={cn(
                                                            'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                                                            store.plan === 'pro'
                                                                ? 'border-sky-400/30 bg-sky-400/15 text-sky-400'
                                                                : 'border-slate-700 bg-slate-800 text-slate-300',
                                                        )}
                                                    >
                                                        {store.planLabel}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-3 font-mono font-bold text-white tabular-nums">
                                                    {peso(store.gmv30dCents)}
                                                </td>
                                                <td className="py-3 pl-3 text-right">
                                                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
                                                        <span className="size-1.5 rounded-full bg-emerald-400" />
                                                        {store.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {filteredStores.length === 0 && (
                                    <p className="py-8 text-center text-xs text-slate-400">
                                        {stores.length === 0
                                            ? 'No tenant stores registered yet.'
                                            : 'No stores match your filter.'}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </main>
            </SuperadminShell>
        </>
    );
}
