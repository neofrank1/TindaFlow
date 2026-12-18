export type StoreInfo = {
    name: string;
    code: string;
    location: string | null;
    businessType: string;
    plan: string;
    utangEnabled: boolean;
    lowStockAlerts: boolean;
    gcashNumber: string | null;
    trialEndsAt: string | null;
};

export type InventoryItem = {
    id: number;
    name: string;
    priceCents: number;
    stock: number;
    lowThreshold: number;
    soldToday: number;
};

export type RecentOrder = {
    id: string;
    time: string;
    payment: string;
    status: string;
    totalCents: number;
};

export type OrderRow = {
    id: number;
    number: string;
    time: string | null;
    customer: string | null;
    payment: string;
    status: string;
    totalCents: number;
    balanceCents: number;
    items: { name: string; quantity: number; unitPriceCents: number }[];
};

export type UtangCard = {
    id: number;
    name: string;
    balanceCents: number;
    orders: number;
    since: string | null;
};

export type CustomerRow = {
    id: number;
    name: string;
    phone: string | null;
    balanceCents: number;
};

export type DashboardData = {
    customers: CustomerRow[];
    customerMatches: number;
    collectedTodayCents: number;
    todaysSalesCents: number;
    yesterdaySalesCents: number;
    ordersCount: number;
    yesterdayOrdersCount: number;
    hourly: { hour: number; cents: number }[];
    payments: { cash: number; ewallet: number; utang: number };
    recentOrders: RecentOrder[];
    orders: OrderRow[];
    ordersPage: number;
    ordersLastPage: number;
    utangTodayCents: number;
    topProducts: { name: string; sold: number }[];
    inventory: InventoryItem[];
    inventoryMatches: number;
    productCount: number;
    lowStockCount: number;
    lowStock: InventoryItem[];
    utang: UtangCard[];
};

export type PaymentChoice = 'cash' | 'gcash' | 'maya' | 'utang';

/** Format integer centavos as pesos, e.g. 123456 -> ₱1,234.56. */
export function peso(cents: number): string {
    const pesos = cents / 100;

    return `₱${pesos.toLocaleString('en-PH', {
        minimumFractionDigits: Number.isInteger(pesos) ? 0 : 2,
        maximumFractionDigits: 2,
    })}`;
}

/** 8 -> "8a", 13 -> "1p". */
export function hourLabel(hour: number): string {
    const suffix = hour < 12 ? 'a' : 'p';
    const twelve = hour % 12 === 0 ? 12 : hour % 12;

    return `${twelve}${suffix}`;
}

/** Low stock means at or below the product's threshold (5 by default). */
export function isLow(item: InventoryItem): boolean {
    return item.stock <= item.lowThreshold;
}
