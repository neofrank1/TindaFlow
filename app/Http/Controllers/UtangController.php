<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Customer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class UtangController extends Controller
{
    /**
     * Mark everything a suki owes as paid in cash.
     */
    public function settle(Request $request, Customer $customer): RedirectResponse
    {
        $store = $request->user()?->store;

        abort_if($store === null, 403);
        abort_if($customer->store_id !== $store->id, 404);

        DB::transaction(function () use ($customer): void {
            $orders = $customer->orders()
                ->where('status', OrderStatus::Pending)
                ->lockForUpdate()
                ->get();

            foreach ($orders as $order) {
                $order->update(['status' => OrderStatus::Paid]);
                $order->payments()->create([
                    'method' => PaymentMethod::Cash,
                    'amount_cents' => $order->total_cents,
                    'paid_at' => now(),
                ]);
            }
        });

        return back();
    }
}
