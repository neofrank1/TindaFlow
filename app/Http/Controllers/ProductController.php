<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Store;
use App\Support\StarterPacks;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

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
            'price' => ['required', 'numeric', 'min:0.01', 'max:1000000'],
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

        abort_if($store === null, 403);
        abort_if($product->store_id !== $store->id, 404);

        $data = $request->validate([
            'quantity' => ['nullable', 'integer', 'min:1', 'max:100000'],
        ]);

        $product->increment('stock', $data['quantity'] ?? 10);

        return back();
    }

    /**
     * Change a product's name, price or low-stock threshold.
     */
    public function update(Request $request, Product $product): RedirectResponse
    {
        $this->authorizeProduct($request, $product);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'price' => ['required', 'numeric', 'min:0.01', 'max:1000000'],
            'low_stock_threshold' => ['required', 'integer', 'min:0', 'max:1000000'],
        ]);

        $product->update([
            'name' => trim($data['name']),
            'price_cents' => (int) round($data['price'] * 100),
            'low_stock_threshold' => $data['low_stock_threshold'],
        ]);

        return back();
    }

    /**
     * Remove a product from the store. Past orders keep their name and price.
     */
    public function destroy(Request $request, Product $product): RedirectResponse
    {
        $this->authorizeProduct($request, $product);

        $product->delete();

        return back();
    }

    /**
     * Add to, take away from or set the stock count (damaged, expired, miscounted).
     */
    public function adjust(Request $request, Product $product): RedirectResponse
    {
        $this->authorizeProduct($request, $product);

        $data = $request->validate([
            'type' => ['required', Rule::in(['add', 'remove', 'set'])],
            'quantity' => ['required', 'integer', 'min:'.($request->input('type') === 'set' ? 0 : 1), 'max:1000000'],
        ]);

        $quantity = (int) $data['quantity'];

        // Lock the row so a sale ringing up at the same time is not overwritten.
        DB::transaction(function () use ($product, $data, $quantity): void {
            $current = Product::query()->lockForUpdate()->findOrFail($product->id);

            if ($data['type'] === 'remove' && $quantity > $current->stock) {
                throw ValidationException::withMessages([
                    'quantity' => __('You only have :stock in stock.', ['stock' => $current->stock]),
                ]);
            }

            $current->update(['stock' => match ($data['type']) {
                'add' => $current->stock + $quantity,
                'remove' => $current->stock - $quantity,
                default => $quantity,
            }]);
        });

        return back();
    }

    /**
     * Add the products of the chosen starter packs to the store's catalogue.
     */
    public function loadStarterPacks(Request $request): RedirectResponse
    {
        $store = $request->user()?->store;

        abort_if($store === null, 403);

        $data = $request->validate([
            'packs' => ['required', 'array', 'min:1'],
            'packs.*' => ['string', Rule::in(array_keys(StarterPacks::catalogue()))],
        ]);

        $added = StarterPacks::load($store, array_values($data['packs']));

        return back()->with('added', $added);
    }

    private function authorizeProduct(Request $request, Product $product): void
    {
        $store = $request->user()?->store;

        abort_if(! $store instanceof Store, 403);
        abort_if($product->store_id !== $store->id, 404);
    }
}
