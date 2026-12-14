import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowUpRight,
    BookUser,
    Check,
    CheckCircle2,
    Layers,
    MessageCircle,
    PackageCheck,
    QrCode,
    Rocket,
    Sparkles,
    Store,
    TrendingUp,
    Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import HeroPos from '@/components/landing/hero-pos';
import KitaCalculator from '@/components/landing/kita-calculator';
import LivePos from '@/components/landing/live-pos';
import Reveal from '@/components/landing/reveal';
import SpotlightCard from '@/components/landing/spotlight-card';
import { usePosSound } from '@/components/landing/use-pos-sound';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { cn } from '@/lib/utils';
import { dashboard, login, register } from '@/routes';

// TODO: set this to a mailto: link or contact page to show a "Talk to Sales" button.
const SALES_HREF = null as string | null;

const rotatingWords = [
    'Sari-sari Store',
    'Neighborhood Mini-Mart',
    'Karinderya & Eatery',
    'E-Loading Station',
    'Bakery & Variety Shop',
];

type Feature = {
    icon: LucideIcon;
    title: string;
    text: string;
    tone: string;
    hover: string;
    detail: string;
    tip: string;
};

const features: Feature[] = [
    {
        icon: Zap,
        title: 'Lightning-fast POS',
        text: 'Ring up items in seconds with one-tap tiles or phone camera barcode scanning. Works offline even when Wi-Fi drops.',
        tone: 'border-sky-400/30 bg-sky-400/15 text-sky-400',
        hover: 'hover:border-sky-400/50',
        detail: 'Designed for busy morning and merienda rush hours. Tap big visual product buttons or use your phone camera as a barcode scanner, with no expensive hardware needed.',
        tip: 'Tip: keep your fastest sellers on the first screen so a sale is one or two taps.',
    },
    {
        icon: PackageCheck,
        title: 'Smart inventory',
        text: 'Auto-deducts stock on every sale and sends low-stock alerts before your top-selling softdrinks and noodles run out.',
        tone: 'border-emerald-400/30 bg-emerald-400/15 text-emerald-400',
        hover: 'hover:border-emerald-400/50',
        detail: 'Every time you sell a sachet, can or bottle, TindaFlow deducts it from your stock count and tracks your puhunan against the retail price.',
        tip: 'Tip: check the low-stock list before you head out to the supermarket or distributor.',
    },
    {
        icon: QrCode,
        title: 'GCash & Maya ready',
        text: 'Log e-wallet payments with their reference numbers so they never get mixed up with drawer cash.',
        tone: 'border-blue-400/30 bg-blue-500/15 text-blue-400',
        hover: 'hover:border-blue-400/50',
        detail: 'Stop scrolling through SMS notifications while customers wait in line. Log GCash and Maya payments with one tap and keep wallet totals separate from your cash box.',
        tip: 'Tip: match the last digits of the reference number at checkout before you hand over the goods.',
    },
    {
        icon: TrendingUp,
        title: 'Daily kita analytics',
        text: 'See your net profit (kita), best-selling products and peak customer hours at a glance, with no notebook math.',
        tone: 'border-amber-400/30 bg-amber-400/15 text-amber-400',
        hover: 'hover:border-amber-400/50',
        detail: 'Know your net profit at the end of every day. See which items bring the highest margins and which slow movers tie up your capital.',
        tip: 'Tip: review the best-seller list weekly and restock those first.',
    },
    {
        icon: BookUser,
        title: 'Digital utang tracker',
        text: 'Replace torn paper listahans. Track suki balances, due dates and partial payments, and send polite reminders.',
        tone: 'border-rose-400/30 bg-rose-400/15 text-rose-400',
        hover: 'hover:border-rose-400/50',
        detail: 'Keep good relationships with your suki while protecting your capital. Record partial payments, set payday reminders and send friendly balance summaries.',
        tip: 'Tip: record utang at the moment of the sale so the listahan is never out of date.',
    },
    {
        icon: Layers,
        title: 'Multi-branch sync',
        text: 'Manage one sari-sari store or keep an eye on several branches from your phone, even while you are out restocking.',
        tone: 'border-purple-400/30 bg-purple-400/15 text-purple-400',
        hover: 'hover:border-purple-400/50',
        detail: 'Whether you run one store with a helper or three mini-marts across town, watch live sales and cash drawer totals from your phone.',
        tip: 'Tip: give cashiers a cashier-only role so they can ring up sales without seeing supplier costs.',
    },
];

const focusRing =
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400';

function RotatingWord() {
    const reduced = useReducedMotion();
    const [index, setIndex] = useState(0);

    useEffect(() => {
        if (reduced) {
            return;
        }

        const id = setInterval(
            () => setIndex((i) => (i + 1) % rotatingWords.length),
            3000,
        );

        return () => clearInterval(id);
    }, [reduced]);

    return (
        <span
            key={index}
            className="inline-block animate-word-in bg-gradient-to-r from-sky-400 via-blue-300 to-amber-300 bg-clip-text text-transparent motion-reduce:animate-none"
        >
            {rotatingWords[index]}
        </span>
    );
}

function Logo({ className }: { className?: string }) {
    return (
        <span className={cn('flex items-center gap-2.5', className)}>
            <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600">
                <Store className="size-4 stroke-[2.4] text-navy-950" />
            </span>
            <span className="font-display text-lg font-extrabold text-white">
                Tinda<span className="text-sky-400">Flow</span>
            </span>
        </span>
    );
}

function SectionBadge({ children, tone }: { children: string; tone: string }) {
    return (
        <span
            className={cn(
                'mb-3 inline-block rounded-full border px-3 py-1 text-xs font-bold tracking-wider uppercase',
                tone,
            )}
        >
            {children}
        </span>
    );
}

export default function Welcome() {
    const { auth } = usePage().props;
    const sound = usePosSound();
    const [yearly, setYearly] = useState(false);
    const [openFeature, setOpenFeature] = useState<Feature | null>(null);
    const [toast, setToast] = useState<string | null>(null);
    const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const startHref = auth.user ? dashboard() : register();

    const notify = (message: string) => {
        setToast(message);

        if (toastTimer.current) {
            clearTimeout(toastTimer.current);
        }

        toastTimer.current = setTimeout(() => setToast(null), 3200);
    };

    useEffect(
        () => () => {
            if (toastTimer.current) {
                clearTimeout(toastTimer.current);
            }
        },
        [],
    );

    return (
        <>
            <Head title="Run your tindahan like a pro" />
            <div className="relative min-h-screen overflow-x-clip bg-navy-900 font-landing text-slate-200 antialiased">
                {/* Ambient glow */}
                <div
                    aria-hidden
                    className="pointer-events-none fixed inset-0 -z-0 overflow-hidden"
                >
                    <div className="absolute -top-32 -left-24 size-96 animate-blob rounded-full bg-sky-500/10 blur-3xl motion-reduce:animate-none" />
                    <div className="absolute top-1/3 -right-24 size-96 animate-blob rounded-full bg-indigo-500/10 blur-3xl [animation-delay:-5s] motion-reduce:animate-none" />
                    <div className="absolute -bottom-24 left-1/3 size-96 animate-blob rounded-full bg-amber-400/5 blur-3xl [animation-delay:-9s] motion-reduce:animate-none" />
                </div>

                <div className="relative z-10">
                    {/* Nav */}
                    <header className="sticky top-0 z-40 border-b border-navy-800/80 bg-navy-900/80 backdrop-blur-xl">
                        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
                            <Link
                                href="/"
                                className={focusRing}
                                aria-label="TindaFlow home"
                            >
                                <Logo />
                            </Link>
                            <nav
                                aria-label="Primary"
                                className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex"
                            >
                                <a
                                    href="#features"
                                    className="transition-colors hover:text-white"
                                >
                                    Features
                                </a>
                                <a
                                    href="#live-pos"
                                    className="flex items-center gap-1.5 transition-colors hover:text-white"
                                >
                                    <span className="relative flex size-2">
                                        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
                                        <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
                                    </span>
                                    Live POS demo
                                </a>
                                <a
                                    href="#roi-calculator"
                                    className="transition-colors hover:text-white"
                                >
                                    Kita calculator
                                </a>
                                <a
                                    href="#pricing"
                                    className="transition-colors hover:text-white"
                                >
                                    Pricing
                                </a>
                            </nav>
                            <div className="flex items-center gap-2">
                                {auth.user ? (
                                    <Link
                                        href={dashboard()}
                                        className={cn(
                                            'tactile-btn rounded-xl bg-sky-400 px-4 py-2 text-sm font-semibold text-navy-950 shadow-lg shadow-sky-500/20 hover:bg-sky-300',
                                            focusRing,
                                        )}
                                    >
                                        Open dashboard
                                    </Link>
                                ) : (
                                    <>
                                        <Link
                                            href={login()}
                                            className={cn(
                                                'hidden rounded-lg px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-navy-800 hover:text-white sm:inline-flex',
                                                focusRing,
                                            )}
                                        >
                                            Log in
                                        </Link>
                                        <Link
                                            href={register()}
                                            className={cn(
                                                'tactile-btn flex animate-pulse-glow items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2 text-sm font-semibold text-navy-950 shadow-lg shadow-sky-500/20 hover:bg-sky-300 motion-reduce:animate-none',
                                                focusRing,
                                            )}
                                        >
                                            Start free
                                            <span className="hidden rounded-md bg-navy-950/15 px-1.5 py-0.5 text-xs font-bold sm:inline">
                                                14 days
                                            </span>
                                        </Link>
                                    </>
                                )}
                            </div>
                        </div>
                    </header>

                    <main>
                        {/* Hero */}
                        <section className="bg-grid-pattern border-b border-navy-800/80 pt-12 pb-20 lg:pt-20 lg:pb-28">
                            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                                <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
                                    <div className="space-y-6 text-center lg:col-span-6 lg:text-left">
                                        <div className="inline-flex items-center gap-2 rounded-full border border-navy-700 bg-navy-800/90 px-3.5 py-1.5 text-xs font-semibold text-sky-300 shadow-sm">
                                            <span className="text-sm">🇵🇭</span>
                                            Built for Filipino retail owners
                                            <span className="size-1.5 rounded-full bg-emerald-400" />
                                        </div>

                                        <h1 className="font-display text-4xl leading-[1.12] font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
                                            Run your{' '}
                                            <br className="hidden sm:inline" />
                                            <span className="inline-block min-h-[1.15em] sm:min-w-[260px]">
                                                <RotatingWord />
                                            </span>
                                            <br />
                                            like a pro
                                        </h1>

                                        <p className="mx-auto max-w-xl text-base leading-relaxed text-slate-300/90 sm:text-lg lg:mx-0">
                                            From neighborhood sari-sari stores
                                            to growing mini-marts: track every
                                            peso, log{' '}
                                            <span className="font-medium text-sky-400">
                                                GCash &amp; Maya
                                            </span>{' '}
                                            payments, manage your{' '}
                                            <span className="font-medium text-amber-300">
                                                utang listahan
                                            </span>{' '}
                                            and prevent stockouts in one
                                            effortless app.
                                        </p>

                                        <div className="flex flex-col items-center justify-center gap-3.5 pt-2 sm:flex-row lg:justify-start">
                                            <Link
                                                href={startHref}
                                                className={cn(
                                                    'tactile-btn flex w-full items-center justify-center gap-2 rounded-xl bg-sky-400 px-6 py-3.5 text-sm font-bold text-navy-950 shadow-xl shadow-sky-500/20 hover:bg-sky-300 sm:w-auto sm:text-base',
                                                    focusRing,
                                                )}
                                            >
                                                <Rocket className="size-4" />
                                                {auth.user
                                                    ? 'Open dashboard'
                                                    : 'Start free trial'}
                                            </Link>
                                            <a
                                                href="#live-pos"
                                                className={cn(
                                                    'tactile-btn group flex w-full items-center justify-center gap-2 rounded-xl border border-navy-600 bg-navy-800 px-6 py-3.5 text-sm font-semibold text-white hover:bg-navy-700 sm:w-auto sm:text-base',
                                                    focusRing,
                                                )}
                                            >
                                                Try live POS
                                                <ArrowDown className="size-4 text-sky-400 transition-transform group-hover:translate-y-0.5" />
                                            </a>
                                        </div>

                                        <ul className="mx-auto grid max-w-lg grid-cols-3 gap-4 border-t border-navy-800 pt-6 text-left lg:mx-0">
                                            {[
                                                [
                                                    'Cash · GCash · Maya',
                                                    'one payment log',
                                                ],
                                                [
                                                    'Utang listahan',
                                                    'no more paper',
                                                ],
                                                [
                                                    'Low-stock alerts',
                                                    'before you run out',
                                                ],
                                            ].map(([title, sub]) => (
                                                <li key={title}>
                                                    <p className="text-sm font-bold text-white">
                                                        {title}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-slate-400">
                                                        {sub}
                                                    </p>
                                                </li>
                                            ))}
                                        </ul>

                                        <p className="flex items-center justify-center gap-2 text-xs text-slate-400 lg:justify-start">
                                            <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                                            No credit card required • Works on
                                            phone, tablet and PC
                                        </p>
                                    </div>

                                    <div className="lg:col-span-6">
                                        <HeroPos
                                            play={sound.play}
                                            notify={notify}
                                        />
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Features */}
                        <section
                            id="features"
                            className="relative py-20 lg:py-24"
                        >
                            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                                <Reveal className="mx-auto mb-14 max-w-2xl text-center">
                                    <SectionBadge tone="border-sky-400/20 bg-sky-400/10 text-sky-400">
                                        Features
                                    </SectionBadge>
                                    <h2 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
                                        Everything your tindahan needs
                                    </h2>
                                    <p className="mt-3 text-sm text-slate-400 sm:text-base">
                                        Tools designed for Filipino sari-sari
                                        stores, mini-marts and neighborhood
                                        shops. Select any card to see how it
                                        works.
                                    </p>
                                </Reveal>

                                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                                    {features.map((f, i) => (
                                        <Reveal
                                            key={f.title}
                                            delay={(i % 3) * 80}
                                        >
                                            <SpotlightCard
                                                className={cn(
                                                    'group h-full rounded-2xl border border-navy-700 bg-navy-800/80 transition-all duration-300 hover:-translate-y-1',
                                                    f.hover,
                                                )}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setOpenFeature(f)
                                                    }
                                                    className={cn(
                                                        'block h-full w-full rounded-2xl p-6 text-left',
                                                        focusRing,
                                                    )}
                                                >
                                                    <span
                                                        className={cn(
                                                            'mb-5 flex size-11 items-center justify-center rounded-xl border transition-transform group-hover:scale-110',
                                                            f.tone,
                                                        )}
                                                    >
                                                        <f.icon className="size-5" />
                                                    </span>
                                                    <span className="mb-2 flex items-center justify-between font-display text-lg font-bold text-white">
                                                        {f.title}
                                                        <ArrowUpRight className="size-4 text-slate-500 transition-colors group-hover:text-sky-400" />
                                                    </span>
                                                    <span className="block text-sm leading-relaxed text-slate-400">
                                                        {f.text}
                                                    </span>
                                                </button>
                                            </SpotlightCard>
                                        </Reveal>
                                    ))}
                                </div>
                            </div>
                        </section>

                        {/* Live POS */}
                        <section
                            id="live-pos"
                            className="relative border-y border-navy-700/80 bg-navy-850/90 py-20 lg:py-24"
                        >
                            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                                <Reveal className="mx-auto mb-10 max-w-2xl text-center">
                                    <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-bold tracking-wider text-emerald-300 uppercase">
                                        <span className="size-2 animate-pulse rounded-full bg-emerald-400 motion-reduce:animate-none" />
                                        Interactive demo
                                    </span>
                                    <h2 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
                                        Try the POS, right here, right now
                                    </h2>
                                    <p className="mt-2.5 text-sm text-slate-300/80 sm:text-base">
                                        Tap items to add them to the cart and
                                        check out with cash, GCash or utang.
                                        It&apos;s sample data, so nothing is
                                        saved.
                                    </p>
                                </Reveal>
                                <LivePos
                                    play={sound.play}
                                    soundEnabled={sound.enabled}
                                    toggleSound={sound.toggle}
                                    notify={notify}
                                />
                            </div>
                        </section>

                        {/* Calculator */}
                        <section
                            id="roi-calculator"
                            className="relative py-20 lg:py-24"
                        >
                            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                                <Reveal className="rounded-3xl border border-navy-700 bg-gradient-to-br from-navy-800 via-navy-800 to-navy-900 p-6 shadow-2xl sm:p-10">
                                    <KitaCalculator startHref={startHref.url} />
                                </Reveal>
                            </div>
                        </section>

                        {/* Pricing */}
                        <section
                            id="pricing"
                            className="border-t border-navy-800 bg-navy-850/50 py-20 lg:py-24"
                        >
                            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                                <Reveal className="mx-auto mb-10 max-w-xl text-center">
                                    <SectionBadge tone="border-sky-400/20 bg-sky-400/10 text-sky-400">
                                        Pricing
                                    </SectionBadge>
                                    <h2 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
                                        Simple, transparent pricing
                                    </h2>
                                    <p className="mt-2.5 text-sm text-slate-400 sm:text-base">
                                        Start free, upgrade as your store grows.
                                        No hidden fees.
                                    </p>

                                    <div
                                        className="mt-6 inline-flex items-center gap-3 rounded-2xl border border-navy-700 bg-navy-900 p-1.5"
                                        role="group"
                                        aria-label="Billing period"
                                    >
                                        <button
                                            type="button"
                                            aria-pressed={!yearly}
                                            onClick={() => setYearly(false)}
                                            className={cn(
                                                'rounded-xl px-4 py-1.5 text-xs transition-all',
                                                !yearly
                                                    ? 'bg-sky-400 font-bold text-navy-950'
                                                    : 'font-semibold text-slate-300 hover:text-white',
                                            )}
                                        >
                                            Monthly
                                        </button>
                                        <button
                                            type="button"
                                            aria-pressed={yearly}
                                            onClick={() => setYearly(true)}
                                            className={cn(
                                                'flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs transition-all',
                                                yearly
                                                    ? 'bg-sky-400 font-bold text-navy-950'
                                                    : 'font-semibold text-slate-300 hover:text-white',
                                            )}
                                        >
                                            Annual
                                            <span className="rounded-md bg-emerald-400/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                                                Save 20%
                                            </span>
                                        </button>
                                    </div>
                                </Reveal>

                                <div className="mx-auto grid max-w-4xl items-stretch gap-8 md:grid-cols-2">
                                    <Reveal>
                                        <SpotlightCard className="flex h-full flex-col justify-between rounded-3xl border border-navy-700 bg-navy-800/80 p-7 sm:p-8">
                                            <div>
                                                <div className="mb-2 flex items-center justify-between">
                                                    <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                                                        Starter
                                                    </span>
                                                    <span className="rounded-full border border-navy-700 bg-navy-900 px-2.5 py-0.5 text-xs text-slate-300">
                                                        Solo tindahan
                                                    </span>
                                                </div>
                                                <div className="my-3 flex items-baseline gap-1">
                                                    <span className="font-display text-4xl font-extrabold text-white">
                                                        Free
                                                    </span>
                                                    <span className="text-sm text-slate-400">
                                                        / forever
                                                    </span>
                                                </div>
                                                <p className="mb-6 text-sm text-slate-400">
                                                    Everything you need to
                                                    replace pen-and-paper
                                                    tracking on day one.
                                                </p>
                                                <ul className="mb-8 space-y-3.5 text-sm text-slate-300">
                                                    {[
                                                        'Up to 50 products in catalog',
                                                        'Fast POS & cash sales logging',
                                                        '1 store owner account',
                                                        'Works offline',
                                                    ].map((t) => (
                                                        <li
                                                            key={t}
                                                            className="flex items-center gap-2.5"
                                                        >
                                                            <Check className="size-4 shrink-0 text-sky-400" />
                                                            {t}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                            <Link
                                                href={startHref}
                                                className={cn(
                                                    'tactile-btn block w-full rounded-xl border border-navy-600 bg-navy-700 py-3.5 text-center text-sm font-bold text-white transition-colors hover:bg-navy-600',
                                                    focusRing,
                                                )}
                                            >
                                                Get started free
                                            </Link>
                                        </SpotlightCard>
                                    </Reveal>

                                    <Reveal delay={100}>
                                        <SpotlightCard className="relative flex h-full flex-col justify-between rounded-3xl border-2 border-sky-400/80 bg-gradient-to-b from-navy-800 to-navy-900 p-7 shadow-2xl shadow-sky-500/10 sm:p-8">
                                            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-sky-400 to-blue-400 px-4 py-1 font-display text-xs font-extrabold tracking-wider whitespace-nowrap text-navy-950 uppercase shadow-lg">
                                                Most popular
                                            </div>
                                            <div>
                                                <div className="mb-2 flex items-center justify-between">
                                                    <span className="text-xs font-bold tracking-wider text-sky-400 uppercase">
                                                        Pro Tindahan
                                                    </span>
                                                    <span className="rounded-full border border-amber-400/30 bg-amber-400/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                                                        14-day free trial
                                                    </span>
                                                </div>
                                                <div className="my-3 flex items-baseline gap-1.5">
                                                    <span className="font-display text-4xl font-extrabold text-white">
                                                        ₱{yearly ? 639 : 799}
                                                    </span>
                                                    <span className="text-sm text-slate-400">
                                                        / month
                                                    </span>
                                                </div>
                                                <p
                                                    className="mb-6 text-xs text-slate-400"
                                                    aria-live="polite"
                                                >
                                                    {yearly
                                                        ? 'Billed ₱7,668 annually • You save ₱1,920 every year'
                                                        : 'Billed monthly • Less than ₱27 a day'}
                                                </p>
                                                <ul className="mb-8 space-y-3.5 text-sm text-slate-200">
                                                    {[
                                                        [
                                                            'Unlimited products',
                                                            ' & barcode scanner',
                                                        ],
                                                        [
                                                            'GCash & Maya',
                                                            ' QR + reference tracker',
                                                        ],
                                                        [
                                                            'Digital utang listahan',
                                                            ' + SMS reminders',
                                                        ],
                                                        [
                                                            'Daily kita (profit)',
                                                            ' & low-stock alerts',
                                                        ],
                                                        [
                                                            'Up to 3 staff logins',
                                                            ' + multi-branch sync',
                                                        ],
                                                    ].map(([bold, rest]) => (
                                                        <li
                                                            key={bold}
                                                            className="flex items-center gap-2.5"
                                                        >
                                                            <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                                                            <span>
                                                                <strong>
                                                                    {bold}
                                                                </strong>
                                                                {rest}
                                                            </span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                            <Link
                                                href={startHref}
                                                className={cn(
                                                    'tactile-btn block w-full rounded-xl bg-sky-400 py-3.5 text-center font-display text-sm font-extrabold text-navy-950 shadow-lg shadow-sky-500/25 hover:bg-sky-300',
                                                    focusRing,
                                                )}
                                            >
                                                Start 14-day free trial
                                            </Link>
                                        </SpotlightCard>
                                    </Reveal>
                                </div>
                            </div>
                        </section>

                        {/* CTA */}
                        <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
                            <Reveal className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-sky-400/30 bg-gradient-to-r from-navy-800 via-[#132642] to-navy-800 p-8 text-center shadow-2xl sm:p-12">
                                <div className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-amber-400/10 blur-3xl" />
                                <div className="pointer-events-none absolute -bottom-24 -left-24 size-64 rounded-full bg-sky-400/10 blur-3xl" />
                                <h2 className="relative font-display text-3xl font-extrabold text-white sm:text-4xl">
                                    Ready to level up your tindahan?
                                </h2>
                                <p className="relative mx-auto mt-3 max-w-lg text-sm text-slate-300 sm:text-base">
                                    Start your free trial today. Set up your
                                    products in minutes, no credit card
                                    required.
                                </p>
                                <div className="relative mt-7 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
                                    <Link
                                        href={startHref}
                                        className={cn(
                                            'tactile-btn w-full rounded-xl bg-amber-400 px-7 py-3.5 font-display text-sm font-extrabold text-navy-950 shadow-lg shadow-amber-400/20 hover:bg-amber-300 sm:w-auto',
                                            focusRing,
                                        )}
                                    >
                                        Start free trial
                                    </Link>
                                    {SALES_HREF && (
                                        <a
                                            href={SALES_HREF}
                                            className={cn(
                                                'tactile-btn flex w-full items-center justify-center gap-2 rounded-xl border border-navy-600 bg-navy-900/90 px-7 py-3.5 text-sm font-semibold text-white hover:bg-navy-800 sm:w-auto',
                                                focusRing,
                                            )}
                                        >
                                            <MessageCircle className="size-4 text-emerald-400" />
                                            Talk to sales
                                        </a>
                                    )}
                                </div>
                            </Reveal>
                        </section>
                    </main>

                    <footer className="border-t border-navy-800 bg-navy-950 py-12 text-sm text-slate-400">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="grid gap-8 border-b border-navy-800/80 pb-8 sm:grid-cols-2 lg:grid-cols-4">
                                <div className="space-y-3 sm:col-span-2">
                                    <Logo />
                                    <p className="max-w-xs text-xs leading-relaxed">
                                        A modern POS and inventory companion
                                        built for Filipino sari-sari store
                                        owners and local retail entrepreneurs.
                                    </p>
                                </div>
                                <div>
                                    <h4 className="mb-3 text-xs font-bold tracking-wider text-white uppercase">
                                        Product
                                    </h4>
                                    <ul className="space-y-2 text-xs">
                                        <li>
                                            <a
                                                href="#features"
                                                className="transition-colors hover:text-sky-400"
                                            >
                                                Features
                                            </a>
                                        </li>
                                        <li>
                                            <a
                                                href="#live-pos"
                                                className="transition-colors hover:text-sky-400"
                                            >
                                                Live POS demo
                                            </a>
                                        </li>
                                        <li>
                                            <a
                                                href="#roi-calculator"
                                                className="transition-colors hover:text-sky-400"
                                            >
                                                Kita calculator
                                            </a>
                                        </li>
                                        <li>
                                            <a
                                                href="#pricing"
                                                className="transition-colors hover:text-sky-400"
                                            >
                                                Pricing
                                            </a>
                                        </li>
                                    </ul>
                                </div>
                                <div>
                                    <h4 className="mb-3 text-xs font-bold tracking-wider text-white uppercase">
                                        Account
                                    </h4>
                                    <ul className="space-y-2 text-xs">
                                        {auth.user ? (
                                            <li>
                                                <Link
                                                    href={dashboard()}
                                                    className="transition-colors hover:text-sky-400"
                                                >
                                                    Dashboard
                                                </Link>
                                            </li>
                                        ) : (
                                            <>
                                                <li>
                                                    <Link
                                                        href={login()}
                                                        className="transition-colors hover:text-sky-400"
                                                    >
                                                        Log in
                                                    </Link>
                                                </li>
                                                <li>
                                                    <Link
                                                        href={register()}
                                                        className="transition-colors hover:text-sky-400"
                                                    >
                                                        Create free account
                                                    </Link>
                                                </li>
                                            </>
                                        )}
                                    </ul>
                                </div>
                            </div>
                            <div className="flex flex-col items-center justify-between gap-3 pt-6 text-xs text-slate-500 sm:flex-row">
                                <p>
                                    © {new Date().getFullYear()} TindaFlow. All
                                    rights reserved.
                                </p>
                                <p>
                                    Made with{' '}
                                    <span className="text-rose-500">❤️</span> in
                                    the Philippines 🇵🇭
                                </p>
                            </div>
                        </div>
                    </footer>
                </div>

                {/* Feature detail */}
                <Dialog
                    open={openFeature !== null}
                    onOpenChange={(open) => !open && setOpenFeature(null)}
                >
                    <DialogContent className="max-w-md rounded-3xl border-navy-600 bg-navy-800 p-6 text-slate-200 sm:max-w-md sm:p-7">
                        {openFeature && (
                            <>
                                <span className="inline-block w-fit rounded-full bg-sky-400/15 px-3 py-1 text-xs font-bold text-sky-300">
                                    Feature deep dive
                                </span>
                                <DialogTitle className="font-display text-xl font-extrabold text-white">
                                    {openFeature.title}
                                </DialogTitle>
                                <DialogDescription className="text-sm leading-relaxed text-slate-300">
                                    {openFeature.detail}
                                </DialogDescription>
                                <div className="flex items-start gap-2.5 rounded-2xl border border-navy-700 bg-navy-900 p-3.5 text-xs text-emerald-300">
                                    <Sparkles className="mt-0.5 size-4 shrink-0" />
                                    <span>{openFeature.tip}</span>
                                </div>
                                <div className="flex gap-3">
                                    <a
                                        href="#live-pos"
                                        onClick={() => setOpenFeature(null)}
                                        className="tactile-btn flex-1 rounded-xl bg-sky-400 py-2.5 text-center text-xs font-bold text-navy-950"
                                    >
                                        Try in live POS
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => setOpenFeature(null)}
                                        className="rounded-xl bg-navy-700 px-4 py-2.5 text-xs font-semibold text-slate-200"
                                    >
                                        Close
                                    </button>
                                </div>
                            </>
                        )}
                    </DialogContent>
                </Dialog>

                {/* Toast */}
                <div
                    role="status"
                    aria-live="polite"
                    className={cn(
                        'pointer-events-none fixed right-5 bottom-5 z-50 transition-all duration-300',
                        toast
                            ? 'translate-y-0 opacity-100'
                            : 'translate-y-24 opacity-0',
                    )}
                >
                    {toast && (
                        <div className="flex items-center gap-3 rounded-2xl border border-sky-400/50 bg-navy-800 px-4 py-3 text-xs font-semibold text-white shadow-2xl">
                            <span className="flex size-6 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-400">
                                <Check className="size-3.5" />
                            </span>
                            {toast}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
