import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Bell,
    BookOpen,
    Check,
    Eye,
    EyeOff,
    Lock,
    Mail,
    MapPin,
    Phone,
    QrCode,
    Rocket,
    Store,
    User,
} from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { home, login } from '@/routes';
import { store } from '@/routes/register';

type Plan = 'starter' | 'pro';
type Billing = 'monthly' | 'annual';

const steps = [
    'Owner info',
    'Store profile',
    'Starter paninda',
    'Plan & launch',
];

const businessTypes = [
    {
        id: 'sari_sari',
        title: 'Sari-sari Store',
        text: 'Neighborhood essentials, sachets & tingi retail',
    },
    {
        id: 'mini_mart',
        title: 'Mini-Mart / Grocery',
        text: 'High-volume retail & barcode scanning',
    },
    {
        id: 'karinderya',
        title: 'Karinderya / Food Stall',
        text: 'Daily ulam, beverages & quick counter orders',
    },
    {
        id: 'eload',
        title: 'E-Loading & Bills Bayad',
        text: 'GCash cash-in/out & telco load promos',
    },
];

const packs = [
    {
        id: 'beverages',
        title: 'Beverages & softdrinks',
        text: 'Coke Mismo, Cobra, Kopiko, mineral water',
        count: 18,
    },
    {
        id: 'canned',
        title: 'Canned goods & noodles',
        text: 'Pancit Canton, corned beef, sardines',
        count: 24,
    },
    {
        id: 'snacks',
        title: 'Snacks, biscuits & candies',
        text: 'Piattos, SkyFlakes, Maxx & chichirya',
        count: 20,
    },
    {
        id: 'eload',
        title: 'E-load & digital services',
        text: 'Smart, Globe, TNT, GCash fee templates',
        count: 12,
    },
];

// Which form fields belong to which step, so server errors can jump back to the right one.
const stepFields: Record<number, string[]> = {
    0: ['name', 'email', 'mobile', 'password', 'password_confirmation'],
    1: ['store_name', 'business_type', 'location', 'gcash_number'],
    2: ['starter_packs', 'utang_enabled', 'low_stock_alerts'],
    3: ['plan', 'billing_cycle'],
};

const inputClass =
    'w-full rounded-xl border border-navy-700 bg-navy-900 py-3 pr-4 pl-10 text-sm text-white placeholder-slate-500 transition-colors focus:border-sky-400 focus:outline-none';

/** Reduce what someone typed to the 10 digits after +63, or '' if it is not a PH mobile. */
function phDigits(value: string): string {
    let digits = value.replace(/\D/g, '');

    if (digits.startsWith('63')) {
        digits = digits.slice(2);
    } else if (digits.startsWith('0')) {
        digits = digits.slice(1);
    }

    return /^9\d{9}$/.test(digits) ? digits : '';
}

function formatMobile(value: string): string {
    const d = value.replace(/\D/g, '').replace(/^0/, '').slice(0, 10);

    return [d.slice(0, 3), d.slice(3, 6), d.slice(6, 10)]
        .filter(Boolean)
        .join(' ');
}

function Field({
    id,
    label,
    icon: Icon,
    error,
    hint,
    children,
}: {
    id: string;
    label: string;
    icon: typeof User;
    error?: string;
    hint?: string;
    children: ReactNode;
}) {
    return (
        <div>
            <label
                htmlFor={id}
                className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
                {label}
            </label>
            <div className="relative">
                <Icon className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                {children}
            </div>
            {hint && !error && (
                <p className="mt-1 text-[11px] text-slate-500">{hint}</p>
            )}
            {error && (
                <p role="alert" className="mt-1 text-xs text-rose-400">
                    {error}
                </p>
            )}
        </div>
    );
}

function Toggle({
    checked,
    onChange,
    icon: Icon,
    title,
    text,
}: {
    checked: boolean;
    onChange: (v: boolean) => void;
    icon: typeof User;
    title: string;
    text: string;
}) {
    return (
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-navy-700 bg-navy-900 p-3.5">
            <span className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-400/15 text-sky-400">
                    <Icon className="size-4" />
                </span>
                <span>
                    <span className="block text-sm font-bold text-white">
                        {title}
                    </span>
                    <span className="block text-xs text-slate-400">{text}</span>
                </span>
            </span>
            <input
                type="checkbox"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                className="peer sr-only"
            />
            <span className="relative h-5 w-9 shrink-0 rounded-full bg-navy-700 transition-colors peer-checked:bg-emerald-500 peer-focus-visible:outline-2 peer-focus-visible:outline-sky-400 after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-4" />
        </label>
    );
}

export default function Register() {
    const [step, setStep] = useState(0);
    const [showPassword, setShowPassword] = useState(false);
    const [local, setLocal] = useState<Record<string, string>>({});

    const form = useForm({
        name: '',
        email: '',
        mobile: '',
        password: '',
        password_confirmation: '',
        store_name: '',
        business_type: 'sari_sari',
        location: '',
        gcash_number: '',
        starter_packs: ['beverages', 'canned', 'snacks'] as string[],
        utang_enabled: true,
        low_stock_alerts: true,
        plan: 'pro' as Plan,
        billing_cycle: 'monthly' as Billing,
    });

    const errors: Record<string, string | undefined> = {
        ...form.errors,
        ...local,
    };
    const itemCount = packs
        .filter((p) => form.data.starter_packs.includes(p.id))
        .reduce((n, p) => n + p.count, 0);
    const businessLabel = businessTypes.find(
        (b) => b.id === form.data.business_type,
    )?.title;

    const validate = (target: number): Record<string, string> => {
        const d = form.data;
        const e: Record<string, string> = {};

        if (target === 0) {
            if (!d.name.trim()) e.name = 'Please enter your full name.';
            if (!/^\S+@\S+\.\S+$/.test(d.email))
                e.email = 'Enter a valid email address.';
            if (!phDigits(d.mobile))
                e.mobile =
                    'Enter a Philippine mobile number, e.g. 917 123 4567.';
            if (d.password.length < 8)
                e.password = 'Use at least 8 characters.';
            if (d.password !== d.password_confirmation)
                e.password_confirmation = 'Passwords do not match.';
        }

        if (target === 1) {
            if (!d.store_name.trim())
                e.store_name = 'Give your tindahan a name.';
            if (d.gcash_number.trim() && !phDigits(d.gcash_number))
                e.gcash_number = 'Enter a valid GCash number.';
        }

        return e;
    };

    const next = () => {
        const e = validate(step);

        setLocal(e);

        if (Object.keys(e).length === 0) {
            form.clearErrors();
            setStep((s) => Math.min(3, s + 1));
        }
    };

    const submit = () => {
        form.post(store.url(), {
            onError: (errs) => {
                const first = [0, 1, 2, 3].find((i) =>
                    stepFields[i].some((f) => f in errs),
                );

                if (first !== undefined) {
                    setStep(first);
                }
            },
            onFinish: () => form.reset('password', 'password_confirmation'),
        });
    };

    const togglePack = (id: string) =>
        form.setData(
            'starter_packs',
            form.data.starter_packs.includes(id)
                ? form.data.starter_packs.filter((p) => p !== id)
                : [...form.data.starter_packs, id],
        );

    const pro = form.data.plan === 'pro';
    const annual = form.data.billing_cycle === 'annual';

    return (
        <>
            <Head title="Create your store" />
            <div className="min-h-screen bg-navy-900 font-landing text-slate-200 antialiased">
                <div
                    aria-hidden
                    className="bg-grid-pattern pointer-events-none fixed inset-0"
                />
                <div className="relative mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
                    <header className="mb-8 flex items-center justify-between">
                        <Link
                            href={home()}
                            className="flex items-center gap-2.5"
                        >
                            <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600">
                                <Store className="size-4 stroke-[2.4] text-navy-950" />
                            </span>
                            <span className="font-display text-lg font-extrabold text-white">
                                Tinda<span className="text-sky-400">Flow</span>
                            </span>
                        </Link>
                        <p className="text-sm text-slate-400">
                            Already have an account?{' '}
                            <Link
                                href={login()}
                                className="font-semibold text-sky-400 hover:text-sky-300"
                            >
                                Log in
                            </Link>
                        </p>
                    </header>

                    <div className="grid gap-8 lg:grid-cols-12">
                        <div className="lg:col-span-7">
                            {/* Stepper */}
                            <ol
                                className="mb-6 flex items-center justify-between gap-2"
                                aria-label="Progress"
                            >
                                {steps.map((label, i) => (
                                    <li
                                        key={label}
                                        className="flex flex-1 flex-col items-center gap-1.5 text-center"
                                        aria-current={
                                            i === step ? 'step' : undefined
                                        }
                                    >
                                        <span
                                            className={cn(
                                                'flex size-8 items-center justify-center rounded-full font-display text-xs font-extrabold transition-all',
                                                i < step &&
                                                    'bg-emerald-400 text-navy-950',
                                                i === step &&
                                                    'bg-sky-400 text-navy-950 ring-4 ring-sky-400/20',
                                                i > step &&
                                                    'border border-navy-600 bg-navy-700 text-slate-400',
                                            )}
                                        >
                                            {i < step ? (
                                                <Check className="size-4" />
                                            ) : (
                                                i + 1
                                            )}
                                        </span>
                                        <span
                                            className={cn(
                                                'text-[11px]',
                                                i === step
                                                    ? 'font-bold text-white'
                                                    : 'font-medium text-slate-400',
                                            )}
                                        >
                                            {label}
                                        </span>
                                    </li>
                                ))}
                            </ol>

                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();

                                    if (step === 3) {
                                        submit();
                                    } else {
                                        next();
                                    }
                                }}
                                noValidate
                                className="space-y-5 rounded-3xl border border-navy-700 bg-navy-800 p-6 shadow-2xl sm:p-8"
                            >
                                <span className="inline-flex rounded-full bg-sky-400/15 px-2.5 py-1 text-[11px] font-bold tracking-wider text-sky-400 uppercase">
                                    Step {step + 1} of 4 • {steps[step]}
                                </span>

                                {step === 0 && (
                                    <>
                                        <div>
                                            <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                                                Kumusta, Ka-Tinda! Let&apos;s
                                                set up your account
                                            </h1>
                                            <p className="mt-1 text-sm text-slate-400">
                                                Takes about a minute. No credit
                                                card required.
                                            </p>
                                        </div>
                                        <Field
                                            id="name"
                                            label="Owner full name *"
                                            icon={User}
                                            error={errors.name}
                                        >
                                            <input
                                                id="name"
                                                autoFocus
                                                autoComplete="name"
                                                value={form.data.name}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'name',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="e.g. Ate Marites Santos"
                                                className={inputClass}
                                            />
                                        </Field>
                                        <Field
                                            id="email"
                                            label="Email address *"
                                            icon={Mail}
                                            error={errors.email}
                                            hint="You will use this to log in."
                                        >
                                            <input
                                                id="email"
                                                type="email"
                                                autoComplete="email"
                                                value={form.data.email}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'email',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="you@email.com"
                                                className={inputClass}
                                            />
                                        </Field>
                                        <Field
                                            id="mobile"
                                            label="Philippine mobile number *"
                                            icon={Phone}
                                            error={errors.mobile}
                                        >
                                            <input
                                                id="mobile"
                                                type="tel"
                                                inputMode="tel"
                                                autoComplete="tel-national"
                                                value={form.data.mobile}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'mobile',
                                                        formatMobile(
                                                            e.target.value,
                                                        ),
                                                    )
                                                }
                                                placeholder="917 123 4567"
                                                className={cn(
                                                    inputClass,
                                                    'tabular-nums',
                                                )}
                                            />
                                        </Field>
                                        <div className="grid gap-5 sm:grid-cols-2">
                                            <Field
                                                id="password"
                                                label="Password *"
                                                icon={Lock}
                                                error={errors.password}
                                                hint="At least 8 characters."
                                            >
                                                <input
                                                    id="password"
                                                    type={
                                                        showPassword
                                                            ? 'text'
                                                            : 'password'
                                                    }
                                                    autoComplete="new-password"
                                                    value={form.data.password}
                                                    onChange={(e) =>
                                                        form.setData(
                                                            'password',
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder="Password"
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
                                                    className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-white"
                                                >
                                                    {showPassword ? (
                                                        <EyeOff className="size-4" />
                                                    ) : (
                                                        <Eye className="size-4" />
                                                    )}
                                                </button>
                                            </Field>
                                            <Field
                                                id="password_confirmation"
                                                label="Confirm password *"
                                                icon={Lock}
                                                error={
                                                    errors.password_confirmation
                                                }
                                            >
                                                <input
                                                    id="password_confirmation"
                                                    type={
                                                        showPassword
                                                            ? 'text'
                                                            : 'password'
                                                    }
                                                    autoComplete="new-password"
                                                    value={
                                                        form.data
                                                            .password_confirmation
                                                    }
                                                    onChange={(e) =>
                                                        form.setData(
                                                            'password_confirmation',
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder="Repeat password"
                                                    className={inputClass}
                                                />
                                            </Field>
                                        </div>
                                    </>
                                )}

                                {step === 1 && (
                                    <>
                                        <div>
                                            <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                                                Tell us about your tindahan
                                            </h2>
                                            <p className="mt-1 text-sm text-slate-400">
                                                Your store preview updates as
                                                you type.
                                            </p>
                                        </div>
                                        <Field
                                            id="store_name"
                                            label="Store / business name *"
                                            icon={Store}
                                            error={errors.store_name}
                                        >
                                            <input
                                                id="store_name"
                                                autoFocus
                                                value={form.data.store_name}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'store_name',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="e.g. Marites Sari-Sari & Mini Mart"
                                                className={cn(
                                                    inputClass,
                                                    'font-semibold',
                                                )}
                                            />
                                        </Field>
                                        <fieldset>
                                            <legend className="mb-2 text-xs font-semibold text-slate-300">
                                                Business type *
                                            </legend>
                                            <div
                                                className="grid gap-3 sm:grid-cols-2"
                                                role="radiogroup"
                                            >
                                                {businessTypes.map((b) => (
                                                    <button
                                                        key={b.id}
                                                        type="button"
                                                        role="radio"
                                                        aria-checked={
                                                            form.data
                                                                .business_type ===
                                                            b.id
                                                        }
                                                        onClick={() =>
                                                            form.setData(
                                                                'business_type',
                                                                b.id,
                                                            )
                                                        }
                                                        className={cn(
                                                            'tactile-btn rounded-2xl border p-3.5 text-left',
                                                            form.data
                                                                .business_type ===
                                                                b.id
                                                                ? 'border-2 border-sky-400 bg-sky-400/15'
                                                                : 'border-navy-700 bg-navy-900 hover:bg-navy-850',
                                                        )}
                                                    >
                                                        <span className="block text-sm font-bold text-white">
                                                            {b.title}
                                                        </span>
                                                        <span className="mt-0.5 block text-xs text-slate-400">
                                                            {b.text}
                                                        </span>
                                                    </button>
                                                ))}
                                            </div>
                                            {errors.business_type && (
                                                <p
                                                    role="alert"
                                                    className="mt-1 text-xs text-rose-400"
                                                >
                                                    {errors.business_type}
                                                </p>
                                            )}
                                        </fieldset>
                                        <div className="grid gap-5 sm:grid-cols-2">
                                            <Field
                                                id="location"
                                                label="Barangay / city"
                                                icon={MapPin}
                                                error={errors.location}
                                            >
                                                <input
                                                    id="location"
                                                    autoComplete="address-level2"
                                                    value={form.data.location}
                                                    onChange={(e) =>
                                                        form.setData(
                                                            'location',
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder="e.g. Brgy. Banilad, Mandaue City"
                                                    className={cn(
                                                        inputClass,
                                                        'text-xs',
                                                    )}
                                                />
                                            </Field>
                                            <Field
                                                id="gcash_number"
                                                label="GCash number (optional)"
                                                icon={QrCode}
                                                error={errors.gcash_number}
                                            >
                                                <input
                                                    id="gcash_number"
                                                    type="tel"
                                                    inputMode="tel"
                                                    value={
                                                        form.data.gcash_number
                                                    }
                                                    onChange={(e) =>
                                                        form.setData(
                                                            'gcash_number',
                                                            formatMobile(
                                                                e.target.value,
                                                            ),
                                                        )
                                                    }
                                                    placeholder="917 123 4567"
                                                    className={cn(
                                                        inputClass,
                                                        'text-xs tabular-nums',
                                                    )}
                                                />
                                            </Field>
                                        </div>
                                    </>
                                )}

                                {step === 2 && (
                                    <>
                                        <div>
                                            <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                                                Pick your starter paninda
                                            </h2>
                                            <p className="mt-1 text-sm text-slate-400">
                                                Choose the ready-made Philippine
                                                retail packs you want for your
                                                store.
                                            </p>
                                        </div>
                                        <div className="space-y-3">
                                            {packs.map((p) => {
                                                const on =
                                                    form.data.starter_packs.includes(
                                                        p.id,
                                                    );

                                                return (
                                                    <label
                                                        key={p.id}
                                                        className={cn(
                                                            'flex cursor-pointer items-center justify-between gap-3 rounded-2xl border bg-navy-900 p-3.5 hover:bg-navy-850',
                                                            on
                                                                ? 'border-sky-400/50'
                                                                : 'border-navy-700',
                                                        )}
                                                    >
                                                        <span>
                                                            <span className="block text-sm font-bold text-white">
                                                                {p.title}
                                                            </span>
                                                            <span className="block text-xs text-slate-400">
                                                                {p.text}
                                                            </span>
                                                        </span>
                                                        <span className="flex items-center gap-3">
                                                            <span className="text-xs font-semibold text-sky-300">
                                                                +{p.count}
                                                            </span>
                                                            <input
                                                                type="checkbox"
                                                                checked={on}
                                                                onChange={() =>
                                                                    togglePack(
                                                                        p.id,
                                                                    )
                                                                }
                                                                className="size-4 rounded border-navy-600 bg-navy-900 accent-sky-400"
                                                            />
                                                        </span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                        <p className="text-xs text-slate-400">
                                            <strong className="text-sky-300">
                                                {itemCount}
                                            </strong>{' '}
                                            starter items selected. Your choices
                                            are saved with your store; they load
                                            into your catalog as product
                                            management rolls out.
                                        </p>
                                        <div className="space-y-3">
                                            <Toggle
                                                checked={
                                                    form.data.utang_enabled
                                                }
                                                onChange={(v) =>
                                                    form.setData(
                                                        'utang_enabled',
                                                        v,
                                                    )
                                                }
                                                icon={BookOpen}
                                                title="Utang / suki credit ledger"
                                                text="Track suki balances and reminders"
                                            />
                                            <Toggle
                                                checked={
                                                    form.data.low_stock_alerts
                                                }
                                                onChange={(v) =>
                                                    form.setData(
                                                        'low_stock_alerts',
                                                        v,
                                                    )
                                                }
                                                icon={Bell}
                                                title="Low-stock alerts"
                                                text="Notify when items run low"
                                            />
                                        </div>
                                    </>
                                )}

                                {step === 3 && (
                                    <>
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div>
                                                <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                                                    Choose your plan & launch
                                                </h2>
                                                <p className="mt-1 text-sm text-slate-400">
                                                    You can change plans later.
                                                </p>
                                            </div>
                                            <div
                                                className="inline-flex gap-1 rounded-xl border border-navy-700 bg-navy-900 p-1"
                                                role="group"
                                                aria-label="Billing period"
                                            >
                                                {(
                                                    [
                                                        'monthly',
                                                        'annual',
                                                    ] as const
                                                ).map((c) => (
                                                    <button
                                                        key={c}
                                                        type="button"
                                                        aria-pressed={
                                                            form.data
                                                                .billing_cycle ===
                                                            c
                                                        }
                                                        onClick={() =>
                                                            form.setData(
                                                                'billing_cycle',
                                                                c,
                                                            )
                                                        }
                                                        className={cn(
                                                            'rounded-lg px-3 py-1.5 text-xs capitalize',
                                                            form.data
                                                                .billing_cycle ===
                                                                c
                                                                ? 'bg-sky-400 font-bold text-navy-950'
                                                                : 'font-semibold text-slate-300 hover:text-white',
                                                        )}
                                                    >
                                                        {c}
                                                        {c === 'annual' && (
                                                            <span className="ml-1 text-emerald-300">
                                                                -20%
                                                            </span>
                                                        )}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div
                                            className="grid gap-4 sm:grid-cols-2"
                                            role="radiogroup"
                                            aria-label="Plan"
                                        >
                                            <button
                                                type="button"
                                                role="radio"
                                                aria-checked={!pro}
                                                onClick={() =>
                                                    form.setData(
                                                        'plan',
                                                        'starter',
                                                    )
                                                }
                                                className={cn(
                                                    'tactile-btn flex flex-col justify-between rounded-2xl bg-navy-900 p-5 text-left',
                                                    !pro
                                                        ? 'border-2 border-sky-400'
                                                        : 'border border-navy-700',
                                                )}
                                            >
                                                <span>
                                                    <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                                                        Starter
                                                    </span>
                                                    <span className="mt-2 block font-display text-3xl font-extrabold text-white">
                                                        ₱0{' '}
                                                        <span className="text-sm font-medium text-slate-400">
                                                            / month
                                                        </span>
                                                    </span>
                                                    <span className="mt-2 block text-xs text-slate-400">
                                                        Free forever for solo
                                                        tindahan owners.
                                                    </span>
                                                    <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                                                        <li>
                                                            • Up to 50 products
                                                        </li>
                                                        <li>
                                                            • Fast POS & cash
                                                            sales
                                                        </li>
                                                        <li>
                                                            • Basic utang
                                                            tracker
                                                        </li>
                                                    </ul>
                                                </span>
                                                <span
                                                    className={cn(
                                                        'mt-4 text-xs',
                                                        !pro
                                                            ? 'font-bold text-sky-400'
                                                            : 'text-slate-400',
                                                    )}
                                                >
                                                    {!pro
                                                        ? 'Selected plan'
                                                        : 'Click to select'}
                                                </span>
                                            </button>
                                            <button
                                                type="button"
                                                role="radio"
                                                aria-checked={pro}
                                                onClick={() =>
                                                    form.setData('plan', 'pro')
                                                }
                                                className={cn(
                                                    'tactile-btn flex flex-col justify-between rounded-2xl bg-gradient-to-b from-navy-850 to-navy-900 p-5 text-left',
                                                    pro
                                                        ? 'border-2 border-sky-400'
                                                        : 'border border-navy-700',
                                                )}
                                            >
                                                <span>
                                                    <span className="flex items-center justify-between">
                                                        <span className="text-xs font-bold tracking-wider text-sky-400 uppercase">
                                                            Pro Tindahan
                                                        </span>
                                                        <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                                                            14-day free trial
                                                        </span>
                                                    </span>
                                                    <span className="mt-2 block font-display text-3xl font-extrabold text-white">
                                                        ₱{annual ? 639 : 799}{' '}
                                                        <span className="text-sm font-medium text-slate-400">
                                                            / month after trial
                                                        </span>
                                                    </span>
                                                    <span className="mt-2 block text-xs text-slate-400">
                                                        {annual
                                                            ? 'Billed ₱7,668/yr after trial • Save ₱1,920/yr'
                                                            : 'Less than ₱27 a day'}
                                                    </span>
                                                    <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                                                        <li>
                                                            • Unlimited products
                                                            & barcode scan
                                                        </li>
                                                        <li>
                                                            • GCash & Maya
                                                            payment tracking
                                                        </li>
                                                        <li>
                                                            • Low-stock alerts &
                                                            kita analytics
                                                        </li>
                                                        <li>
                                                            • Staff logins + SMS
                                                            utang reminders
                                                        </li>
                                                    </ul>
                                                </span>
                                                <span
                                                    className={cn(
                                                        'mt-4 text-xs',
                                                        pro
                                                            ? 'font-bold text-sky-400'
                                                            : 'text-slate-400',
                                                    )}
                                                >
                                                    {pro
                                                        ? 'Selected plan'
                                                        : 'Click to select'}
                                                </span>
                                            </button>
                                        </div>
                                        {(errors.plan ||
                                            errors.billing_cycle) && (
                                            <p
                                                role="alert"
                                                className="text-xs text-rose-400"
                                            >
                                                {errors.plan ??
                                                    errors.billing_cycle}
                                            </p>
                                        )}
                                        <p className="text-xs text-slate-400">
                                            Due today: ₱0.00. Billing is not set
                                            up yet, so nothing is charged.
                                        </p>
                                    </>
                                )}

                                <div className="flex items-center justify-between gap-3 pt-2">
                                    {step > 0 ? (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setStep((s) => s - 1)
                                            }
                                            className="tactile-btn flex items-center gap-1.5 rounded-xl border border-navy-600 bg-navy-700 px-4 py-3 text-sm font-semibold text-white hover:bg-navy-600"
                                        >
                                            <ArrowLeft className="size-4" />{' '}
                                            Back
                                        </button>
                                    ) : (
                                        <span />
                                    )}
                                    <button
                                        type="submit"
                                        disabled={form.processing}
                                        className="tactile-btn flex items-center gap-2 rounded-xl bg-sky-400 px-6 py-3 font-display text-sm font-extrabold text-navy-950 shadow-lg shadow-sky-500/20 hover:bg-sky-300 disabled:opacity-60"
                                    >
                                        {step === 3 ? (
                                            <>
                                                <Rocket className="size-4" />
                                                {form.processing
                                                    ? 'Setting up your tindahan...'
                                                    : 'Launch my tindahan'}
                                            </>
                                        ) : (
                                            <>
                                                Next: {steps[step + 1]}{' '}
                                                <ArrowRight className="size-4" />
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>

                        {/* Live preview */}
                        <aside
                            className="hidden lg:col-span-5 lg:block"
                            aria-label="Store preview"
                        >
                            <div className="sticky top-6 space-y-4">
                                <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                                    Live store preview
                                </p>
                                <div className="rounded-3xl border border-navy-600/80 bg-navy-800/90 p-5 shadow-2xl backdrop-blur-xl">
                                    <div className="mb-4 flex items-center justify-between">
                                        <span className="rounded-full bg-sky-400/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-300">
                                            {pro
                                                ? 'Pro trial'
                                                : 'Starter (free)'}
                                        </span>
                                        <span className="text-[11px] font-bold text-emerald-400">
                                            ● Preview
                                        </span>
                                    </div>
                                    <h3 className="font-display text-lg font-extrabold break-words text-white">
                                        {form.data.store_name ||
                                            'Your tindahan'}
                                    </h3>
                                    <p className="mt-0.5 text-xs text-slate-400">
                                        Owner: {form.data.name || '—'}
                                        {form.data.location &&
                                            ` • ${form.data.location}`}
                                    </p>
                                    <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold">
                                        <span className="rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1 text-slate-200">
                                            {businessLabel}
                                        </span>
                                        {phDigits(form.data.gcash_number) && (
                                            <span className="rounded-lg border border-blue-400/30 bg-blue-500/10 px-2.5 py-1 text-blue-300">
                                                GCash QR ready
                                            </span>
                                        )}
                                        {form.data.utang_enabled && (
                                            <span className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-amber-300">
                                                Utang ledger on
                                            </span>
                                        )}
                                        {form.data.low_stock_alerts && (
                                            <span className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-emerald-300">
                                                Low-stock alerts
                                            </span>
                                        )}
                                    </div>
                                    <div className="mt-4 rounded-xl border border-navy-700 bg-navy-900 p-3.5">
                                        <p className="text-[11px] text-slate-400">
                                            Starter paninda selected
                                        </p>
                                        <p className="font-display text-xl font-extrabold text-sky-400">
                                            {itemCount} items
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </aside>
                    </div>
                </div>
            </div>
        </>
    );
}
