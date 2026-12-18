<?php

use App\Actions\Utang\ApplyPayment;
use App\Enums\PaymentMethod;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Store;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

test('overlapping payments cannot both spend the same remaining balance', function () {
    // Two connections need a shared file. WAL lets the second writer commit while
    // the first still holds its old snapshot, forcing a retry without sleeps.
    $file = tempnam(sys_get_temp_dir(), 'utang');
    $config = ['driver' => 'sqlite', 'database' => $file, 'journal_mode' => 'WAL'];
    config(['database.connections.first' => $config, 'database.connections.second' => $config]);

    try {
        $this->artisan('migrate', ['--database' => 'first'])->assertSuccessful();
        DB::usingConnection('first', function () {
            $store = Store::factory()->create();
            $suki = $store->customers()->create(['name' => 'Rose']);
            $order = Order::factory()->pending()->for($suki)->create([
                'store_id' => $store->id, 'total_cents' => 5000,
            ]);

            $apply = new ApplyPayment;
            Payment::creating(function (Payment $payment) use ($apply, $suki) {
                if ($payment->method === PaymentMethod::Cash) {
                    DB::usingConnection('second', function () use ($apply, $suki) {
                        $apply->handle(Customer::findOrFail($suki->id), PaymentMethod::Maya, 3000);
                    });
                }
            });

            expect(fn () => $apply->handle($suki, PaymentMethod::Cash, 3000))
                ->toThrow(ValidationException::class);
            expect(Payment::sole()->method)->toBe(PaymentMethod::Maya)
                ->and($order->balanceCents())->toBe(2000);
        });
    } finally {
        DB::purge('first');
        DB::purge('second');
        unlink($file);
    }
});
