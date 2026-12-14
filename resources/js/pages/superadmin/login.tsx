import { Form, Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    Eye,
    EyeOff,
    KeyRound,
    Lock,
    LogIn,
    Mail,
    Shield,
    ShieldCheck,
    Terminal,
    Zap,
} from 'lucide-react';
import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import SuperadminShell from '@/components/superadmin/superadmin-shell';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { login } from '@/routes';
import { store } from '@/routes/superadmin/login';

type AuditEvent = {
    tag: string;
    tagClass: string;
    msg: string;
    time: string;
};

const initialAuditLogs: AuditEvent[] = [
    {
        tag: 'PRO UPGRADE',
        tagClass: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
        msg: 'Sari-sari ni Aling Rosa (Cebu City) • ₱799/mo',
        time: 'Just now',
    },
    {
        tag: 'SYNC OK',
        tagClass: 'text-sky-400 bg-sky-400/15 border-sky-400/30',
        msg: 'POS Offline Batch Reconciled • 142 txns (Mandaue)',
        time: '18s ago',
    },
    {
        tag: 'SECURITY',
        tagClass: 'text-amber-300 bg-amber-400/15 border-amber-400/30',
        msg: 'Rate-limit check passed • Edge PH-02',
        time: '41s ago',
    },
    {
        tag: 'NEW STORE',
        tagClass: 'text-purple-300 bg-purple-500/15 border-purple-500/30',
        msg: 'Kuya Ben Mini-Mart (Quezon City) • TF-8821-MNL',
        time: '2m ago',
    },
];

const extraEventsPool: Omit<AuditEvent, 'time'>[] = [
    {
        tag: 'PRO UPGRADE',
        tagClass: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
        msg: 'Marites Mini Mart (Lapu-Lapu City) • ₱799/mo',
    },
    {
        tag: 'SYNC OK',
        tagClass: 'text-sky-400 bg-sky-400/15 border-sky-400/30',
        msg: 'GCash Webhook Settled • 89 merchant payouts',
    },
    {
        tag: 'NEW STORE',
        tagClass: 'text-purple-300 bg-purple-500/15 border-purple-500/30',
        msg: 'Jomar Sari-sari Store (Bacolod) • TF-7419-BCD',
    },
    {
        tag: 'SECURITY',
        tagClass: 'text-amber-300 bg-amber-400/15 border-amber-400/30',
        msg: 'SSL Certificate Auto-Renewed • *.tindaflow.ph',
    },
];

const inputClass =
    'w-full rounded-xl border border-slate-700/80 bg-navy-900 py-3 pr-4 pl-10 text-sm text-white placeholder-slate-500 transition-colors focus:border-sky-400 focus:outline-none';

/** Illustrative platform telemetry preview shown beside the superadmin sign-in form. */
function PlatformTelemetryPanel() {
    const [activeStores, setActiveStores] = useState(2484);
    const [pendingVerifications, setPendingVerifications] = useState(14);
    const [auditLogs, setAuditLogs] = useState<AuditEvent[]>(initialAuditLogs);
    const [simIndex, setSimIndex] = useState(0);

    const emitPlatformEvent = () => {
        const next = extraEventsPool[simIndex % extraEventsPool.length];
        setSimIndex((v) => v + 1);
        setAuditLogs((prev) =>
            [{ ...next, time: 'Just now' }, ...prev].slice(0, 6),
        );

        if (next.tag === 'NEW STORE') {
            setActiveStores((v) => v + 1);
        } else if (next.tag === 'PRO UPGRADE') {
            setPendingVerifications((v) => v + 1);
        }
    };

    return (
        <section className="relative flex items-center justify-center bg-gradient-to-br from-[#0A1624] via-navy-900 to-navy-950 p-6 sm:p-10 lg:col-span-7 lg:p-14">
            <div className="w-full max-w-2xl space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 font-mono text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                    <span className="size-2 animate-ping rounded-full bg-emerald-400 motion-reduce:animate-none" />
                    <span>Platform Telemetry • Manila / Cebu Edge</span>
                </div>

                <div>
                    <h2 className="font-display text-3xl leading-[1.12] font-extrabold tracking-tight text-white sm:text-4xl lg:text-[42px]">
                        Platform control,
                        <br />
                        built for scale.
                    </h2>
                    <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
                        Monitor multi-tenant sari-sari stores, Pro subscription
                        billing, offline POS sync queues, and national system
                        uptime across the Philippines.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                    <div className="rounded-2xl border border-slate-800 bg-navy-800/90 p-4">
                        <span className="block text-[11px] font-medium text-slate-400">
                            Active Stores
                        </span>
                        <span className="mt-1.5 block font-display text-xl font-extrabold text-white tabular-nums sm:text-2xl">
                            {activeStores.toLocaleString()}
                        </span>
                        <span className="mt-1 block text-[11px] font-semibold text-emerald-400">
                            +18 today
                        </span>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-navy-800/90 p-4">
                        <span className="block text-[11px] font-medium text-slate-400">
                            Platform GMV
                        </span>
                        <span className="mt-1.5 block font-display text-xl font-extrabold text-sky-400 tabular-nums sm:text-2xl">
                            ₱48.6M
                        </span>
                        <span className="mt-1 block text-[11px] font-medium text-slate-400">
                            Rolling 30d
                        </span>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-navy-800/90 p-4">
                        <span className="block text-[11px] font-medium text-slate-400">
                            API &amp; Sync Uptime
                        </span>
                        <span className="mt-1.5 block font-display text-xl font-extrabold text-emerald-400 tabular-nums sm:text-2xl">
                            99.98%
                        </span>
                        <span className="mt-1 block font-mono text-[11px] text-slate-400">
                            42ms latency
                        </span>
                    </div>

                    <div className="rounded-2xl border border-amber-400/30 bg-navy-800/90 p-4">
                        <span className="block text-[11px] font-medium text-amber-200/80">
                            Verifications
                        </span>
                        <span className="mt-1.5 block font-display text-xl font-extrabold text-amber-400 tabular-nums sm:text-2xl">
                            {pendingVerifications}
                        </span>
                        <span className="mt-1 block text-[11px] font-medium text-amber-200/70">
                            Pro upgrades
                        </span>
                    </div>
                </div>

                <div className="space-y-3.5 rounded-2xl border border-slate-700/80 bg-navy-800/95 p-4 shadow-xl sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                        <div className="flex items-center gap-2">
                            <Terminal className="size-3.5 text-sky-400" />
                            <span className="font-display text-xs font-bold text-white sm:text-sm">
                                Live Audit &amp; System Stream
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={emitPlatformEvent}
                            className="tactile-btn flex items-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-400/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-sky-400 hover:bg-sky-400/25"
                        >
                            <Zap className="size-3" />
                            <span>Simulate Event</span>
                        </button>
                    </div>

                    <div
                        className="custom-scrollbar max-h-[175px] space-y-2 overflow-y-auto pr-1 font-mono text-[11px]"
                        aria-live="polite"
                    >
                        {auditLogs.map((item, idx) => (
                            <div
                                key={`${item.tag}-${item.msg}-${idx}`}
                                className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-800/90 bg-navy-900/95 p-2.5"
                            >
                                <div className="flex min-w-0 items-center gap-2.5">
                                    <span
                                        className={cn(
                                            'shrink-0 rounded border px-2 py-0.5 text-[9px] font-bold',
                                            item.tagClass,
                                        )}
                                    >
                                        {item.tag}
                                    </span>
                                    <span className="truncate text-slate-200">
                                        {item.msg}
                                    </span>
                                </div>
                                <span className="shrink-0 text-[10px] text-slate-500">
                                    {item.time}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-mono text-[11px] text-slate-400">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="inline-flex items-center gap-1 text-slate-300">
                            <Lock className="size-3 text-emerald-400" />
                            TLS 1.3
                        </span>
                        <span>•</span>
                        <span>Hardware Key / 2FA Ready</span>
                        <span>•</span>
                        <span>Sample Telemetry</span>
                    </div>
                    <span className="rounded border border-slate-700 bg-navy-800 px-2 py-0.5 font-bold text-sky-400">
                        Role: SUPER_ADMIN
                    </span>
                </div>
            </div>
        </section>
    );
}

export default function SuperadminLogin() {
    const [showPassword, setShowPassword] = useState(false);
    const [capsOn, setCapsOn] = useState(false);
    const [totpCode, setTotpCode] = useState('');
    const [attemptsLeft, setAttemptsLeft] = useState(5);

    const checkCaps = (e: KeyboardEvent<HTMLInputElement>) =>
        setCapsOn(e.getModifierState('CapsLock'));

    return (
        <>
            <Head title="Superadmin Sign In — TindaFlow Platform Administration" />
            <SuperadminShell
                headerAction={
                    <Link
                        href={login()}
                        className="tactile-btn inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-navy-800 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-slate-200 hover:border-sky-400/40 hover:bg-navy-750"
                    >
                        <ArrowLeft className="size-3 text-slate-400" />
                        <span>Store sign in</span>
                    </Link>
                }
            >
                <main className="grid flex-1 lg:grid-cols-12">
                    <section className="arch-grid relative flex items-center justify-center border-b border-slate-800/80 p-5 sm:p-8 lg:col-span-5 lg:border-r lg:border-b-0 lg:p-10">
                        <div
                            aria-hidden
                            className="pointer-events-none absolute top-0 left-0 size-72 rounded-full bg-sky-400/10 blur-3xl"
                        />

                        <div className="relative z-10 w-full max-w-md rounded-3xl border border-slate-700/80 bg-navy-800/95 p-6 shadow-2xl sm:p-8">
                            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-sky-400 uppercase">
                                <ShieldCheck className="size-3" />
                                <span>Restricted Administration</span>
                            </div>

                            <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                                Superadmin sign in
                            </h1>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-400 sm:text-sm">
                                Use an approved superadmin account to access
                                TindaFlow platform administration.
                            </p>

                            <Form
                                {...store.form()}
                                resetOnSuccess={['password']}
                                onError={(errors) => {
                                    const msg = String(
                                        errors.email ?? '',
                                    ).toLowerCase();
                                    if (msg.includes('too many')) {
                                        setAttemptsLeft(0);
                                    } else {
                                        setAttemptsLeft((prev) =>
                                            Math.max(1, prev - 1),
                                        );
                                    }
                                }}
                                className="mt-5 space-y-4"
                            >
                                {({ processing, errors }) => (
                                    <div
                                        className={cn(
                                            'space-y-4',
                                            (errors.email || errors.password) &&
                                                'animate-shake motion-reduce:animate-none',
                                        )}
                                    >
                                        <div>
                                            <label
                                                htmlFor="email"
                                                className="mb-1.5 block text-xs font-semibold text-slate-200"
                                            >
                                                Email address
                                            </label>
                                            <div className="relative">
                                                <Mail className="absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-slate-400" />
                                                <input
                                                    id="email"
                                                    name="email"
                                                    type="email"
                                                    required
                                                    autoFocus
                                                    autoComplete="username"
                                                    placeholder="admin@tindaflow.ph"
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
                                                    className="block text-xs font-semibold text-slate-200"
                                                >
                                                    Password
                                                </label>
                                                {capsOn && (
                                                    <span className="rounded border border-amber-400/30 bg-amber-400/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-400">
                                                        CAPS LOCK
                                                    </span>
                                                )}
                                            </div>
                                            <div className="relative">
                                                <Lock className="absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-slate-400" />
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
                                                        'pr-10',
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
                                                    className="absolute top-1/2 right-3 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
                                                >
                                                    {showPassword ? (
                                                        <EyeOff className="size-3.5" />
                                                    ) : (
                                                        <Eye className="size-3.5" />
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

                                        <div className="space-y-2.5 rounded-2xl border border-slate-800 bg-navy-900/90 p-3.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <label
                                                    htmlFor="sa-2fa-code"
                                                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-200"
                                                >
                                                    <KeyRound className="size-3 text-sky-400" />
                                                    <span>
                                                        Authenticator 2FA Code
                                                    </span>
                                                </label>
                                                <span className="rounded border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
                                                    TOTP / Hardware Key
                                                </span>
                                            </div>
                                            <input
                                                id="sa-2fa-code"
                                                type="text"
                                                maxLength={6}
                                                inputMode="numeric"
                                                value={totpCode}
                                                onChange={(e) =>
                                                    setTotpCode(
                                                        e.target.value.replace(
                                                            /\D/g,
                                                            '',
                                                        ),
                                                    )
                                                }
                                                placeholder="Optional 6-digit code"
                                                className="w-full rounded-xl border border-slate-700/80 bg-navy-850 px-3.5 py-2.5 font-mono text-sm tracking-[0.28em] text-white tabular-nums placeholder:font-sans placeholder:text-xs placeholder:tracking-normal placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                                            />
                                        </div>

                                        <div className="flex items-center justify-between pt-0.5">
                                            <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
                                                <input
                                                    type="checkbox"
                                                    name="remember"
                                                    value="1"
                                                    className="size-4 cursor-pointer rounded border-slate-700 bg-navy-900 accent-sky-400"
                                                />
                                                <span className="text-xs font-medium text-slate-300">
                                                    Remember this trusted
                                                    workstation
                                                </span>
                                            </label>
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={processing}
                                            data-test="superadmin-login-button"
                                            className="tactile-btn flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#67C3F3] to-sky-400 py-3.5 font-display text-sm font-extrabold text-navy-950 shadow-lg shadow-sky-400/25 hover:brightness-105 disabled:opacity-60"
                                        >
                                            {processing ? (
                                                <>
                                                    <Spinner className="size-4 text-navy-950" />
                                                    <span>
                                                        Verifying clearance...
                                                    </span>
                                                </>
                                            ) : (
                                                <>
                                                    <LogIn className="size-4" />
                                                    <span>
                                                        Sign in securely
                                                    </span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                )}
                            </Form>

                            <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-4 text-[11px] text-slate-400">
                                <div className="flex items-center gap-2">
                                    <Shield className="size-3.5 shrink-0 text-sky-400" />
                                    <span>
                                        Restricted access. Sign-in attempts are
                                        rate-limited.
                                    </span>
                                </div>
                                <span
                                    className={cn(
                                        'shrink-0 rounded border border-slate-800 bg-navy-900 px-2 py-0.5 font-mono text-[10px] tabular-nums',
                                        attemptsLeft === 0
                                            ? 'border-rose-500/40 text-rose-400'
                                            : 'text-slate-300',
                                    )}
                                >
                                    {attemptsLeft}/5 left
                                </span>
                            </div>
                        </div>
                    </section>

                    <PlatformTelemetryPanel />
                </main>
            </SuperadminShell>
        </>
    );
}
