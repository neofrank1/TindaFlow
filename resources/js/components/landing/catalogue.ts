import {
    Beef,
    Coffee,
    Cookie,
    CupSoda,
    Droplets,
    Fish,
    Flame,
    Milk,
    Smartphone,
    Soup,
    Sparkles,
    Wind,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type Category =
    | 'Snacks & Noodles'
    | 'Drinks'
    | 'Canned & Pantry'
    | 'Load & Toiletries';

export type DemoProduct = {
    id: number;
    name: string;
    category: Category;
    price: number;
    cost: number;
    stock: number;
    icon: LucideIcon;
    tone: string;
};

export const categories: { id: 'All' | Category; label: string }[] = [
    { id: 'All', label: 'All items' },
    { id: 'Snacks & Noodles', label: '🍜 Snacks & Noodles' },
    { id: 'Drinks', label: '🥤 Drinks & Coffee' },
    { id: 'Canned & Pantry', label: '🥫 Canned & Pantry' },
    { id: 'Load & Toiletries', label: '📱 Load & Toiletries' },
];

// Sample catalogue for the landing page demo only.
export const demoProducts: DemoProduct[] = [
    {
        id: 1,
        name: 'Lucky Me! Pancit Canton',
        category: 'Snacks & Noodles',
        price: 16,
        cost: 12.5,
        stock: 24,
        icon: Soup,
        tone: 'text-amber-300 bg-amber-400/15',
    },
    {
        id: 2,
        name: 'Coca-Cola Mismo 295ml',
        category: 'Drinks',
        price: 20,
        cost: 15,
        stock: 36,
        icon: CupSoda,
        tone: 'text-rose-400 bg-rose-400/15',
    },
    {
        id: 3,
        name: 'Argentina Corned Beef 175g',
        category: 'Canned & Pantry',
        price: 42,
        cost: 34,
        stock: 15,
        icon: Beef,
        tone: 'text-red-300 bg-red-400/15',
    },
    {
        id: 4,
        name: 'Bear Brand Swak 33g',
        category: 'Drinks',
        price: 14,
        cost: 11,
        stock: 40,
        icon: Milk,
        tone: 'text-sky-300 bg-sky-400/15',
    },
    {
        id: 5,
        name: 'Safeguard Pure White',
        category: 'Load & Toiletries',
        price: 28,
        cost: 22,
        stock: 18,
        icon: Sparkles,
        tone: 'text-cyan-300 bg-cyan-400/15',
    },
    {
        id: 6,
        name: 'Smart / Globe Load ₱50',
        category: 'Load & Toiletries',
        price: 53,
        cost: 48,
        stock: 99,
        icon: Smartphone,
        tone: 'text-blue-400 bg-blue-400/15',
    },
    {
        id: 7,
        name: 'Silver Swan Soy Sauce',
        category: 'Canned & Pantry',
        price: 18,
        cost: 14,
        stock: 22,
        icon: Droplets,
        tone: 'text-amber-400 bg-amber-500/15',
    },
    {
        id: 8,
        name: 'Nescafe 3-in-1 Twin Pack',
        category: 'Drinks',
        price: 15,
        cost: 11.5,
        stock: 50,
        icon: Coffee,
        tone: 'text-orange-300 bg-orange-400/15',
    },
    {
        id: 9,
        name: 'SkyFlakes Crackers',
        category: 'Snacks & Noodles',
        price: 9,
        cost: 6.8,
        stock: 30,
        icon: Cookie,
        tone: 'text-yellow-300 bg-yellow-400/15',
    },
    {
        id: 10,
        name: 'Century Tuna Flakes 155g',
        category: 'Canned & Pantry',
        price: 38,
        cost: 31,
        stock: 14,
        icon: Fish,
        tone: 'text-teal-300 bg-teal-400/15',
    },
    {
        id: 11,
        name: 'Kopiko Black 3-in-1',
        category: 'Drinks',
        price: 14,
        cost: 10.5,
        stock: 45,
        icon: Flame,
        tone: 'text-amber-300 bg-amber-400/15',
    },
    {
        id: 12,
        name: 'Surf Powder Sachet 65g',
        category: 'Load & Toiletries',
        price: 8,
        cost: 6,
        stock: 60,
        icon: Wind,
        tone: 'text-pink-300 bg-pink-400/15',
    },
];

export const peso = (n: number) =>
    `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
