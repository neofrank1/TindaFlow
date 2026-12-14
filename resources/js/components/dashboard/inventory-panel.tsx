import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { toast } from 'sonner';
import { isLow, peso } from '@/components/dashboard/types';
import type { InventoryItem } from '@/components/dashboard/types';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

const field =
    'w-full rounded-xl border border-slate-700 bg-navy-900 px-3 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none';

const packs = [
    { value: 'beverages', label: 'Beverages' },
    { value: 'canned', label: 'Canned & pantry' },
    { value: 'snacks', label: 'Snacks' },
    { value: 'eload', label: 'E-load' },
];

function Err({ message }: { message?: string }) {
    return message ? (
        <p className="mt-1 text-[11px] text-rose-400">{message}</p>
    ) : null;
}

function Shell({
    open,
    onClose,
    title,
    description,
    children,
}: {
    open: boolean;
    onClose: () => void;
    title: string;
    description: string;
    children: ReactNode;
}) {
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent>
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>{description}</DialogDescription>
                {children}
            </DialogContent>
        </Dialog>
    );
}

function EditDialog({
    item,
    onClose,
}: {
    item: InventoryItem;
    onClose: () => void;
}) {
    const form = useForm({
        name: item.name,
        price: String(item.priceCents / 100),
        low_stock_threshold: String(item.lowThreshold),
    });
    const [confirming, setConfirming] = useState(false);

    const save = (e: FormEvent) => {
        e.preventDefault();
        form.patch(`/products/${item.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Product updated.');
                onClose();
            },
        });
    };

    const remove = () =>
        router.delete(`/products/${item.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(`${item.name} removed. Past orders are kept.`);
                onClose();
            },
        });

    return (
        <Shell
            open
            onClose={onClose}
            title="Edit product"
            description="Change the name, price or when it counts as low stock."
        >
            <form onSubmit={save} className="space-y-3">
                <div>
                    <label className="mb-1 block text-xs text-slate-400">
                        Name
                    </label>
                    <input
                        className={field}
                        value={form.data.name}
                        onChange={(e) => form.setData('name', e.target.value)}
                    />
                    <Err message={form.errors.name} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="mb-1 block text-xs text-slate-400">
                            Price (₱)
                        </label>
                        <input
                            className={field}
                            inputMode="decimal"
                            value={form.data.price}
                            onChange={(e) =>
                                form.setData('price', e.target.value)
                            }
                        />
                        <Err message={form.errors.price} />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs text-slate-400">
                            Low stock at
                        </label>
                        <input
                            className={field}
                            inputMode="numeric"
                            value={form.data.low_stock_threshold}
                            onChange={(e) =>
                                form.setData(
                                    'low_stock_threshold',
                                    e.target.value,
                                )
                            }
                        />
                        <Err message={form.errors.low_stock_threshold} />
                    </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2">
                    {confirming ? (
                        <span className="flex items-center gap-2 text-xs">
                            <span className="text-slate-300">Remove?</span>
                            <button
                                type="button"
                                onClick={remove}
                                className="rounded-lg bg-rose-500 px-2.5 py-1 font-bold text-white hover:bg-rose-400"
                            >
                                Yes, remove
                            </button>
                            <button
                                type="button"
                                onClick={() => setConfirming(false)}
                                className="text-slate-400 hover:text-white"
                            >
                                No
                            </button>
                        </span>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setConfirming(true)}
                            className="text-xs font-semibold text-rose-400 hover:underline"
                        >
                            Delete product
                        </button>
                    )}
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="tactile-btn rounded-xl bg-sky-400 px-4 py-2 text-xs font-extrabold text-navy-950 hover:bg-sky-300 disabled:opacity-60"
                    >
                        Save
                    </button>
                </div>
            </form>
        </Shell>
    );
}

function StockDialog({
    item,
    onClose,
}: {
    item: InventoryItem;
    onClose: () => void;
}) {
    const form = useForm({ type: 'add', quantity: '' });

    const save = (e: FormEvent) => {
        e.preventDefault();
        form.post(`/products/${item.id}/stock`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(`Stock updated for ${item.name}.`);
                onClose();
            },
        });
    };

    const types = [
        ['add', 'Add'],
        ['remove', 'Remove'],
        ['set', 'Set to'],
    ];

    return (
        <Shell
            open
            onClose={onClose}
            title={`Stock: ${item.name}`}
            description={`${item.stock} in stock now. Remove covers damaged, expired or missing items.`}
        >
            <form onSubmit={save} className="space-y-3">
                <div className="grid grid-cols-3 gap-2" role="radiogroup">
                    {types.map(([value, label]) => (
                        <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={form.data.type === value}
                            onClick={() => form.setData('type', value)}
                            className={cn(
                                'rounded-xl py-2 text-xs',
                                form.data.type === value
                                    ? 'bg-sky-400 font-bold text-navy-950'
                                    : 'border border-slate-700 bg-navy-800 font-semibold text-slate-300',
                            )}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                <div>
                    <input
                        className={field}
                        inputMode="numeric"
                        placeholder="Quantity"
                        aria-label="Quantity"
                        value={form.data.quantity}
                        onChange={(e) =>
                            form.setData('quantity', e.target.value)
                        }
                    />
                    <Err message={form.errors.quantity} />
                </div>
                <div className="flex justify-end pt-1">
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="tactile-btn rounded-xl bg-sky-400 px-4 py-2 text-xs font-extrabold text-navy-950 hover:bg-sky-300 disabled:opacity-60"
                    >
                        Update stock
                    </button>
                </div>
            </form>
        </Shell>
    );
}

export function StarterPackLoader({ chosen }: { chosen: string[] }) {
    const form = useForm<{ packs: string[] }>({
        packs: chosen.length > 0 ? chosen : packs.map((p) => p.value),
    });

    const toggle = (value: string) =>
        form.setData(
            'packs',
            form.data.packs.includes(value)
                ? form.data.packs.filter((p) => p !== value)
                : [...form.data.packs, value],
        );

    const load = () =>
        form.post('/starter-packs', {
            preserveScroll: true,
            onSuccess: () =>
                toast.success(
                    'Starter products added with 0 stock. Set the stock and prices.',
                ),
        });

    return (
        <div className="rounded-2xl border border-sky-400/30 bg-navy-800 p-5">
            <h3 className="font-display text-sm font-bold text-white">
                Start from a starter pack
            </h3>
            <p className="mt-1 text-xs text-slate-400">
                Adds common items with typical prices and 0 stock. Update the
                prices and stock to match your shelves.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
                {packs.map((p) => (
                    <button
                        key={p.value}
                        type="button"
                        aria-pressed={form.data.packs.includes(p.value)}
                        onClick={() => toggle(p.value)}
                        className={cn(
                            'rounded-full border px-3 py-1.5 text-xs font-semibold',
                            form.data.packs.includes(p.value)
                                ? 'border-sky-400 bg-sky-400/15 text-sky-300'
                                : 'border-slate-700 text-slate-300',
                        )}
                    >
                        {p.label}
                    </button>
                ))}
            </div>
            <Err message={form.errors.packs} />
            <button
                type="button"
                onClick={load}
                disabled={form.processing || form.data.packs.length === 0}
                className="tactile-btn mt-4 rounded-xl bg-sky-400 px-4 py-2 text-xs font-extrabold text-navy-950 hover:bg-sky-300 disabled:opacity-60"
            >
                Add starter products
            </button>
        </div>
    );
}

export function InventoryTable({ items }: { items: InventoryItem[] }) {
    const [editing, setEditing] = useState<InventoryItem | null>(null);
    const [stocking, setStocking] = useState<InventoryItem | null>(null);

    const [restocking, setRestocking] = useState<number | null>(null);

    const restock = (item: InventoryItem) => {
        if (restocking !== null) {
            return;
        }

        router.post(
            `/products/${item.id}/restock`,
            {},
            {
                preserveScroll: true,
                onStart: () => setRestocking(item.id),
                onFinish: () => setRestocking(null),
                onSuccess: () =>
                    toast.success(
                        `Restocked +10 ${item.name} (${item.stock + 10} in stock)`,
                    ),
            },
        );
    };

    const btn = 'tactile-btn rounded-lg border px-3 py-1 text-[11px] font-bold';

    return (
        <>
            <div className="custom-scrollbar overflow-x-auto">
                <table className="w-full border-collapse text-left">
                    <thead>
                        <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400">
                            <th className="pr-3 pb-3">Product name</th>
                            <th className="px-3 pb-3">Price</th>
                            <th className="px-3 pb-3">Current stock</th>
                            <th className="pb-3 pl-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 text-xs">
                        {items.map((i) => (
                            <tr key={i.id} className="hover:bg-navy-850/70">
                                <td className="py-3 pr-3 font-semibold text-white">
                                    {i.name}
                                </td>
                                <td className="px-3 py-3 font-mono text-slate-300 tabular-nums">
                                    {peso(i.priceCents)}
                                </td>
                                <td className="px-3 py-3">
                                    <span
                                        className={cn(
                                            'rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums',
                                            isLow(i)
                                                ? 'bg-amber-100 text-navy-950'
                                                : 'bg-slate-800 text-slate-200',
                                        )}
                                    >
                                        {i.stock} left
                                    </span>
                                </td>
                                <td className="py-3 pl-3 text-right">
                                    <span className="inline-flex flex-wrap justify-end gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => restock(i)}
                                            disabled={restocking !== null}
                                            className={cn(
                                                'disabled:opacity-50',
                                                btn,
                                                'border-sky-400/40 bg-sky-400/15 text-sky-400 hover:bg-sky-400/25',
                                            )}
                                        >
                                            +10
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setStocking(i)}
                                            className={cn(
                                                btn,
                                                'border-slate-700 text-slate-200 hover:bg-navy-750',
                                            )}
                                        >
                                            Stock
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setEditing(i)}
                                            className={cn(
                                                btn,
                                                'border-slate-700 text-slate-200 hover:bg-navy-750',
                                            )}
                                        >
                                            Edit
                                        </button>
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {editing && (
                <EditDialog
                    key={editing.id}
                    item={editing}
                    onClose={() => setEditing(null)}
                />
            )}
            {stocking && (
                <StockDialog
                    key={stocking.id}
                    item={stocking}
                    onClose={() => setStocking(null)}
                />
            )}
        </>
    );
}
