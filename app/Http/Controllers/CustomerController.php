<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CustomerController extends Controller
{
    private const PER_PAGE = 25;

    public function show(Customer $customer): Response
    {
        $orders = $customer->orders()->where('store_id', $customer->store_id)
            ->with('items')->withSum('payments', 'amount_cents')
            ->latest()->orderByDesc('id')
            ->paginate(self::PER_PAGE, ['*'], 'orders_page');

        $payments = Payment::query()
            ->where('store_id', $customer->store_id)
            ->whereIn('order_id', $customer->orders()->select('id')->where('store_id', $customer->store_id))
            ->latest('paid_at')->orderByDesc('id')
            ->paginate(self::PER_PAGE, ['*'], 'payments_page');

        return Inertia::render('customer', [
            'customer' => [
                ...$customer->only('id', 'name', 'phone', 'notes'),
                'balanceCents' => $customer->balanceCents(),
            ],
            'orders' => $orders->getCollection()->map(fn (Order $order) => [
                'id' => $order->id,
                'time' => $order->created_at?->copy()->setTimezone('Asia/Manila')->format('M j, Y, g:i A'),
                'status' => $order->status->label(),
                'totalCents' => $order->total_cents,
                'balanceCents' => $order->balanceCents(),
                'items' => $order->items->map(fn ($item) => [
                    'name' => $item->name,
                    'quantity' => $item->quantity,
                    'unitPriceCents' => $item->unit_price_cents,
                ]),
            ]),
            'ordersPage' => $orders->currentPage(),
            'ordersLastPage' => $orders->lastPage(),
            'payments' => $payments->getCollection()->map(fn (Payment $payment) => [
                'id' => $payment->id,
                'orderId' => $payment->order_id,
                'method' => $payment->method->label(),
                'amountCents' => $payment->amount_cents,
                'time' => $payment->paid_at?->copy()->setTimezone('Asia/Manila')->format('M j, Y, g:i A'),
            ]),
            'paymentsPage' => $payments->currentPage(),
            'paymentsLastPage' => $payments->lastPage(),
        ]);
    }

    public function update(Request $request, Customer $customer): RedirectResponse
    {
        $customer->update($request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]));

        return back();
    }
}
