<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    /**
     * Ring up a counter sale: save the order, take the stock and record the payment.
     * Prices are in whole pesos with no VAT added on top (VAT is stored as zero).
     */
    public function store(Request $request): RedirectResponse
    {
        $store = $request->user()?->store;

        abort_if($store === null, 403);

        $data = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:999'],
            'payment' => ['required', Rule::in(['cash', 'gcash', 'maya', 'utang'])],
            'customer_name' => ['required_if:payment,utang', 'nullable', 'string', 'max:255'],
        ]);

        if ($data['payment'] === 'utang' && ! $store->utang_enabled) {
            throw ValidationException::withMessages(['payment' => __('Utang is turned off for this store.')]);
        }

        $wanted = [];

        foreach ($data['items'] as $line) {
            $id = (int) $line['product_id'];
            $wanted[$id] = ($wanted[$id] ?? 0) + (int) $line['quantity'];
        }

        DB::transaction(function () use ($store, $request, $data, $wanted): void {
            $products = $store->products()
                ->whereIn('id', array_keys($wanted))
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $subtotal = 0;

            foreach ($wanted as $id => $quantity) {
                /** @var Product|null $product */
                $product = $products->get($id);

                if ($product === null) {
                    throw ValidationException::withMessages(['items' => __('One of the items is no longer available.')]);
                }

                if ($product->stock < $quantity) {
                    throw ValidationException::withMessages([
                        'items' => __(':name only has :stock left.', ['name' => $product->name, 'stock' => $product->stock]),
                    ]);
                }

                $subtotal += $product->price_cents * $quantity;
            }

            $onCredit = $data['payment'] === 'utang';
            $customerId = null;

            if ($onCredit) {
                $customerId = $store->customers()
                    ->firstOrCreate(['name' => trim((string) $data['customer_name'])])
                    ->id;
            }

            $order = $store->orders()->create([
                'customer_id' => $customerId,
                'cashier_id' => $request->user()->id,
                'status' => $onCredit ? OrderStatus::Pending : OrderStatus::Paid,
                'subtotal_cents' => $subtotal,
                'vat_cents' => 0,
                'total_cents' => $subtotal,
            ]);

            foreach ($wanted as $id => $quantity) {
                /** @var Product $product */
                $product = $products->get($id);

                $order->items()->create([
                    'product_id' => $product->id,
                    'name' => $product->name,
                    'unit_price_cents' => $product->price_cents,
                    'quantity' => $quantity,
                    'line_total_cents' => $product->price_cents * $quantity,
                ]);

                $product->decrement('stock', $quantity);
            }

            if (! $onCredit) {
                $this->recordPayment($order, PaymentMethod::from($data['payment']));
            }
        });

        return back();
    }

    private function recordPayment(Order $order, PaymentMethod $method): void
    {
        $order->payments()->create([
            'method' => $method,
            'amount_cents' => $order->total_cents,
            'paid_at' => now(),
        ]);
    }

    /**
     * Refund a paid order or void a pending (utang) one. The items go back on the shelf.
     */
    public function refund(Request $request, Order $order): RedirectResponse
    {
        $store = $request->user()?->store;

        abort_if($store === null || $order->store_id !== $store->id, 403);

        DB::transaction(function () use ($order): void {
            $locked = Order::query()->with('items')->lockForUpdate()->findOrFail($order->id);

            if ($locked->status === OrderStatus::Refunded) {
                throw ValidationException::withMessages(['order' => __('This order was already refunded.')]);
            }

            foreach ($locked->items as $item) {
                if ($item->product_id !== null) {
                    Product::withTrashed()->whereKey($item->product_id)->increment('stock', $item->quantity);
                }
            }

            $locked->update(['status' => OrderStatus::Refunded]);
        });

        return back();
    }
}
