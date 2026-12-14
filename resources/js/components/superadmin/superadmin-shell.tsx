import { Link } from '@inertiajs/react';
import { Server, Store } from 'lucide-react';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { home } from '@/routes';

type Props = {
    headerAction?: ReactNode;
    children: ReactNode;
};

/**
 * Full-page dark navy frame shared by the Superadmin sign-in and platform console.
 * Syncs `navy-dark` on <html> while mounted so Sonner toasts and dialogs match.
 */
export default function SuperadminShell({ headerAction, children }: Props) {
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
        <div className="flex min-h-screen flex-col overflow-x-clip bg-navy-900 font-landing text-slate-50 antialiased selection:bg-sky-400/30 selection:text-sky-100">
            <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-navy-900/90 backdrop-blur-xl">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-3">
                        <Link
                            href={home()}
                            className="group flex items-center gap-2.5"
                        >
                            <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 shadow-lg shadow-sky-400/20">
                                <Store className="size-3.5 text-navy-950" />
                            </span>
                            <span className="font-display text-lg font-extrabold tracking-tight text-white">
                                Tinda<span className="text-sky-400">Flow</span>
                            </span>
                        </Link>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-sky-400 uppercase">
                            <span className="size-1.5 animate-pulse rounded-full bg-sky-400 motion-reduce:animate-none" />
                            Superadmin
                        </span>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="hidden items-center gap-1.5 font-mono text-[11px] text-slate-400 md:inline-flex">
                            <Server className="size-3 text-emerald-400" />
                            EDGE: MNL-CEB-01
                        </span>
                        {headerAction}
                    </div>
                </div>
            </header>

            {children}
        </div>
    );
}
