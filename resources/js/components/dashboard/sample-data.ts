// Sample figures for the dashboard design. Replace with real data from the
// backend once orders, products and customers have pages.

export type Payment = 'Cash' | 'E-wallet' | 'Utang';

export type InventoryItem = {
    id: string;
    name: string;
    price: number;
    stock: number;
    soldToday: number;
    lowThreshold: number;
};

export type Order = {
    id: string;
    time: string;
    payment: Payment;
    status: 'Paid' | 'Pending';
    total: number;
};

export type Suki = {
    id: string;
    name: string;
    note: string;
    balance: number;
    due: string;
};

export const hourlySales = [
    { hour: '8a', amount: 850 },
    { hour: '9a', amount: 1420 },
    { hour: '10a', amount: 2450 },
    { hour: '11a', amount: 3680 },
    { hour: '12p', amount: 4450 },
    { hour: '1p', amount: 3820 },
    { hour: '2p', amount: 2740 },
    { hour: '3p', amount: 3320 },
    { hour: '4p', amount: 4180 },
    { hour: '5p', amount: 5600 },
    { hour: '6p', amount: 4520 },
    { hour: '7p', amount: 3410 },
    { hour: '8p', amount: 2160 },
];

export const initialMetrics = {
    todaysSales: 44200,
    ordersCount: 126,
    payments: { Cash: 58, 'E-wallet': 39, Utang: 29 } as Record<
        Payment,
        number
    >,
};

export const initialOrders: Order[] = [
    {
        id: '#10482',
        time: '2:34 PM',
        payment: 'Cash',
        status: 'Paid',
        total: 385,
    },
    {
        id: '#10481',
        time: '2:29 PM',
        payment: 'E-wallet',
        status: 'Paid',
        total: 620,
    },
    {
        id: '#10480',
        time: '2:21 PM',
        payment: 'Utang',
        status: 'Pending',
        total: 145,
    },
    {
        id: '#10479',
        time: '2:12 PM',
        payment: 'Cash',
        status: 'Paid',
        total: 275,
    },
    {
        id: '#10478',
        time: '2:05 PM',
        payment: 'E-wallet',
        status: 'Paid',
        total: 910,
    },
];

export const initialInventory: InventoryItem[] = [
    {
        id: 'p1',
        name: 'Lucky Me! Pancit Canton',
        price: 16,
        stock: 3,
        soldToday: 38,
        lowThreshold: 10,
    },
    {
        id: 'p2',
        name: 'Coca-Cola Mismo 295ml',
        price: 20,
        stock: 2,
        soldToday: 27,
        lowThreshold: 10,
    },
    {
        id: 'p3',
        name: 'Kopiko Black 3-in-1 Twin',
        price: 14,
        stock: 24,
        soldToday: 22,
        lowThreshold: 15,
    },
    {
        id: 'p4',
        name: 'Argentina Corned Beef 175g',
        price: 42,
        stock: 5,
        soldToday: 15,
        lowThreshold: 8,
    },
    {
        id: 'p5',
        name: 'Smart / Globe Load ₱50',
        price: 53,
        stock: 99,
        soldToday: 19,
        lowThreshold: 10,
    },
    {
        id: 'p6',
        name: 'Surf Powder Sachet 65g',
        price: 8,
        stock: 4,
        soldToday: 14,
        lowThreshold: 12,
    },
    {
        id: 'p7',
        name: 'Silver Swan Toyo 200ml',
        price: 18,
        stock: 6,
        soldToday: 9,
        lowThreshold: 8,
    },
    {
        id: 'p8',
        name: 'Mega Sardines Red 155g',
        price: 25,
        stock: 5,
        soldToday: 11,
        lowThreshold: 8,
    },
    {
        id: 'p9',
        name: 'SkyFlakes Crackers Single',
        price: 9,
        stock: 7,
        soldToday: 16,
        lowThreshold: 10,
    },
];

export const initialSuki: Suki[] = [
    {
        id: 'u1',
        name: 'Ate Rose Magbanua',
        note: 'Groceries & Coke Mismo',
        balance: 620,
        due: 'Payday (Dec 15)',
    },
    {
        id: 'u2',
        name: 'Kuya Jun (Tricycle)',
        note: 'Kopiko & SkyFlakes',
        balance: 480,
        due: 'This Friday',
    },
    {
        id: 'u3',
        name: 'Aling Marta',
        note: 'Canned goods & Toyo',
        balance: 350,
        due: 'Dec 10',
    },
];

export const peso = (n: number) =>
    `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
