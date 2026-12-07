import {
    Banknote,
    BookOpen,
    QrCode,
    ShoppingCart,
    Sparkles,
    Smartphone,
    AlertTriangle,
} from 'lucide-react';
import { useState } from 'react';
import { demoProducts, peso } from '@/components/landing/catalogue';
import type { PosSound } from '@/components/landing/use-pos-sound';

type Line = { id: number; qty: number };

const quickIds = [1, 2, 3];

const events = [
    { title: '+₱125.00 GCash received', sub: 'From Ate Liza • Ref #8841' },
    { title: '✅ Utang settled: ₱350.00', sub: 'Mang Kanor paid via cash' },
    { title: '+₱53.00 Smart load sold', sub: 'Auto-logged profit: +₱5.00' },
    { title: '+₱240.00 Maya QR paid', sub: 'From Kuya Carlo • Instant verify' },
];

type Props = {
    play: (type?: PosSound) => void;
    notify: (message: string) => void;
};

/** The small interactive register in the hero. Sample data only. */
export default function HeroPos({ play, notify }: Props) {
    const [cart, setCart] = useState<Line[]>([
        { id: 1, qty: 2 },
        { id: 2, qty: 1 },
    ]);
    const [eventIndex, setEventIndex] = useState(0);

    const lines = cart.map((l) => ({
        ...l,
        product: demoProducts.find((p) => p.id === l.id)!,
    }));
    const total = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);

    const add = (id: number) => {
        play('beep');
        setCart((c) =>
            c.some((l) => l.id === id)
                ? c.map((l) => (l.id === id ? { ...l, qty: l.qty + 1 } : l))
                : [...c, { id, qty: 1 }],
        );
    };

    const checkout = (method: string) => {
        if (cart.length === 0) {
            notify('Add an item first to test checkout!');

            return;
        }

        play('chime');
        notify(`Recorded ${peso(total)} via ${method}!`);
        setCart([]);
    };

    const simulate = () => {
        setEventIndex((i) => (i + 1) % events.length);
        add(1);
    };

    const event = events[eventIndex];

    return (
        <div className="relative">
            <div className="absolute inset-4 -z-10 rounded-3xl bg-gradient-to-tr from-sky-500/20 via-blue-600/10 to-amber-400/15 blur-2xl" />

            <button
                type="button"
                onClick={simulate}
                className="absolute -top-5 -left-4 z-20 hidden animate-float cursor-pointer items-center gap-3 rounded-2xl border border-sky-400/40 bg-navy-800/95 px-3.5 py-2.5 text-left shadow-2xl backdrop-blur-md transition-colors hover:border-sky-400 motion-reduce:animate-none sm:flex"
            >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400">
                    <Smartphone className="size-4" />
                </span>
                <span>
                    <span className="block text-xs font-bold text-white">
                        {event.title}
                    </span>
                    <span className="block text-[11px] text-slate-400">
                        {event.sub}
                    </span>
                </span>
            </button>

            <div className="absolute -right-3 -bottom-5 z-20 hidden animate-float-delayed items-center gap-3 rounded-2xl border border-amber-400/40 bg-navy-800/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-md motion-reduce:animate-none sm:flex">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                    <AlertTriangle className="size-4" />
                </span>
                <span>
                    <span className="block text-xs font-bold text-amber-200">
                        Low stock alert (4 left)
                    </span>
                    <span className="block text-[11px] text-slate-400">
                        Lucky Me! Pancit Canton
                    </span>
                </span>
            </div>

            <div className="rounded-2xl border border-navy-600/80 bg-navy-800/90 p-4 shadow-2xl backdrop-blur-xl sm:p-5">
                <div className="mb-3.5 flex items-center justify-between border-b border-navy-700 pb-3.5">
                    <div className="flex items-center gap-2">
                        <span className="size-2.5 rounded-full bg-rose-400" />
                        <span className="size-2.5 rounded-full bg-amber-400" />
                        <span className="size-2.5 rounded-full bg-emerald-400" />
                        <span className="ml-2 text-xs font-semibold text-slate-300">
                            Sample store • Live register
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={simulate}
                        className="flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-300 transition-colors hover:bg-sky-500/25"
                    >
                        <Sparkles className="size-3" />
                        Simulate sale
                    </button>
                </div>

                <p className="mb-2 text-xs text-slate-400">
                    Tap an item to ring it up:
                </p>
                <div className="mb-4 grid grid-cols-3 gap-2.5">
                    {quickIds.map((id) => {
                        const p = demoProducts.find((x) => x.id === id)!;

                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => add(id)}
                                className="tactile-btn group rounded-xl border border-navy-700 bg-navy-900 p-2.5 text-center hover:border-sky-400/60 hover:bg-navy-850"
                            >
                                <span
                                    className={`mx-auto mb-1.5 flex size-7 items-center justify-center rounded-lg transition-transform group-hover:scale-110 ${p.tone}`}
                                >
                                    <p.icon className="size-4" />
                                </span>
                                <span className="block truncate text-xs font-semibold text-white">
                                    {p.name.split(' ').slice(0, 2).join(' ')}
                                </span>
                                <span className="mt-0.5 block text-[11px] font-bold text-sky-400">
                                    {peso(p.price)}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div className="rounded-xl border border-navy-700 bg-navy-900/95 p-3.5">
                    <div className="mb-2.5 flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                            <ShoppingCart className="size-3.5 text-sky-400" />
                            Current basket
                        </span>
                        <button
                            type="button"
                            onClick={() => setCart([])}
                            className="text-[11px] font-medium text-rose-400 hover:text-rose-300"
                        >
                            Clear
                        </button>
                    </div>

                    <div
                        className="custom-scrollbar max-h-24 min-h-[68px] space-y-1.5 overflow-y-auto text-xs"
                        aria-live="polite"
                    >
                        {lines.length === 0 ? (
                            <p className="flex h-16 items-center justify-center text-slate-500 italic">
                                Tap an item above to test
                            </p>
                        ) : (
                            lines.map((l) => (
                                <div
                                    key={l.id}
                                    className="flex animate-slide-in items-center justify-between rounded-lg bg-navy-800/80 px-2 py-1 motion-reduce:animate-none"
                                >
                                    <span className="font-medium text-slate-200">
                                        {l.qty}x {l.product.name}
                                    </span>
                                    <span className="font-bold text-sky-300">
                                        {peso(l.product.price * l.qty)}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-navy-800 pt-2.5">
                        <span className="text-xs text-slate-400">Total</span>
                        <span className="font-display text-lg font-extrabold text-sky-400">
                            {peso(total)}
                        </span>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2">
                        <button
                            type="button"
                            onClick={() => checkout('Cash')}
                            className="tactile-btn flex items-center justify-center gap-1 rounded-lg bg-sky-400 py-2 text-xs font-bold text-navy-950"
                        >
                            <Banknote className="size-3.5" /> Cash
                        </button>
                        <button
                            type="button"
                            onClick={() => checkout('GCash')}
                            className="tactile-btn flex items-center justify-center gap-1 rounded-lg border border-blue-500/40 bg-navy-800 py-2 text-xs font-semibold text-blue-300 hover:bg-blue-600/30"
                        >
                            <QrCode className="size-3.5" /> GCash
                        </button>
                        <button
                            type="button"
                            onClick={() => checkout('Utang')}
                            className="tactile-btn flex items-center justify-center gap-1 rounded-lg border border-amber-500/40 bg-navy-800 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
                        >
                            <BookOpen className="size-3.5" /> Utang
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
