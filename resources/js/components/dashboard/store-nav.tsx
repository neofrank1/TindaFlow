import { Link, usePage } from '@inertiajs/react';
import {
    BookMarked,
    Boxes,
    LayoutGrid,
    ReceiptText,
    ShieldCheck,
    Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { peso } from '@/components/dashboard/types';
import { navBase, navOff, navOn } from '@/layouts/store-shell';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';

export type View = 'dashboard' | 'orders' | 'inventory' | 'utang' | 'customers';

type Props = {
    /** The dashboard passes these to switch views in place. Other pages leave them out and get links. */
    active?: View;
    onView?: (view: View) => void;
    onPos?: () => void;
};

/** The sidebar menu shared by every store page. */
export default function StoreNav({ active, onView, onPos }: Props) {
    const { auth, navCounts } = usePage().props;

    const item = (
        key: View | 'pos',
        label: string,
        icon: ReactNode,
        extra?: ReactNode,
    ) => {
        const className = cn(
            navBase,
            'justify-between',
            key === active ? navOn : navOff,
        );
        const content = (
            <>
                <span className="flex items-center gap-3">
                    {icon} {label}
                </span>
                {extra}
            </>
        );
        const onClick = key === 'pos' ? onPos : onView && (() => onView(key));

        if (onClick) {
            return (
                <button
                    type="button"
                    onClick={onClick}
                    aria-current={key === active ? 'page' : undefined}
                    className={className}
                >
                    {content}
                </button>
            );
        }

        // The dashboard opens the matching view from these query strings.
        const query = {
            dashboard: '',
            pos: '?pos=1',
            orders: '?view=orders',
            inventory: '?view=inventory',
            utang: '?view=utang',
            customers: '?view=customers',
        }[key];

        return (
            <Link href={`${dashboard().url}${query}`} className={className}>
                {content}
            </Link>
        );
    };

    return (
        <>
            {item(
                'dashboard',
                'Dashboard',
                <LayoutGrid className="size-4 text-sky-400" />,
            )}
            {item(
                'pos',
                'Quick POS counter',
                <ReceiptText className="size-4 text-emerald-400" />,
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400">
                    +
                </span>,
            )}
            {item(
                'orders',
                'Orders',
                <ReceiptText className="size-4 text-sky-400" />,
            )}
            {item(
                'inventory',
                'Paninda & stock',
                <Boxes className="size-4 text-amber-300" />,
                <span className="rounded-full bg-amber-300 px-1.5 py-0.5 text-[10px] font-extrabold text-navy-950 tabular-nums">
                    {navCounts.lowStock}
                </span>,
            )}
            {item(
                'utang',
                'Suki utang',
                <BookMarked className="size-4 text-sky-400" />,
                <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                    {peso(navCounts.utangCents)}
                </span>,
            )}
            {item(
                'customers',
                'Suki',
                <Users className="size-4 text-emerald-400" />,
            )}
            {auth.user?.is_superadmin && (
                <Link href="/superadmin" className={cn(navBase, navOff)}>
                    <ShieldCheck className="size-4 text-rose-400" /> Superadmin
                </Link>
            )}
        </>
    );
}
