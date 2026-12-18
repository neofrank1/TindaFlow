import { router } from '@inertiajs/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { peso } from '@/components/dashboard/types';
import type { OrderRow } from '@/components/dashboard/types';
import { cn } from '@/lib/utils';

export default function OrdersPanel({ orders }: { orders: OrderRow[] }) {
    const [open, setOpen] = useState<number | null>(null);
    const [confirm, setConfirm] = useState<number | null>(null);

    const refund = (o: OrderRow) =>
        router.post(
            `/orders/${o.id}/refund`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setConfirm(null);
                    toast.success(
                        `${o.number} ${o.status === 'Pending' ? 'voided' : 'refunded'}. Items are back in stock.`,
                    );
                },
                onError: (e) => toast.error(e.order ?? 'Could not refund.'),
            },
        );

    if (orders.length === 0) {
        return (
            <p className="rounded-xl border border-dashed border-slate-700/80 px-4 py-6 text-center text-xs text-slate-400">
                No orders yet. Sales you ring up will be listed here.
            </p>
        );
    }

    return (
        <ul className="divide-y divide-slate-800/70">
            {orders.map((o) => {
                const expanded = open === o.id;
                const partial =
                    o.status === 'Pending' && o.balanceCents < o.totalCents;

                return (
                    <li key={o.id} className="py-3">
                        <button
                            type="button"
                            onClick={() => setOpen(expanded ? null : o.id)}
                            aria-expanded={expanded}
                            className="flex w-full flex-wrap items-center justify-between gap-2 text-left text-xs"
                        >
                            <span className="flex items-center gap-3">
                                <span className="font-mono font-bold text-white">
                                    {o.number}
                                </span>
                                <span className="text-slate-400">{o.time}</span>
                                <span className="text-slate-300">
                                    {o.payment}
                                    {o.customer ? ` · ${o.customer}` : ''}
                                </span>
                            </span>
                            <span className="flex items-center gap-3">
                                <span
                                    className={cn(
                                        'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                                        o.status === 'Pending' &&
                                            'border-amber-300/40 bg-amber-300/20 text-amber-200',
                                        o.status === 'Paid' &&
                                            'border-slate-700 bg-slate-800/90 text-slate-200',
                                        o.status === 'Refunded' &&
                                            'border-rose-400/40 bg-rose-400/15 text-rose-300',
                                    )}
                                >
                                    {o.status}
                                </span>
                                <span
                                    className={cn(
                                        'font-mono font-bold text-white tabular-nums',
                                        o.status === 'Refunded' &&
                                            'text-slate-500 line-through',
                                    )}
                                >
                                    {peso(o.totalCents)}
                                </span>
                            </span>
                        </button>
                        {expanded && (
                            <div className="mt-3 rounded-xl border border-slate-800 bg-navy-900 p-3.5 text-xs">
                                <ul className="space-y-1.5">
                                    {o.items.map((i, n) => (
                                        <li
                                            key={n}
                                            className="flex justify-between gap-3 text-slate-200"
                                        >
                                            <span>
                                                {i.quantity}× {i.name}
                                            </span>
                                            <span className="font-mono tabular-nums">
                                                {peso(
                                                    i.unitPriceCents *
                                                        i.quantity,
                                                )}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                                {partial && (
                                    <p className="mt-3 border-t border-slate-800 pt-3 text-amber-200">
                                        {peso(o.balanceCents)} remaining.
                                        Partially paid orders cannot be voided
                                        or refunded.
                                    </p>
                                )}
                                {!partial && o.status !== 'Refunded' && (
                                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-800 pt-3">
                                        {confirm === o.id ? (
                                            <>
                                                <span className="text-slate-300">
                                                    Put items back in stock?
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => refund(o)}
                                                    className="rounded-lg bg-rose-500 px-2.5 py-1 font-bold text-white hover:bg-rose-400"
                                                >
                                                    Yes
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setConfirm(null)
                                                    }
                                                    className="text-slate-400 hover:text-white"
                                                >
                                                    No
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => setConfirm(o.id)}
                                                className="rounded-lg border border-rose-400/40 px-3 py-1 font-bold text-rose-300 hover:bg-rose-400/10"
                                            >
                                                {o.status === 'Pending'
                                                    ? 'Void order'
                                                    : 'Refund order'}
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}
