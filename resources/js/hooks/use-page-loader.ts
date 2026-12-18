import { router } from '@inertiajs/react';
import { useSyncExternalStore } from 'react';

const MIN_MS = 220;

const viewTitles: Record<string, string> = {
    orders: 'Orders',
    inventory: 'Paninda & Stock',
    utang: 'Suki Utang',
    customers: 'Suki',
};

// Kept outside React so the spinner survives the shell remounting between pages.
let label: string | null = null;
let shownAt = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(next: string | null) {
    label = next;
    listeners.forEach((listener) => listener());
}

function show(title: string) {
    clearTimeout(timer);
    shownAt = Date.now();
    set(`Loading ${title}...`);
}

/** Hides the spinner once it has been visible for at least MIN_MS. */
function hide() {
    clearTimeout(timer);
    timer = setTimeout(
        () => set(null),
        Math.max(0, MIN_MS - (Date.now() - shownAt)),
    );
}

/** Flashes the spinner for a view switch that needs no request. */
export function showViewLoader(title: string) {
    show(title);
    hide();
}

function titleFor(url: URL): string {
    if (url.pathname.startsWith('/settings')) {
        return 'Settings';
    }

    if (url.pathname.startsWith('/customers/')) {
        return 'Suki';
    }

    if (url.pathname === '/dashboard') {
        return viewTitles[url.searchParams.get('view') ?? ''] ?? 'Dashboard';
    }

    return 'page';
}

if (typeof window !== 'undefined') {
    let visiting = false;

    router.on('start', (event) => {
        const { url, method, prefetch, only, except } = event.detail.visit;
        const from = window.location.pathname;

        // Only real page changes: not form posts, reloads or settings tabs.
        visiting =
            method === 'get' &&
            !prefetch &&
            only.length === 0 &&
            except.length === 0 &&
            url.pathname !== from &&
            !(
                url.pathname.startsWith('/settings') &&
                from.startsWith('/settings')
            );

        if (visiting) {
            show(titleFor(url));
        }
    });

    router.on('finish', () => {
        if (visiting) {
            visiting = false;
            hide();
        }
    });
}

export function usePageLoader() {
    return useSyncExternalStore(
        (listener) => {
            listeners.add(listener);

            return () => listeners.delete(listener);
        },
        () => label,
        () => null,
    );
}
