import { Link } from '@inertiajs/react';
import { useState } from 'react';
import AnimatedNumber from '@/components/landing/animated-number';

/** Assumed share of sales recovered from unrecorded utang and stockouts. */
const RECOVERY_RATE = 0.09;

export default function KitaCalculator({ startHref }: { startHref: string }) {
    const [customers, setCustomers] = useState(85);
    const [basket, setBasket] = useState(65);

    const gross = customers * basket * 30;
    const extra = Math.round(gross * RECOVERY_RATE);
    const hours = Math.round(12 + customers * 0.12);

    return (
        <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
                <div>
                    <span className="mb-2 inline-block rounded-full border border-amber-400/30 bg-amber-400/15 px-3 py-1 text-xs font-bold tracking-wider text-amber-300 uppercase">
                        Profit estimator
                    </span>
                    <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                        See how much extra{' '}
                        <span className="text-amber-300">kita</span> you could
                        keep
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-400">
                        Adjust your store&apos;s daily numbers to see a rough
                        monthly figure for recovered <em>utang</em> and fewer
                        stockouts.
                    </p>
                </div>

                <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                        <label
                            htmlFor="slider-customers"
                            className="font-medium text-slate-300"
                        >
                            Daily customers
                        </label>
                        <span className="font-display font-bold text-sky-400">
                            {customers} customers / day
                        </span>
                    </div>
                    <input
                        id="slider-customers"
                        type="range"
                        min={20}
                        max={300}
                        step={5}
                        value={customers}
                        onChange={(e) => setCustomers(Number(e.target.value))}
                        className="landing-range w-full"
                    />
                    <div className="flex justify-between text-[11px] text-slate-500">
                        <span>20 (small sari-sari)</span>
                        <span>150 (busy kanto store)</span>
                        <span>300 (mini-mart)</span>
                    </div>
                </div>

                <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                        <label
                            htmlFor="slider-basket"
                            className="font-medium text-slate-300"
                        >
                            Average purchase per customer
                        </label>
                        <span className="font-display font-bold text-amber-300">
                            ₱{basket.toFixed(2)}
                        </span>
                    </div>
                    <input
                        id="slider-basket"
                        type="range"
                        min={25}
                        max={400}
                        step={5}
                        value={basket}
                        onChange={(e) => setBasket(Number(e.target.value))}
                        className="landing-range w-full"
                    />
                    <div className="flex justify-between text-[11px] text-slate-500">
                        <span>₱25</span>
                        <span>₱200</span>
                        <span>₱400+</span>
                    </div>
                </div>
            </div>

            <div className="space-y-4 rounded-2xl border border-amber-400/30 bg-navy-900/95 p-6 text-center lg:col-span-5">
                <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    Estimated extra monthly kita
                </p>
                <div
                    className="font-display text-4xl font-extrabold text-emerald-400 sm:text-5xl"
                    aria-live="polite"
                >
                    +₱
                    <AnimatedNumber value={extra} />
                </div>
                <p className="text-xs text-slate-400">
                    An illustration, not a guarantee. It assumes about{' '}
                    {Math.round(RECOVERY_RATE * 100)}% of sales are currently
                    lost to unrecorded <em>utang</em> and out-of-stock
                    bestsellers.
                </p>
                <div className="grid grid-cols-2 gap-3 border-t border-navy-800 pt-3 text-left">
                    <div className="rounded-xl bg-navy-800/80 p-3">
                        <p className="text-[11px] text-slate-400">
                            Monthly gross sales
                        </p>
                        <p className="mt-0.5 font-display text-sm font-bold text-white">
                            ₱{gross.toLocaleString('en-PH')}
                        </p>
                    </div>
                    <div className="rounded-xl bg-navy-800/80 p-3">
                        <p className="text-[11px] text-slate-400">
                            Hours saved / mo
                        </p>
                        <p className="mt-0.5 font-display text-sm font-bold text-sky-400">
                            {hours} hrs
                        </p>
                    </div>
                </div>
                <Link
                    href={startHref}
                    className="tactile-btn block w-full rounded-xl bg-amber-400 py-3 text-xs font-bold text-navy-950 hover:bg-amber-300 sm:text-sm"
                >
                    Keep more of your kita — start free
                </Link>
            </div>
        </div>
    );
}
