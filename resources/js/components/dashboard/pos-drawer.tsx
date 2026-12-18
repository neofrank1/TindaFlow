import { router } from '@inertiajs/react';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { peso } from '@/components/dashboard/types';
import type {
    InventoryItem,
    PaymentChoice,
} from '@/components/dashboard/types';
import { cn } from '@/lib/utils';

type Props = {
    open: boolean;
    items: InventoryItem[];
    totalProducts: number;
    query: string;
    onSearch: (query: string) => void;
    utangEnabled: boolean;
    gcashNumber: string | null;
    onClose: () => void;
    onAddProducts: () => void;
};

const allMethods: { value: PaymentChoice; label: string }[] = [
    { value: 'cash', label: 'Cash' },
    { value: 'gcash', label: 'GCash' },
    { value: 'maya', label: 'Maya' },
    { value: 'utang', label: 'Utang' },
];

/** Slide-over "New sale" register. Saves the order to the store's books. */
export default function PosDrawer({
    open,
    items,
    totalProducts,
    query,
    onSearch,
    utangEnabled,
    gcashNumber,
    onClose: closeDrawer,
    onAddProducts,
}: Props) {
    const [basket, setBasket] = useState<
        Record<number, { item: InventoryItem; qty: number }>
    >({});
    const [payment, setPayment] = useState<PaymentChoice>('cash');
    const [customer, setCustomer] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);

    const onClose = () => {
        setErrors({});
        closeDrawer();
    };

    useEffect(() => {
        if (!open) {
            return;
        }

        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeDrawer();

        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [open, closeDrawer]);

    if (!open) {
        return null;
    }

    const methods = utangEnabled
        ? allMethods
        : allMethods.filter((m) => m.value !== 'utang');
    // Prefer the freshest copy of a product (price and stock) when it is in
    // the current list; fall back to what was tapped if a search hid it.
    const lines = Object.values(basket).map(({ item, qty }) => ({
        item: items.find((i) => i.id === item.id) ?? item,
        qty,
    }));
    const total = lines.reduce((n, l) => n + l.item.priceCents * l.qty, 0);

    const complete = () => {
        if (lines.length === 0) {
            toast.error('Add at least 1 product to complete a sale.');

            return;
        }

        router.post(
            '/orders',
            {
                items: lines.map((l) => ({
                    product_id: l.item.id,
                    quantity: l.qty,
                })),
                payment,
                customer_name: payment === 'utang' ? customer : null,
                expected_total_cents: total,
            },
            {
                preserveScroll: true,
                onStart: () => setBusy(true),
                onFinish: () => setBusy(false),
                onSuccess: () => {
                    toast.success(
                        `Sale recorded (${peso(total)} via ${payment}).`,
                    );
                    setBasket({});
                    setCustomer('');
                    setErrors({});
                    onClose();
                },
                onError: (e) => setErrors(e),
            },
        );
    };

    const problem = errors.items ?? errors.payment ?? null;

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
                    {totalProducts > 0 && (
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => onSearch(e.target.value)}
                            placeholder={`Search ${totalProducts} products`}
                            aria-label="Search products"
                            className="w-full rounded-xl border border-slate-700 bg-navy-900 px-3 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                        />
                    )}
                    {totalProducts > 0 && items.length === 0 && (
                        <p className="text-center text-xs text-slate-400">
                            No products match “{query}”.
                        </p>
                    )}
                    {totalProducts === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-700 p-6 text-center">
                            <p className="text-sm font-semibold text-white">
                                No paninda yet
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                                Add your first product before ringing up a sale.
                            </p>
                            <button
                                type="button"
                                onClick={onAddProducts}
                                className="tactile-btn mt-4 rounded-xl bg-sky-400 px-4 py-2 text-xs font-extrabold text-navy-950 hover:bg-sky-300"
                            >
                                Add products
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-2.5">
                            {items.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    disabled={
                                        item.stock -
                                            (basket[item.id]?.qty ?? 0) <=
                                        0
                                    }
                                    onClick={() =>
                                        setBasket((b) => ({
                                            ...b,
                                            [item.id]: {
                                                item,
                                                qty: (b[item.id]?.qty ?? 0) + 1,
                                            },
                                        }))
                                    }
                                    className="tactile-btn flex flex-col justify-between rounded-xl border border-slate-800 bg-navy-900 p-3 text-left hover:border-sky-400 hover:bg-navy-800 disabled:opacity-40"
                                >
                                    <span className="w-full truncate text-xs font-semibold text-white">
                                        {item.name}
                                    </span>
                                    <span className="mt-1.5 flex w-full items-center justify-between">
                                        <span className="font-mono text-xs font-bold text-sky-400 tabular-nums">
                                            {peso(item.priceCents)}
                                        </span>
                                        <span className="text-[10px] text-slate-400">
                                            {item.stock} left
                                        </span>
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}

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
                                            {peso(l.item.priceCents * l.qty)}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                <div className="space-y-3 border-t border-slate-800 pt-4">
                    <div
                        className={cn(
                            'grid gap-2',
                            methods.length === 4
                                ? 'grid-cols-4'
                                : 'grid-cols-3',
                        )}
                        role="radiogroup"
                        aria-label="Payment method"
                    >
                        {methods.map((m) => (
                            <button
                                key={m.value}
                                type="button"
                                role="radio"
                                aria-checked={payment === m.value}
                                onClick={() => setPayment(m.value)}
                                className={cn(
                                    'rounded-xl py-2 text-xs',
                                    payment === m.value
                                        ? 'bg-sky-400 font-bold text-navy-950'
                                        : 'border border-slate-700 bg-navy-800 font-semibold text-slate-300',
                                )}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>
                    {(payment === 'gcash' || payment === 'maya') &&
                        gcashNumber && (
                            <p className="text-[11px] text-slate-400">
                                Customer pays to{' '}
                                <span className="font-mono font-semibold text-sky-300">
                                    {gcashNumber}
                                </span>
                            </p>
                        )}
                    {payment === 'utang' && (
                        <div>
                            <input
                                type="text"
                                value={customer}
                                onChange={(e) => setCustomer(e.target.value)}
                                placeholder="Suki name (e.g. Ate Rose)"
                                aria-label="Suki name"
                                maxLength={255}
                                className="w-full rounded-xl border border-slate-700 bg-navy-900 px-3 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                            />
                            {errors.customer_name && (
                                <p className="mt-1 text-[11px] text-rose-400">
                                    {errors.customer_name}
                                </p>
                            )}
                        </div>
                    )}
                    {problem && (
                        <p role="alert" className="text-[11px] text-rose-400">
                            {problem}
                        </p>
                    )}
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
                        disabled={busy}
                        className="tactile-btn w-full rounded-xl bg-sky-400 py-3.5 font-display text-sm font-extrabold text-navy-950 shadow-lg shadow-sky-400/20 hover:bg-sky-300 disabled:opacity-60"
                    >
                        {busy ? 'Saving…' : 'Complete sale'}
                    </button>
                </div>
            </div>
        </div>
    );
}
