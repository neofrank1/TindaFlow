import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { peso } from '@/components/dashboard/sample-data';
import type {
    InventoryItem,
    Payment,
} from '@/components/dashboard/sample-data';
import { cn } from '@/lib/utils';

type Props = {
    open: boolean;
    items: InventoryItem[];
    onClose: () => void;
    onComplete: (
        lines: { id: string; qty: number }[],
        payment: Payment,
    ) => void;
    onEmpty: () => void;
};

const methods: Payment[] = ['Cash', 'E-wallet', 'Utang'];

/** Slide-over "New sale" register. Works on the sample inventory only. */
export default function PosDrawer({
    open,
    items,
    onClose,
    onComplete,
    onEmpty,
}: Props) {
    const [basket, setBasket] = useState<Record<string, number>>({});
    const [payment, setPayment] = useState<Payment>('Cash');

    useEffect(() => {
        if (!open) {
            return;
        }

        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();

        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    if (!open) {
        return null;
    }

    const lines = Object.entries(basket).map(([id, qty]) => ({
        item: items.find((i) => i.id === id)!,
        qty,
    }));
    const total = lines.reduce((n, l) => n + l.item.price * l.qty, 0);

    const complete = () => {
        if (lines.length === 0) {
            onEmpty();

            return;
        }

        onComplete(
            lines.map((l) => ({ id: l.item.id, qty: l.qty })),
            payment,
        );
        setBasket({});
    };

    return (
        <div
            className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="New counter sale"
                onClick={(e) => e.stopPropagation()}
                className="flex h-full w-full max-w-lg animate-slide-in flex-col justify-between border-l border-slate-700/80 bg-navy-850 p-5 shadow-2xl motion-reduce:animate-none sm:p-6"
            >
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <div>
                        <h3 className="font-display text-lg font-extrabold text-white">
                            New counter sale
                        </h3>
                        <p className="text-xs text-slate-400">
                            Tap paninda items below to ring up fast
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="flex size-8 items-center justify-center rounded-xl border border-slate-700 bg-navy-800 text-slate-400 hover:bg-navy-750 hover:text-white"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto py-4">
                    <div className="grid grid-cols-2 gap-2.5">
                        {items.slice(0, 8).map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                disabled={
                                    item.stock - (basket[item.id] ?? 0) <= 0
                                }
                                onClick={() =>
                                    setBasket((b) => ({
                                        ...b,
                                        [item.id]: (b[item.id] ?? 0) + 1,
                                    }))
                                }
                                className="tactile-btn flex flex-col justify-between rounded-xl border border-slate-800 bg-navy-900 p-3 text-left hover:border-sky-400 hover:bg-navy-800 disabled:opacity-40"
                            >
                                <span className="w-full truncate text-xs font-semibold text-white">
                                    {item.name}
                                </span>
                                <span className="mt-1.5 flex w-full items-center justify-between">
                                    <span className="font-mono text-xs font-bold text-sky-400 tabular-nums">
                                        {peso(item.price)}
                                    </span>
                                    <span className="text-[10px] text-slate-400">
                                        {item.stock} left
                                    </span>
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-navy-900 p-3.5">
                        <div className="mb-2 flex items-center justify-between">
                            <span className="text-xs font-bold text-white">
                                Current basket
                            </span>
                            <button
                                type="button"
                                onClick={() => setBasket({})}
                                className="text-[11px] font-semibold text-rose-400 hover:underline"
                            >
                                Clear
                            </button>
                        </div>
                        <div
                            className="custom-scrollbar max-h-[140px] min-h-[72px] space-y-1.5 overflow-y-auto text-xs"
                            aria-live="polite"
                        >
                            {lines.length === 0 ? (
                                <p className="py-5 text-center text-slate-500">
                                    Tap products above to add to sale
                                </p>
                            ) : (
                                lines.map((l) => (
                                    <div
                                        key={l.item.id}
                                        className="flex items-center justify-between rounded-lg bg-navy-850 px-2.5 py-1.5"
                                    >
                                        <span className="truncate pr-2 font-medium text-slate-200">
                                            {l.qty}× {l.item.name}
                                        </span>
                                        <span className="font-mono font-bold text-white tabular-nums">
                                            {peso(l.item.price * l.qty)}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                <div className="space-y-3 border-t border-slate-800 pt-4">
                    <div
                        className="grid grid-cols-3 gap-2"
                        role="radiogroup"
                        aria-label="Payment method"
                    >
                        {methods.map((m) => (
                            <button
                                key={m}
                                type="button"
                                role="radio"
                                aria-checked={payment === m}
                                onClick={() => setPayment(m)}
                                className={cn(
                                    'rounded-xl py-2 text-xs',
                                    payment === m
                                        ? 'bg-sky-400 font-bold text-navy-950'
                                        : 'border border-slate-700 bg-navy-800 font-semibold text-slate-300',
                                )}
                            >
                                {m}
                            </button>
                        ))}
                    </div>
                    <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-semibold text-slate-400">
                            Total amount
                        </span>
                        <span className="font-display text-2xl font-extrabold text-white tabular-nums">
                            {peso(total)}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={complete}
                        className="tactile-btn w-full rounded-xl bg-sky-400 py-3.5 font-display text-sm font-extrabold text-navy-950 shadow-lg shadow-sky-400/20 hover:bg-sky-300"
                    >
                        Complete sale & update dashboard
                    </button>
                </div>
            </div>
        </div>
    );
}
