<?php

namespace App\Actions\Utang;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Customer;
use App\Models\Order;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ApplyPayment
{
    /** A null amount settles the balance as of the instant we acquire the locks. */
    public function handle(Customer $customer, PaymentMethod $method, ?int $amountCents = null): void
    {
        DB::transaction(function () use ($customer, $method, $amountCents): void {
            // Read payment totals only after any competing collector has committed.
            $orders = $customer->orders()
                ->where('store_id', $customer->store_id)
                ->where('status', OrderStatus::Pending)
                ->oldest()->orderBy('id')
                ->lockForUpdate()
                ->get();

            $orders->loadSum('payments', 'amount_cents');
            $balance = $orders->sum(fn (Order $order) => $order->balanceCents());

            if ($amountCents === null && $balance === 0) {
                return;
            }

            $remaining = $amountCents ?? $balance;
            if ($remaining <= 0 || $remaining > $balance) {
                throw ValidationException::withMessages([
                    'amount' => __('Enter a positive amount within the current balance of ₱:balance.', [
                        'balance' => number_format($balance / 100, 2),
                    ]),
                ]);
            }

            $paidAt = now();
            foreach ($orders as $order) {
                $due = $order->balanceCents();
                $applied = min($remaining, $due);

                if ($applied > 0) {
                    $order->payments()->create([
                        'method' => $method,
                        'amount_cents' => $applied,
                        'paid_at' => $paidAt,
                    ]);
                }

                if ($applied === $due) {
                    $order->update(['status' => OrderStatus::Paid]);
                }

                $remaining -= $applied;
                if ($remaining === 0) {
                    break;
                }
            }
        }, 5);
    }
}
