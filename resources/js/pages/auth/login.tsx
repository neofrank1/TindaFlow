import { Form, Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    Eye,
    EyeOff,
    Lock,
    LogIn,
    Mail,
    MapPin,
    Plus,
    Store,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { KeyboardEvent } from 'react';
import SpotlightCard from '@/components/landing/spotlight-card';
import { cn } from '@/lib/utils';
import { home, register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

type Tx = {
    label: string;
    amount: number;
    method: 'Cash' | 'GCash' | 'Utang';
    time: string;
};

const methodTone = {
    Cash: 'bg-emerald-500/15 text-emerald-400',
    GCash: 'bg-sky-400/15 text-sky-400',
    Utang: 'bg-amber-400/15 text-amber-400',
};

const sampleSales: Omit<Tx, 'time'>[] = [
    { label: 'Kopiko Black + SkyFlakes', amount: 23, method: 'Cash' },
    { label: 'Smart Load ₱50 + fee', amount: 53, method: 'GCash' },
    { label: 'Surf sachet x4 + toyo', amount: 48, method: 'Utang' },
];

const peso = (n: number) =>
    `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const inputClass =
    'w-full rounded-xl border border-slate-700/80 bg-navy-900 py-3 pr-4 pl-10 text-sm text-white placeholder-slate-500 transition-colors focus:border-sky-400 focus:outline-none';

/** A small sample-data counter so the page feels alive. Nothing here is real. */
function CounterPreview() {
    const [clock, setClock] = useState('');
    const [stats, setStats] = useState({
        sales: 4820,
        gcash: 1650,
        utang: 940,
    });
    const [txs, setTxs] = useState<Tx[]>([
        {
            label: 'Coke Mismo + Pancit Canton',
            amount: 35,
            method: 'Cash',
            time: 'Just now',
        },
        {
            label: 'GCash cash-in fee + load',
            amount: 65,
            method: 'GCash',
            time: '4 mins ago',
        },
        {
            label: 'Suki utang entry',
            amount: 85,
            method: 'Utang',
            time: '11 mins ago',
        },
    ]);
    const [n, setN] = useState(0);

    useEffect(() => {
        const tick = () =>
            setClock(
                new Date().toLocaleTimeString('en-PH', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    timeZone: 'Asia/Manila',
                }),
            );

        tick();

        const id = setInterval(tick, 1000);

        return () => clearInterval(id);
    }, []);

    const simulate = () => {
        const next = sampleSales[n % sampleSales.length];

        setN((v) => v + 1);
        setTxs((t) => [{ ...next, time: 'Just now' }, ...t].slice(0, 5));
        setStats((s) => ({
            sales: s.sales + next.amount,
            gcash: s.gcash + (next.method === 'GCash' ? next.amount : 0),
            utang: s.utang + (next.method === 'Utang' ? next.amount : 0),
        }));
    };

    return (
        <SpotlightCard className="flex flex-col justify-between gap-5 rounded-3xl border border-slate-700/40 bg-gradient-to-b from-navy-750 to-navy-800 p-6 shadow-2xl sm:p-8">
            <div className="rounded-2xl border border-slate-800 bg-navy-900/90 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-sky-400/30 bg-sky-400/15 text-sky-400">
                            <Store className="size-5" />
                        </span>
                        <div>
                            <h2 className="font-display text-base font-extrabold text-white sm:text-lg">
                                Sample sari-sari store
                            </h2>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                                <MapPin className="size-3 text-sky-400" />
                                Sample data for illustration
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-400">
                            <span className="size-1.5 animate-pulse rounded-full bg-emerald-400 motion-reduce:animate-none" />
                            Counter online
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                            {clock} PHT
                        </span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
                {[
                    ["Today's sales", stats.sales, 'text-emerald-400'],
                    ['GCash logged', stats.gcash, 'text-sky-400'],
                    ['Open utang', stats.utang, 'text-amber-400'],
                ].map(([label, value, tone]) => (
                    <div
                        key={label as string}
                        className="rounded-2xl border border-slate-800 bg-navy-900/90 p-3.5"
                    >
                        <span className="mb-1 block text-[11px] text-slate-400">
                            {label as string}
                        </span>
                        <span
                            className={cn(
                                'font-mono text-base font-bold tabular-nums sm:text-lg',
                                tone as string,
                            )}
                        >
                            {peso(value as number)}
                        </span>
                    </div>
                ))}
            </div>

            <div className="flex-1 rounded-2xl border border-slate-800 bg-navy-900/90 p-4">
                <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                    <span className="text-xs font-bold text-white">
                        Recent counter transactions
                    </span>
                    <button
                        type="button"
                        onClick={simulate}
                        className="tactile-btn flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-400/15 px-2.5 py-1 text-[11px] font-bold text-sky-400 hover:bg-sky-400/25"
                    >
                        <Plus className="size-3" /> Test sale
                    </button>
                </div>
                <div
                    className="custom-scrollbar max-h-[168px] space-y-2 overflow-y-auto pr-1"
                    aria-live="polite"
                >
                    {txs.map((tx, i) => (
                        <div
                            key={`${tx.label}-${i}`}
                            className="flex animate-slide-in items-center justify-between gap-2.5 rounded-xl border border-slate-800 bg-navy-800/90 p-2.5 text-xs motion-reduce:animate-none"
                        >
                            <div className="min-w-0">
                                <p className="truncate font-semibold text-white">
                                    {tx.label}
                                </p>
                                <p className="text-[10px] text-slate-400">
                                    {tx.time}
                                </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                <span
                                    className={cn(
                                        'rounded-md px-2 py-0.5 text-[10px] font-bold',
                                        methodTone[tx.method],
                                    )}
                                >
                                    {tx.method}
                                </span>
                                <span className="font-mono font-bold text-white tabular-nums">
                                    {peso(tx.amount)}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </SpotlightCard>
    );
}

export default function Login({ status, canResetPassword }: Props) {
    const [showPassword, setShowPassword] = useState(false);
    const [capsOn, setCapsOn] = useState(false);

    const checkCaps = (e: KeyboardEvent<HTMLInputElement>) =>
        setCapsOn(e.getModifierState('CapsLock'));

    return (
        <>
            <Head title="Log in" />
            <div className="relative flex min-h-screen flex-col overflow-x-clip bg-navy-900 font-landing text-slate-50 antialiased">
                <div
                    aria-hidden
                    className="bg-grid-pattern pointer-events-none fixed inset-0"
                />
                <div
                    aria-hidden
                    className="pointer-events-none fixed inset-0 overflow-hidden"
                >
                    <div className="absolute -top-36 -left-24 size-[28rem] animate-blob rounded-full bg-sky-400/10 blur-3xl motion-reduce:animate-none" />
                    <div className="absolute top-1/3 -right-32 size-[30rem] animate-blob rounded-full bg-emerald-500/10 blur-3xl [animation-delay:-4s] motion-reduce:animate-none" />
                </div>

                <header className="relative z-10 border-b border-slate-800/80 bg-navy-900/85 backdrop-blur-xl">
                    <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                        <Link
                            href={home()}
                            className="flex items-center gap-2.5"
                        >
                            <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600">
                                <Store className="size-4 stroke-[2.4] text-navy-950" />
                            </span>
                            <span className="font-display text-lg font-extrabold tracking-tight text-white">
                                Tinda<span className="text-sky-400">Flow</span>
                            </span>
                        </Link>
                        <Link
                            href={register()}
                            className="tactile-btn inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-400/15 px-3.5 py-2 text-xs font-bold whitespace-nowrap text-sky-400 hover:bg-sky-400/25 sm:px-4"
                        >
                            <span className="hidden sm:inline">
                                New to TindaFlow?
                            </span>
                            <span>Create account</span>
                        </Link>
                    </div>
                </header>

                <main className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center px-4 py-7 sm:px-6 lg:px-8 lg:py-11">
                    <div className="grid w-full items-stretch gap-7 lg:grid-cols-12 lg:gap-9">
                        <SpotlightCard className="flex flex-col justify-between rounded-3xl border border-slate-700/40 bg-gradient-to-b from-navy-750 to-navy-800 p-6 shadow-2xl sm:p-8 lg:col-span-6">
                            <div>
                                <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/15 px-2.5 py-1 text-[11px] font-bold tracking-wider text-sky-400 uppercase">
                                    <Lock className="size-2.5" />
                                    Owner & manager sign in
                                </span>
                                <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                                    Welcome back to TindaFlow
                                </h1>
                                <p className="mt-1 mb-6 text-xs text-slate-400 sm:text-sm">
                                    Sign in with your store email and password
                                    to manage your tindahan.
                                </p>

                                {status && (
                                    <p
                                        role="status"
                                        className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-400"
                                    >
                                        {status}
                                    </p>
                                )}

                                <Form
                                    {...store.form()}
                                    resetOnSuccess={['password']}
                                    className="space-y-4"
                                >
                                    {({ processing, errors }) => (
                                        <div
                                            className={cn(
                                                'space-y-4',
                                                (errors.email ||
                                                    errors.password) &&
                                                    'animate-shake motion-reduce:animate-none',
                                            )}
                                        >
                                            <div>
                                                <label
                                                    htmlFor="email"
                                                    className="mb-1.5 block text-xs font-semibold text-slate-300"
                                                >
                                                    Email address
                                                </label>
                                                <div className="relative">
                                                    <Mail className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                                                    <input
                                                        id="email"
                                                        name="email"
                                                        type="email"
                                                        required
                                                        autoFocus
                                                        autoComplete="email"
                                                        placeholder="you@example.com"
                                                        className={inputClass}
                                                    />
                                                </div>
                                                {errors.email && (
                                                    <p
                                                        role="alert"
                                                        className="mt-1 text-[11px] font-medium text-rose-400"
                                                    >
                                                        {errors.email}
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <div className="mb-1.5 flex items-center justify-between">
                                                    <label
                                                        htmlFor="password"
                                                        className="block text-xs font-semibold text-slate-300"
                                                    >
                                                        Password
                                                    </label>
                                                    <div className="flex items-center gap-3">
                                                        {capsOn && (
                                                            <span className="rounded border border-amber-400/30 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-400">
                                                                CAPS LOCK ON
                                                            </span>
                                                        )}
                                                        {canResetPassword && (
                                                            <Link
                                                                href={request()}
                                                                className="text-[11px] font-semibold text-sky-400 hover:underline"
                                                            >
                                                                Forgot password?
                                                            </Link>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="relative">
                                                    <Lock className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                                                    <input
                                                        id="password"
                                                        name="password"
                                                        type={
                                                            showPassword
                                                                ? 'text'
                                                                : 'password'
                                                        }
                                                        required
                                                        autoComplete="current-password"
                                                        placeholder="Enter your password"
                                                        onKeyDown={checkCaps}
                                                        onKeyUp={checkCaps}
                                                        className={cn(
                                                            inputClass,
                                                            'pr-11',
                                                        )}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setShowPassword(
                                                                (v) => !v,
                                                            )
                                                        }
                                                        aria-label={
                                                            showPassword
                                                                ? 'Hide password'
                                                                : 'Show password'
                                                        }
                                                        className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-navy-800 hover:text-white"
                                                    >
                                                        {showPassword ? (
                                                            <EyeOff className="size-4" />
                                                        ) : (
                                                            <Eye className="size-4" />
                                                        )}
                                                    </button>
                                                </div>
                                                {errors.password && (
                                                    <p
                                                        role="alert"
                                                        className="mt-1 text-[11px] font-medium text-rose-400"
                                                    >
                                                        {errors.password}
                                                    </p>
                                                )}
                                            </div>

                                            <label className="inline-flex cursor-pointer items-center gap-2.5 pt-1 select-none">
                                                <input
                                                    type="checkbox"
                                                    name="remember"
                                                    defaultChecked
                                                    className="size-4 cursor-pointer rounded border-slate-700 bg-navy-900 accent-sky-400"
                                                />
                                                <span className="text-xs font-medium text-slate-300">
                                                    Keep me signed in on this
                                                    device
                                                </span>
                                            </label>

                                            <button
                                                type="submit"
                                                disabled={processing}
                                                data-test="login-button"
                                                className="tactile-btn mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-sky-300 py-3.5 font-display text-sm font-extrabold text-navy-950 shadow-lg shadow-sky-400/25 hover:brightness-105 disabled:opacity-60"
                                            >
                                                <LogIn className="size-4" />
                                                {processing
                                                    ? 'Signing in...'
                                                    : 'Sign in to store'}
                                            </button>
                                        </div>
                                    )}
                                </Form>
                            </div>

                            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-5 text-xs text-slate-400">
                                <span>
                                    Don&apos;t have a TindaFlow store yet?
                                </span>
                                <Link
                                    href={register()}
                                    className="inline-flex items-center gap-1 font-bold text-sky-400 hover:underline"
                                >
                                    Start your free store trial{' '}
                                    <ArrowRight className="size-3" />
                                </Link>
                            </div>
                        </SpotlightCard>

                        <div className="hidden lg:col-span-6 lg:flex lg:flex-col [&>*]:flex-1">
                            <CounterPreview />
                        </div>
                    </div>
                </main>
            </div>
        </>
    );
}
