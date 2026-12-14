import { Link, router, usePage } from '@inertiajs/react';
import { LogOut, Menu, Settings, Store, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Spinner } from '@/components/ui/spinner';
import { useInitials } from '@/hooks/use-initials';
import { usePageLoader } from '@/hooks/use-page-loader';
import { cn } from '@/lib/utils';
import { home, logout } from '@/routes';
import { edit } from '@/routes/profile';

export const navBase =
    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs transition-all';
export const navOn =
    'border border-slate-700/80 bg-navy-800 font-semibold text-white';
export const navOff =
    'font-medium text-slate-400 hover:bg-navy-850 hover:text-white';

type Props = {
    title: string;
    nav: ReactNode;
    badge?: string;
    children: ReactNode;
};

/**
 * The dark navy app frame (sidebar + top bar) shared by the dashboard and the
 * settings pages. It also switches the shadcn theme tokens to the navy palette
 * while mounted, so forms and dialogs inside match.
 */
export default function StoreShell({ title, nav, badge, children }: Props) {
    const { auth } = usePage().props;
    const getInitials = useInitials();
    const [open, setOpen] = useState(false);
    const loading = usePageLoader();

    useEffect(() => {
        const el = document.documentElement;
        const hadDark = el.classList.contains('dark');

        el.classList.add('dark', 'navy-dark');

        return () => {
            el.classList.remove('navy-dark');

            if (!hadDark) {
                el.classList.remove('dark');
            }
        };
    }, []);

    return (
        <div className="flex min-h-screen bg-navy-900 font-landing text-slate-50 antialiased selection:bg-sky-400/30">
            {open && (
                <div
                    className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
                    onClick={() => setOpen(false)}
                />
            )}

            <aside
                className={cn(
                    'fixed top-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col justify-between border-r border-slate-800/80 bg-navy-950 transition-transform duration-200 lg:sticky',
                    open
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
                                Tinda<span className="text-sky-400">Flow</span>
                            </span>
                        </Link>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            aria-label="Close menu"
                            className="p-1.5 text-slate-400 hover:text-white lg:hidden"
                        >
                            <X className="size-4" />
                        </button>
                    </div>

                    <div className="p-3.5" onClick={() => setOpen(false)}>
                        <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                            Platform
                        </p>
                        <nav className="space-y-1" aria-label="Main">
                            {nav}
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
                            onClick={() => setOpen(true)}
                            aria-label="Open menu"
                            className="rounded-lg border border-slate-700 bg-navy-800 p-2 text-slate-300 lg:hidden"
                        >
                            <Menu className="size-4" />
                        </button>
                        <span className="text-xs font-medium text-slate-300">
                            {title}
                        </span>
                    </div>
                    {badge && (
                        <span className="hidden items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-300/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200 sm:inline-flex">
                            {badge}
                        </span>
                    )}
                </header>
                {loading && (
                    <div className="flex flex-1 flex-col items-center justify-center py-24">
                        <Spinner className="size-9 text-sky-400" />
                        <p className="mt-3 text-xs font-medium text-slate-400">
                            {loading}
                        </p>
                    </div>
                )}
                {/* Hidden rather than unmounted, so page state is kept. */}
                <div className={loading ? 'hidden' : 'contents'}>
                    {children}
                </div>
            </div>
        </div>
    );
}
