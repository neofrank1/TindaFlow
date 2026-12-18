import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import StoreNav from '@/components/dashboard/store-nav';
import TakePayment from '@/components/dashboard/take-payment';
import { peso } from '@/components/dashboard/types';
import type { CustomerRow, OrderRow } from '@/components/dashboard/types';
import StoreShell from '@/layouts/store-shell';

type Customer = CustomerRow & { notes: string | null };
type Props = {
    customer: Customer;
    orders: Omit<OrderRow, 'customer' | 'number' | 'payment'>[];
    payments: {
        id: number;
        orderId: number;
        method: string;
        time: string | null;
        amountCents: number;
    }[];
    ordersPage: number;
    ordersLastPage: number;
    paymentsPage: number;
    paymentsLastPage: number;
};

const card = 'rounded-2xl border border-slate-700/30 bg-navy-800 p-5';
const field =
    'mt-1.5 w-full rounded-xl border border-slate-700 bg-navy-900 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none';
const button =
    'rounded-xl border border-slate-600 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-navy-900';

function Profile({ customer }: { customer: Customer }) {
    const [editing, setEditing] = useState(false);
    const form = useForm({
        name: customer.name,
        phone: customer.phone ?? '',
        notes: customer.notes ?? '',
    });
    const save = (event: FormEvent) => {
        event.preventDefault();
        form.patch(`/customers/${customer.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setEditing(false);
                toast.success('Suki details saved.');
            },
        });
    };

    if (editing) {
        return (
            <form
                onSubmit={save}
                className={card + ' grid gap-4 text-xs sm:grid-cols-2'}
            >
                <label>
                    Name
                    <input
                        className={field}
                        required
                        maxLength={255}
                        value={form.data.name}
                        onChange={(e) => form.setData('name', e.target.value)}
                    />
                    <span className="text-rose-300">{form.errors.name}</span>
                </label>
                <label>
                    Phone
                    <input
                        className={field}
                        type="tel"
                        maxLength={255}
                        value={form.data.phone}
                        onChange={(e) => form.setData('phone', e.target.value)}
                    />
                    <span className="text-rose-300">{form.errors.phone}</span>
                </label>
                <label className="sm:col-span-2">
                    Notes
                    <textarea
                        className={field}
                        rows={3}
                        maxLength={5000}
                        value={form.data.notes}
                        onChange={(e) => form.setData('notes', e.target.value)}
                    />
                    <span className="text-rose-300">{form.errors.notes}</span>
                </label>
                <div className="flex gap-2">
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="rounded-xl bg-sky-400 px-4 py-2 font-bold text-navy-950 disabled:opacity-60"
                    >
                        Save changes
                    </button>
                    <button
                        type="button"
                        className={button}
                        disabled={form.processing}
                        onClick={() => setEditing(false)}
                    >
                        Cancel
                    </button>
                </div>
            </form>
        );
    }

    return (
        <section
            className={
                card + ' flex flex-wrap items-center justify-between gap-4'
            }
        >
            <div className="min-w-0 flex-1 basis-60 break-words">
                <h1 className="font-display text-xl font-bold">
                    {customer.name}
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                    {customer.phone || 'No phone number'}
                </p>
                {customer.notes && (
                    <p className="mt-3 text-sm whitespace-pre-wrap text-slate-300">
                        {customer.notes}
                    </p>
                )}
                <button
                    type="button"
                    className="mt-3 text-xs font-bold text-sky-400 hover:underline"
                    onClick={() => {
                        form.setData({
                            name: customer.name,
                            phone: customer.phone ?? '',
                            notes: customer.notes ?? '',
                        });
                        form.clearErrors();
                        setEditing(true);
                    }}
                >
                    Edit details
                </button>
            </div>
            <div>
                <p className="text-xs text-slate-400">Outstanding balance</p>
                <p className="my-2 font-mono text-2xl font-bold text-amber-200">
                    {peso(customer.balanceCents)}
                </p>
                {customer.balanceCents > 0 && (
                    <TakePayment customer={customer} />
                )}
            </div>
        </section>
    );
}

function Pager({
    page,
    last,
    href,
}: {
    page: number;
    last: number;
    href: (n: number) => string;
}) {
    if (last <= 1) return null;
    return (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs">
            {page > 1 && (
                <Link preserveScroll className={button} href={href(page - 1)}>
                    Newer
                </Link>
            )}
            <span className="mx-auto text-slate-400">
                Page {page} of {last}
            </span>
            {page < last && (
                <Link preserveScroll className={button} href={href(page + 1)}>
                    Older
                </Link>
            )}
        </div>
    );
}

export default function CustomerPage({
    customer,
    orders,
    payments,
    ordersPage,
    ordersLastPage,
    paymentsPage,
    paymentsLastPage,
}: Props) {
    const url = (o: number, p: number) =>
        `/customers/${customer.id}?orders_page=${o}&payments_page=${p}`;
    return (
        <>
            <Head title={customer.name} />
            <StoreShell title="Suki" nav={<StoreNav active="customers" />}>
                <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-7">
                    <Link
                        className="text-sm text-sky-400 hover:underline"
                        href="/dashboard?view=customers"
                    >
                        ← Suki directory
                    </Link>
                    <Profile customer={customer} />
                    <div className="grid items-start gap-5 lg:grid-cols-2">
                        <section className={card}>
                            <h2 className="mb-2 font-display font-bold">
                                Orders
                            </h2>
                            {orders.length === 0 && (
                                <p className="text-sm text-slate-400">
                                    No orders yet.
                                </p>
                            )}
                            <ul className="divide-y divide-slate-700/50 text-sm">
                                {orders.map((order) => (
                                    <li
                                        className="space-y-1 py-3"
                                        key={order.id}
                                    >
                                        <div className="flex justify-between gap-2 font-bold">
                                            <span>
                                                #{order.id} · {order.status}
                                            </span>
                                            <span className="font-mono">
                                                {peso(order.totalCents)}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-400">
                                            {order.time}
                                        </p>
                                        {order.items.map((item, i) => (
                                            <div
                                                key={i}
                                                className="flex justify-between gap-2 text-xs text-slate-300"
                                            >
                                                <span>
                                                    {item.quantity} ×{' '}
                                                    {item.name}
                                                </span>
                                                <span>
                                                    {peso(
                                                        item.quantity *
                                                            item.unitPriceCents,
                                                    )}
                                                </span>
                                            </div>
                                        ))}
                                        {order.status === 'Pending' && (
                                            <p className="text-right text-xs text-amber-200">
                                                {peso(order.balanceCents)}{' '}
                                                remaining
                                            </p>
                                        )}
                                    </li>
                                ))}
                            </ul>
                            <Pager
                                page={ordersPage}
                                last={ordersLastPage}
                                href={(n) => url(n, paymentsPage)}
                            />
                        </section>
                        <section className={card}>
                            <h2 className="mb-2 font-display font-bold">
                                Payments
                            </h2>
                            {payments.length === 0 && (
                                <p className="text-sm text-slate-400">
                                    No payments yet.
                                </p>
                            )}
                            <ul className="divide-y divide-slate-700/50 text-sm">
                                {payments.map((payment) => (
                                    <li
                                        key={payment.id}
                                        className="flex justify-between gap-2 py-3"
                                    >
                                        <div>
                                            <span className="font-bold">
                                                {payment.method} · #
                                                {payment.orderId}
                                            </span>
                                            <p className="mt-1 text-xs text-slate-400">
                                                {payment.time}
                                            </p>
                                        </div>
                                        <span className="font-mono font-bold text-emerald-400">
                                            {peso(payment.amountCents)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                            <Pager
                                page={paymentsPage}
                                last={paymentsLastPage}
                                href={(n) => url(ordersPage, n)}
                            />
                        </section>
                    </div>
                </main>
            </StoreShell>
        </>
    );
}
