import {
    Banknote,
    BookOpen,
    CheckCircle,
    Search,
    ShoppingBag,
    ShoppingCart,
    Smartphone,
    Volume2,
    VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import { categories, demoProducts, peso } from '@/components/landing/catalogue';
import type { Category } from '@/components/landing/catalogue';
import type { PosSound } from '@/components/landing/use-pos-sound';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

type Method = 'Cash' | 'GCash' | 'Utang';

type Receipt = {
    number: string;
    lines: { name: string; qty: number; amount: number }[];
    method: Method;
    total: number;
    extraLabel: string;
    extraValue: string;
    change: number | null;
};

type Props = {
    play: (type?: PosSound) => void;
    soundEnabled: boolean;
    toggleSound: () => void;
    notify: (message: string) => void;
};

const randomDigits = (min: number, max: number) =>
    Math.floor(min + Math.random() * (max - min));

/** The full interactive register. Everything here is sample data in memory. */
export default function LivePos({
    play,
    soundEnabled,
    toggleSound,
    notify,
}: Props) {
    const [category, setCategory] = useState<'All' | Category>('All');
    const [query, setQuery] = useState('');
    const [stock, setStock] = useState<Record<number, number>>(() =>
        Object.fromEntries(demoProducts.map((p) => [p.id, p.stock])),
    );
    const [cart, setCart] = useState<Record<number, number>>({ 1: 2, 2: 1 });
    const [method, setMethod] = useState<Method>('Cash');
    const [tender, setTender] = useState<number | null>(null);
    const [suki, setSuki] = useState(false);
    const [showProfit, setShowProfit] = useState(true);
    const [sukiName, setSukiName] = useState('Aling Nena');
    const [salesToday, setSalesToday] = useState(1485);
    const [txCount, setTxCount] = useState(14);
    const [receipt, setReceipt] = useState<Receipt | null>(null);

    const filtered = demoProducts.filter(
        (p) =>
            (category === 'All' || p.category === category) &&
            p.name.toLowerCase().includes(query.toLowerCase().trim()),
    );

    const lines = Object.entries(cart).map(([id, qty]) => ({
        product: demoProducts.find((p) => p.id === Number(id))!,
        qty,
    }));
    const itemCount = lines.reduce((n, l) => n + l.qty, 0);
    const subtotal = lines.reduce((n, l) => n + l.product.price * l.qty, 0);
    const cost = lines.reduce((n, l) => n + l.product.cost * l.qty, 0);
    const discount = suki ? subtotal * 0.05 : 0;
    const total = subtotal - discount;
    const profit = Math.max(0, total - cost);

    const change = (id: number, delta: number) => {
        play('beep');
        setTender(null);
        setCart((c) => {
            const qty = (c[id] ?? 0) + delta;
            const next = { ...c };

            if (qty <= 0) {
                delete next[id];
            } else if (qty <= (stock[id] ?? 0)) {
                next[id] = qty;
            }

            return next;
        });
    };

    const complete = () => {
        if (lines.length === 0) {
            notify('Please add at least one product to the cart.');

            return;
        }

        play('chime');

        const tendered = tender ?? (Math.ceil(total / 50) * 50 || 50);
        const base = {
            number: `TF-${randomDigits(1000, 9999)}`,
            lines: lines.map((l) => ({
                name: l.product.name,
                qty: l.qty,
                amount: l.product.price * l.qty,
            })),
            method,
            total,
        };

        setReceipt(
            method === 'Cash'
                ? {
                      ...base,
                      extraLabel: 'Cash tendered',
                      extraValue: peso(tendered),
                      change: Math.max(0, tendered - total),
                  }
                : method === 'GCash'
                  ? {
                        ...base,
                        extraLabel: 'GCash ref #',
                        extraValue: `GC-${randomDigits(100000, 999999)}`,
                        change: null,
                    }
                  : {
                        ...base,
                        extraLabel: 'Recorded under',
                        extraValue: `${sukiName.trim() || 'Suki'} (utang)`,
                        change: null,
                    },
        );
        setStock((s) => {
            const next = { ...s };

            lines.forEach((l) => {
                next[l.product.id] = Math.max(0, next[l.product.id] - l.qty);
            });

            return next;
        });
        setSalesToday((n) => n + total);
        setTxCount((n) => n + 1);
        setCart({});
        setTender(null);
    };

    return (
        <>
            <div className="mx-auto mb-4 flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-xl border border-navy-700 bg-navy-900 px-4 py-2.5 text-xs">
                <div className="flex items-center gap-4 text-slate-400">
                    <span>
                        Today&apos;s demo sales:{' '}
                        <strong className="font-bold text-emerald-400">
                            {peso(salesToday)}
                        </strong>
                    </span>
                    <span className="hidden sm:inline">
                        Transactions:{' '}
                        <strong className="font-bold text-white">
                            {txCount}
                        </strong>
                    </span>
                </div>
                <div className="flex items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300 select-none">
                        <input
                            type="checkbox"
                            checked={showProfit}
                            onChange={(e) => setShowProfit(e.target.checked)}
                            className="peer sr-only"
                        />
                        <span className="relative h-4 w-8 rounded-full bg-navy-700 transition-colors peer-checked:bg-emerald-500 peer-focus-visible:outline-2 peer-focus-visible:outline-sky-400 after:absolute after:top-0.5 after:left-0.5 after:size-3 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-4" />
                        <span className="font-medium">
                            Show owner kita (profit)
                        </span>
                    </label>
                    <button
                        type="button"
                        onClick={toggleSound}
                        aria-pressed={soundEnabled}
                        className="flex items-center gap-1.5 rounded-lg border border-navy-600 bg-navy-800 px-2.5 py-1 text-slate-300 transition-colors hover:bg-navy-700"
                    >
                        {soundEnabled ? (
                            <Volume2 className="size-3.5 text-sky-400" />
                        ) : (
                            <VolumeX className="size-3.5 text-slate-500" />
                        )}
                        {soundEnabled ? 'Beep on' : 'Muted'}
                    </button>
                </div>
            </div>

            <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl border border-navy-700 bg-navy-900 shadow-2xl">
                <div className="grid lg:grid-cols-12">
                    {/* Catalogue */}
                    <div className="border-b border-navy-700/80 p-5 sm:p-6 lg:col-span-7 lg:border-r lg:border-b-0">
                        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div className="flex items-center gap-2">
                                <h3 className="font-display text-base font-bold text-white">
                                    Products
                                </h3>
                                <span className="rounded-full border border-navy-700 bg-navy-800 px-2 py-0.5 text-xs text-slate-400">
                                    {filtered.length} items
                                </span>
                            </div>
                            <div className="relative w-full sm:w-56">
                                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    aria-label="Search products"
                                    placeholder="Search pancit, coke, load..."
                                    className="w-full rounded-xl border border-navy-700 bg-navy-800 py-1.5 pr-3 pl-9 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="custom-scrollbar mb-4 flex items-center gap-2 overflow-x-auto pb-2">
                            {categories.map((c) => (
                                <button
                                    key={c.id}
                                    type="button"
                                    onClick={() => setCategory(c.id)}
                                    aria-pressed={category === c.id}
                                    className={cn(
                                        'rounded-xl px-3.5 py-1.5 text-xs whitespace-nowrap transition-colors',
                                        category === c.id
                                            ? 'bg-sky-400 font-bold text-navy-950'
                                            : 'bg-navy-800 font-semibold text-slate-300 hover:bg-navy-700',
                                    )}
                                >
                                    {c.label}
                                </button>
                            ))}
                        </div>

                        <div className="custom-scrollbar grid max-h-[430px] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3">
                            {filtered.length === 0 && (
                                <p className="col-span-full py-12 text-center text-sm text-slate-400">
                                    No products matched &quot;{query}&quot;.
                                </p>
                            )}
                            {filtered.map((p) => {
                                const left = stock[p.id];

                                return (
                                    <button
                                        key={p.id}
                                        type="button"
                                        disabled={left <= 0}
                                        onClick={() => change(p.id, 1)}
                                        className="tactile-btn group flex flex-col justify-between rounded-2xl border border-navy-700 bg-navy-800/90 p-3.5 text-left hover:border-sky-400/70 hover:bg-navy-800 disabled:opacity-40"
                                    >
                                        <span className="mb-2.5 flex items-start justify-between">
                                            <span
                                                className={`flex size-9 items-center justify-center rounded-xl transition-transform group-hover:scale-110 ${p.tone}`}
                                            >
                                                <p.icon className="size-4" />
                                            </span>
                                            <span className="rounded-md border border-navy-700 bg-navy-900 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                                                {left > 0
                                                    ? `${left} left`
                                                    : 'Sold out'}
                                            </span>
                                        </span>
                                        <span>
                                            <span className="line-clamp-2 block text-xs leading-snug font-bold text-white transition-colors group-hover:text-sky-300">
                                                {p.name}
                                            </span>
                                            <span className="mt-1 block font-display text-sm font-extrabold text-sky-400">
                                                {peso(p.price)}
                                            </span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Cart */}
                    <div className="flex flex-col justify-between bg-navy-800/40 p-5 sm:p-6 lg:col-span-5">
                        <div>
                            <div className="mb-3.5 flex items-center justify-between border-b border-navy-700 pb-3.5">
                                <div className="flex items-center gap-2">
                                    <span className="flex size-7 items-center justify-center rounded-lg bg-sky-400/15 text-sky-400">
                                        <ShoppingBag className="size-4" />
                                    </span>
                                    <span className="font-display text-base font-bold text-white">
                                        Cart
                                    </span>
                                    <span className="rounded-full bg-sky-400/20 px-2 py-0.5 text-xs font-bold text-sky-300">
                                        {itemCount}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setCart({});
                                        setTender(null);
                                    }}
                                    className="rounded-lg bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-400 transition-colors hover:bg-rose-500/20"
                                >
                                    Clear
                                </button>
                            </div>

                            <div
                                className="custom-scrollbar h-[215px] space-y-2.5 overflow-y-auto pr-1"
                                aria-live="polite"
                            >
                                {lines.length === 0 ? (
                                    <div className="flex h-full flex-col items-center justify-center py-8 text-center text-slate-500">
                                        <ShoppingCart className="mb-2 size-8 opacity-40" />
                                        <p className="text-xs font-medium">
                                            No items in cart yet
                                        </p>
                                        <p className="mt-0.5 text-[11px]">
                                            Tap any product to start
                                        </p>
                                    </div>
                                ) : (
                                    lines.map(({ product, qty }) => (
                                        <div
                                            key={product.id}
                                            className="flex items-center justify-between gap-2 rounded-xl border border-navy-700/80 bg-navy-900 p-2.5"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-xs font-bold text-white">
                                                    {product.name}
                                                </p>
                                                <p className="text-[11px] text-slate-400">
                                                    {peso(product.price)} each
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    aria-label={`Remove one ${product.name}`}
                                                    onClick={() =>
                                                        change(product.id, -1)
                                                    }
                                                    className="flex size-6 items-center justify-center rounded-lg bg-navy-800 text-xs font-bold text-slate-200 hover:bg-navy-700"
                                                >
                                                    -
                                                </button>
                                                <span className="w-6 text-center text-xs font-bold text-white">
                                                    {qty}
                                                </span>
                                                <button
                                                    type="button"
                                                    aria-label={`Add one ${product.name}`}
                                                    onClick={() =>
                                                        change(product.id, 1)
                                                    }
                                                    className="flex size-6 items-center justify-center rounded-lg bg-navy-800 text-xs font-bold text-sky-400 hover:bg-navy-700"
                                                >
                                                    +
                                                </button>
                                            </div>
                                            <div className="w-16 text-right font-display text-xs font-bold text-sky-300">
                                                {peso(product.price * qty)}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="mt-4 space-y-3 border-t border-navy-700 pt-4">
                            <div className="flex items-center justify-between text-xs">
                                <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300 hover:text-white">
                                    <input
                                        type="checkbox"
                                        checked={suki}
                                        onChange={(e) => {
                                            setSuki(e.target.checked);
                                            setTender(null);
                                        }}
                                        className="rounded border-navy-600 bg-navy-900 text-sky-400 focus:ring-0"
                                    />
                                    Suki / promo discount (-5%)
                                </label>
                                {showProfit && (
                                    <span className="rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                                        Est. kita: +{peso(profit)}
                                    </span>
                                )}
                            </div>

                            <div className="space-y-1 text-xs">
                                <div className="flex justify-between text-slate-400">
                                    <span>Subtotal</span>
                                    <span>{peso(subtotal)}</span>
                                </div>
                                {discount > 0 && (
                                    <div className="flex justify-between text-amber-300">
                                        <span>Suki discount (5%)</span>
                                        <span>-{peso(discount)}</span>
                                    </div>
                                )}
                                <div className="flex items-baseline justify-between pt-1">
                                    <span className="text-sm font-bold text-white">
                                        Total
                                    </span>
                                    <span className="font-display text-2xl font-extrabold text-sky-400">
                                        {peso(total)}
                                    </span>
                                </div>
                            </div>

                            <div>
                                <p className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                                    Payment method
                                </p>
                                <div
                                    className="grid grid-cols-3 gap-2"
                                    role="radiogroup"
                                    aria-label="Payment method"
                                >
                                    {(
                                        [
                                            ['Cash', Banknote, 'text-sky-900'],
                                            [
                                                'GCash',
                                                Smartphone,
                                                'text-blue-400',
                                            ],
                                            [
                                                'Utang',
                                                BookOpen,
                                                'text-amber-400',
                                            ],
                                        ] as const
                                    ).map(([m, Icon, tone]) => (
                                        <button
                                            key={m}
                                            type="button"
                                            role="radio"
                                            aria-checked={method === m}
                                            onClick={() => setMethod(m)}
                                            className={cn(
                                                'tactile-btn flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs',
                                                method === m
                                                    ? 'border-sky-300 bg-sky-400 font-bold text-navy-950'
                                                    : 'border-navy-700 bg-navy-900 font-semibold text-slate-300 hover:text-white',
                                            )}
                                        >
                                            <Icon
                                                className={cn(
                                                    'size-3.5',
                                                    method !== m && tone,
                                                )}
                                            />
                                            {m}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {method === 'Utang' && (
                                <div>
                                    <label
                                        htmlFor="suki-name"
                                        className="mb-1 block text-[11px] font-semibold text-amber-300"
                                    >
                                        Suki name (for the digital listahan):
                                    </label>
                                    <input
                                        id="suki-name"
                                        type="text"
                                        value={sukiName}
                                        onChange={(e) =>
                                            setSukiName(e.target.value)
                                        }
                                        placeholder="e.g. Kuya Jun / Ate Liza"
                                        className="w-full rounded-xl border border-amber-400/40 bg-navy-900 px-3 py-1.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                                    />
                                </div>
                            )}

                            {method === 'Cash' && (
                                <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="whitespace-nowrap text-slate-400">
                                        Cash tendered:{' '}
                                        <strong className="text-slate-200">
                                            {tender === null
                                                ? 'auto'
                                                : peso(tender)}
                                        </strong>
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        {(['exact', 50, 100, 500] as const).map(
                                            (v) => (
                                                <button
                                                    key={v}
                                                    type="button"
                                                    onClick={() =>
                                                        setTender(
                                                            v === 'exact'
                                                                ? total
                                                                : Math.max(
                                                                      v,
                                                                      total,
                                                                  ),
                                                        )
                                                    }
                                                    className="rounded-lg border border-navy-700 bg-navy-900 px-2 py-1 font-medium text-slate-200 hover:bg-navy-700"
                                                >
                                                    {v === 'exact'
                                                        ? 'Exact'
                                                        : `₱${v}`}
                                                </button>
                                            ),
                                        )}
                                    </div>
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={complete}
                                className="tactile-btn flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 py-3.5 font-display text-sm font-extrabold text-navy-950 shadow-lg shadow-emerald-500/20 hover:from-emerald-300 hover:to-teal-300"
                            >
                                <CheckCircle className="size-4" />
                                Complete sale
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <Dialog
                open={receipt !== null}
                onOpenChange={(open) => !open && setReceipt(null)}
            >
                <DialogContent className="max-w-sm gap-0 rounded-3xl border-0 bg-white p-6 text-slate-900 sm:max-w-sm">
                    {receipt && (
                        <>
                            <div className="border-b border-dashed border-slate-300 pb-4 text-center">
                                <span className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                                    <CheckCircle className="size-7" />
                                </span>
                                <DialogTitle className="font-display text-lg font-extrabold">
                                    Sale recorded!
                                </DialogTitle>
                                <DialogDescription className="text-xs text-slate-500">
                                    Demo e-slip • #{receipt.number} • nothing is
                                    saved
                                </DialogDescription>
                            </div>
                            <div className="max-h-40 space-y-1.5 overflow-y-auto border-b border-dashed border-slate-300 py-3 text-xs">
                                {receipt.lines.map((l) => (
                                    <div
                                        key={l.name}
                                        className="flex justify-between"
                                    >
                                        <span>
                                            {l.qty}x {l.name}
                                        </span>
                                        <span className="font-semibold">
                                            {peso(l.amount)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                            <div className="space-y-1 py-3 text-xs">
                                <div className="flex justify-between text-slate-500">
                                    <span>Payment method</span>
                                    <span className="font-bold text-slate-800">
                                        {receipt.method}
                                    </span>
                                </div>
                                <div className="flex justify-between text-slate-500">
                                    <span>{receipt.extraLabel}</span>
                                    <span className="font-semibold text-slate-800">
                                        {receipt.extraValue}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                                    <span className="text-sm font-bold">
                                        Total paid
                                    </span>
                                    <span className="font-display text-xl font-extrabold text-emerald-600">
                                        {peso(receipt.total)}
                                    </span>
                                </div>
                                {receipt.change !== null && (
                                    <div className="mt-2 flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-2.5">
                                        <span className="font-bold text-amber-900">
                                            Sukli (change due):
                                        </span>
                                        <span className="font-display text-base font-extrabold text-amber-700">
                                            {peso(receipt.change)}
                                        </span>
                                    </div>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setReceipt(null)}
                                className="tactile-btn mt-2 w-full rounded-xl bg-navy-900 py-3 text-xs font-bold text-white hover:bg-navy-800"
                            >
                                Done — next customer
                            </button>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
