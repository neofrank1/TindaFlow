<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    /**
     * Add a paninda item to the signed-in owner's store.
     */
    public function store(Request $request): RedirectResponse
    {
        $store = $request->user()?->store;

        abort_if($store === null, 403);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'price' => ['required', 'numeric', 'min:0', 'max:1000000'],
            'stock' => ['required', 'integer', 'min:0', 'max:1000000'],
            'low_stock_threshold' => ['nullable', 'integer', 'min:0', 'max:1000000'],
        ]);

        $store->products()->create([
            'name' => trim($data['name']),
            'price_cents' => (int) round($data['price'] * 100),
            'stock' => $data['stock'],
            'low_stock_threshold' => $data['low_stock_threshold'] ?? 5,
        ]);

        return back();
    }

    /**
     * Add stock to one of the store's products (10 pieces unless told otherwise).
     */
    public function restock(Request $request, Product $product): RedirectResponse
    {
        $store = $request->user()?->store;

        abort_if($store === null || $product->store_id !== $store->id, 403);

        $data = $request->validate([
            'quantity' => ['nullable', 'integer', 'min:1', 'max:100000'],
        ]);

        $product->increment('stock', $data['quantity'] ?? 10);

        return back();
    }
}
