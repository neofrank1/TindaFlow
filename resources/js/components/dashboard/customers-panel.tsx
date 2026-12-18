import { Link, router } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { peso } from '@/components/dashboard/types';
import type { CustomerRow } from '@/components/dashboard/types';

export default function CustomersPanel({
    customers,
    matches,
    initialQuery,
}: {
    customers: CustomerRow[];
    matches: number;
    initialQuery: string;
}) {
    const [query, setQuery] = useState(initialQuery);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(
        () => () => {
            if (timer.current) clearTimeout(timer.current);
        },
        [],
    );

    const search = (value: string) => {
        setQuery(value);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
            router.get(
                '/dashboard',
                { view: 'customers', q: value.trim() || undefined },
                {
                    only: ['data'],
                    preserveScroll: true,
                    preserveState: true,
                    replace: true,
                },
            );
        }, 300);
    };

    return (
        <section className="rounded-2xl border border-slate-700/30 bg-navy-800 p-5">
            <h2 className="font-display text-xl font-extrabold text-white">
                Suki directory
            </h2>
            <div className="my-4 flex flex-wrap items-center justify-between gap-2">
                <input
                    type="search"
                    aria-label="Search suki by name or phone"
                    placeholder="Search by name or phone"
                    className="w-full max-w-xs rounded-xl border border-slate-700 bg-navy-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                />
                <span className="text-xs text-slate-400">
                    Showing {customers.length} of {matches}{' '}
                    {matches > customers.length &&
                        '· Refine your search to see more'}
                </span>
            </div>
            {customers.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">
                    {query.trim()
                        ? 'No matching suki.'
                        : 'Your suki will appear here after their first utang sale.'}
                </p>
            ) : (
                <ul className="divide-y divide-slate-700/50">
                    {customers.map((customer) => (
                        <li key={customer.id}>
                            <Link
                                href={`/customers/${customer.id}`}
                                className="flex items-center gap-3 rounded-xl px-2 py-3 text-sm hover:bg-navy-900"
                            >
                                <span className="min-w-0 flex-1 break-words">
                                    <span className="font-bold">
                                        {customer.name}
                                    </span>
                                    {customer.phone && (
                                        <span className="mt-1 block text-xs text-slate-400">
                                            {customer.phone}
                                        </span>
                                    )}
                                </span>
                                {customer.balanceCents > 0 ? (
                                    <span className="font-mono font-bold text-amber-200">
                                        {peso(customer.balanceCents)} due
                                    </span>
                                ) : (
                                    <span className="text-xs text-emerald-400">
                                        Paid up
                                    </span>
                                )}
                                <ChevronRight className="size-4 text-slate-400" />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
