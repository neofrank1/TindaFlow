import { Link, usePage } from '@inertiajs/react';
import { LayoutGrid, ShieldCheck, Settings } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { useCurrentUrl } from '@/hooks/use-current-url';
import StoreShell, { navBase, navOff, navOn } from '@/layouts/store-shell';
import { cn, toUrl } from '@/lib/utils';
import { dashboard } from '@/routes';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { BreadcrumbItem, NavItem } from '@/types';

// The appearance page is not linked: the signed-in app is always navy.
const tabs: NavItem[] = [
    { title: 'Profile', href: edit(), icon: null },
    { title: 'Security', href: editSecurity(), icon: null },
];

export default function SettingsLayout({
    children,
}: PropsWithChildren<{ breadcrumbs?: BreadcrumbItem[] }>) {
    const { auth } = usePage().props;
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <StoreShell
            title="Settings"
            nav={
                <>
                    <Link href={dashboard()} className={cn(navBase, navOff)}>
                        <LayoutGrid className="size-4 text-sky-400" /> Dashboard
                    </Link>
                    <Link
                        href={edit()}
                        aria-current="page"
                        className={cn(navBase, navOn)}
                    >
                        <Settings className="size-4 text-amber-300" /> Settings
                    </Link>
                    {auth.user?.is_superadmin && (
                        <Link
                            href="/superadmin"
                            className={cn(navBase, navOff)}
                        >
                            <ShieldCheck className="size-4 text-rose-400" />{' '}
                            Superadmin
                        </Link>
                    )}
                </>
            }
        >
            <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-6 sm:px-7">
                <div>
                    <h2 className="font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                        Settings
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                        Manage your profile and account settings
                    </p>
                </div>

                <nav className="flex gap-1.5" aria-label="Settings">
                    {tabs.map((item) => (
                        <Link
                            key={toUrl(item.href)}
                            href={item.href}
                            className={cn(
                                'rounded-xl px-4 py-2 text-xs transition-colors',
                                isCurrentOrParentUrl(item.href)
                                    ? 'border border-sky-400/40 bg-sky-400/15 font-bold text-sky-400'
                                    : 'border border-slate-800 bg-navy-850 font-semibold text-slate-300 hover:text-white',
                            )}
                        >
                            {item.title}
                        </Link>
                    ))}
                </nav>

                <section className="space-y-12 rounded-2xl border border-slate-700/20 bg-navy-800 p-5 sm:p-8 md:max-w-2xl">
                    {children}
                </section>
            </main>
        </StoreShell>
    );
}
