import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { peso } from '@/components/dashboard/types';
import type { UtangCard } from '@/components/dashboard/types';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

type Account = Pick<UtangCard, 'id' | 'name' | 'balanceCents'>;

export default function TakePayment({ customer }: { customer: Account }) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger className="tactile-btn rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-400 hover:bg-emerald-500/25">
                Take payment
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
                <DialogTitle>Take payment</DialogTitle>
                <DialogDescription className="break-words">
                    {customer.name} owes {peso(customer.balanceCents)}. Payments
                    go to the oldest orders first.
                </DialogDescription>
                <PaymentForm
                    customer={customer}
                    onPaid={() => setOpen(false)}
                />
            </DialogContent>
        </Dialog>
    );
}

function PaymentForm({
    customer,
    onPaid,
}: {
    customer: Account;
    onPaid: () => void;
}) {
    const maximum = (customer.balanceCents / 100).toFixed(2);
    const form = useForm({ amount: maximum, method: 'cash' });
    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(`/utang/${customer.id}/payments`, {
            preserveScroll: true,
            onSuccess: () => {
                onPaid();
                toast.success(
                    `Received ${peso(Math.round(Number(form.data.amount) * 100))} from ${customer.name}.`,
                );
            },
        });
    };
    const field =
        'mt-2 w-full rounded-xl border border-slate-700 bg-navy-900 px-3 py-2.5 text-white focus:border-sky-400 focus:outline-none';

    return (
        <form className="space-y-4 text-sm" onSubmit={submit}>
            <label className="block">
                Amount (₱)
                <input
                    type="number"
                    required
                    inputMode="decimal"
                    min="0.01"
                    step="0.01"
                    max={maximum}
                    value={form.data.amount}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => form.setData('amount', e.target.value)}
                    className={field}
                />
            </label>
            <label className="block">
                Payment method
                <select
                    className={field}
                    value={form.data.method}
                    onChange={(e) => form.setData('method', e.target.value)}
                >
                    <option value="cash">Cash</option>
                    <option value="gcash">GCash</option>
                    <option value="maya">Maya</option>
                </select>
            </label>
            {(form.errors.amount || form.errors.method) && (
                <p role="alert" className="text-rose-300">
                    {form.errors.amount ?? form.errors.method}
                </p>
            )}
            <button
                disabled={form.processing}
                type="submit"
                className="w-full rounded-xl bg-emerald-400 px-4 py-2.5 font-bold text-navy-950 hover:bg-emerald-300 disabled:opacity-60"
            >
                {form.processing ? 'Recording…' : 'Record payment'}
            </button>
        </form>
    );
}
