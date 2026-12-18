<?php

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Store;
use Illuminate\Support\Carbon;

beforeEach(function () {
    $this->store = Store::factory()->create();
    $this->actingAs($this->store->user);
    $this->suki = $this->store->customers()->create(['name' => 'Ate Rose']);
    $this->order = Order::factory()->pending()->for($this->suki)->create([
        'store_id' => $this->store->id,
        'total_cents' => 5000,
    ]);
    $this->url = route('utang.payments', $this->suki);
});

test('partial payments reduce all balances without changing sales or payment mix', function () {
    $this->post($this->url, ['amount' => '12.35', 'method' => 'gcash'])->assertSessionHasNoErrors();

    expect($this->order->refresh()->status)->toBe(OrderStatus::Pending)
        ->and($this->order->balanceCents())->toBe(3765)
        ->and($this->suki->balanceCents())->toBe(3765)
        ->and(Payment::sole()->method)->toBe(PaymentMethod::Gcash)
        ->and(Payment::sole()->store_id)->toBe($this->store->id);

    $this->get('/dashboard?view=customers')->assertInertia(fn ($page) => $page
        ->where('data.todaysSalesCents', 5000)
        ->where('data.collectedTodayCents', 1235)
        ->where('data.payments.utang', 1)
        ->where('data.payments.ewallet', 0)
        ->where('data.orders.0.balanceCents', 3765)
        ->where('data.utangTodayCents', 3765)
        ->where('data.utang.0.balanceCents', 3765)
        ->where('data.customers.0.balanceCents', 3765)
        ->where('navCounts.utangCents', 3765));
});

test('payments use the oldest remaining balances first and an exact payment clears all orders', function () {
    $older = Order::factory()->pending()->for($this->suki)->create([
        'store_id' => $this->store->id, 'total_cents' => 3000, 'created_at' => now()->subWeek(),
    ]);

    $this->post($this->url, ['amount' => 10, 'method' => 'cash'])->assertSessionHasNoErrors();
    $this->post($this->url, ['amount' => '25.5', 'method' => 'maya'])->assertSessionHasNoErrors();

    expect($older->refresh()->status)->toBe(OrderStatus::Paid)
        ->and($older->payments()->sum('amount_cents'))->toBe(3000)
        ->and($this->order->refresh()->status)->toBe(OrderStatus::Pending)
        ->and($this->order->payments()->sole()->amount_cents)->toBe(550)
        ->and($this->suki->balanceCents())->toBe(4450);

    $this->post($this->url, ['amount' => '44.50', 'method' => 'gcash'])->assertSessionHasNoErrors();
    expect($this->suki->balanceCents())->toBe(0)
        ->and(Order::where('status', OrderStatus::Paid)->count())->toBe(2)
        ->and(Payment::sum('amount_cents'))->toBe(8000);
});

test('cash settlement only takes what remains and stale payments cannot overpay', function () {
    $this->post($this->url, ['amount' => 30, 'method' => 'maya'])->assertSessionHasNoErrors();
    $this->post($this->url, ['amount' => 30, 'method' => 'maya'])->assertSessionHasErrors('amount');
    $this->post(route('utang.settle', $this->suki))->assertSessionHasNoErrors();

    expect(Payment::where('method', PaymentMethod::Cash)->sole()->amount_cents)->toBe(2000)
        ->and($this->order->refresh()->status)->toBe(OrderStatus::Paid);
});

test('fractional pesos can be entered without a leading zero', function () {
    $this->post($this->url, ['amount' => '.05', 'method' => 'cash'])->assertSessionHasNoErrors();
    expect($this->order->balanceCents())->toBe(4995);
});

test('invalid amounts are rejected', function ($amount) {
    $this->post($this->url, ['amount' => $amount, 'method' => 'cash'])->assertSessionHasErrors('amount');
    expect(Payment::count())->toBe(0);
})->with([0, -1, '0.001', '50.01', '1e2', null]);

test('a payment needs a supported method', function () {
    $this->post($this->url, ['amount' => 10, 'method' => 'utang'])->assertSessionHasErrors('method');
    expect(Payment::count())->toBe(0);
});

test('partial payments prevent voids and refunds before stock is changed', function () {
    $product = Product::factory()->create(['store_id' => $this->store->id, 'stock' => 5]);
    $this->order->items()->create([
        'product_id' => $product->id, 'quantity' => 1, 'name' => 'Milk', 'unit_price_cents' => 5000, 'line_total_cents' => 5000,
    ]);
    $this->post($this->url, ['amount' => 25, 'method' => 'cash']);
    $this->post(route('orders.refund', $this->order))
        ->assertSessionHasErrors(['order' => 'A partially paid order cannot be voided or refunded.']);

    expect($this->order->refresh()->status)->toBe(OrderStatus::Pending)
        ->and($product->refresh()->stock)->toBe(5);
    $this->get(route('customers.show', $this->suki))->assertInertia(fn ($page) => $page
        ->where('orders.0.items.0.name', 'Milk')
        ->where('orders.0.balanceCents', 2500)
        ->where('payments.0.method', 'Cash'));
});

test('collections follow Manila midnight boundaries for old utang and current counter sales', function () {
    $midnight = Carbon::parse('2026-12-18 00:00', 'Asia/Manila')->utc();
    $this->order->forceFill(['created_at' => $midnight->copy()->subWeek()])->save();
    $this->travelTo($midnight);
    $this->post($this->url, ['amount' => 10, 'method' => 'maya'])->assertSessionHasNoErrors();

    foreach ([-1, 86399, 86400] as $seconds) {
        Payment::factory()->for($this->order)->create([
            'amount_cents' => 100, 'paid_at' => $midnight->copy()->addSeconds($seconds),
        ]);
    }

    $other = Order::factory()->create(['store_id' => Store::factory()->create()->id]);
    Payment::factory()->for($other)->create();

    $product = Product::factory()->create(['store_id' => $this->store->id, 'stock' => 1, 'price_cents' => 2500]);
    $this->post(route('orders.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 1]], 'payment' => 'gcash',
    ])->assertSessionHasNoErrors();

    $this->get('/dashboard')->assertInertia(fn ($page) => $page
        ->where('data.todaysSalesCents', 2500)
        ->where('data.collectedTodayCents', 3600));
});

test('another store cannot access a suki or their payments', function () {
    $this->actingAs(Store::factory()->create()->user);
    $this->post($this->url, ['amount' => 1, 'method' => 'cash'])->assertNotFound();
    $this->get(route('customers.show', $this->suki))->assertNotFound();
    $this->patch(route('customers.update', $this->suki), ['name' => 'Other'])->assertNotFound();
    $this->get('/dashboard?view=customers&q=Rose')->assertInertia(fn ($page) => $page->has('data.customers', 0));
});

test('the directory is capped and searches updated names and phones independently from products', function () {
    Customer::factory()->count(100)->create(['store_id' => $this->store->id, 'phone' => null]);
    $this->get('/dashboard?view=customers')->assertInertia(fn ($page) => $page
        ->has('data.customers', 100)->where('data.customerMatches', 101));
    $url = route('customers.update', $this->suki);
    $this->patch($url, ['name' => '  '])->assertSessionHasErrors('name');
    $this->patch($url, ['name' => 'Aling Rosalinda', 'phone' => '09172223333', 'notes' => 'Every Friday'])
        ->assertSessionHasNoErrors();
    expect($this->suki->refresh()->notes)->toBe('Every Friday');

    foreach (['Aling%20Rosalinda', '0917222'] as $q) {
        $this->get('/dashboard?view=customers&q='.$q)->assertInertia(fn ($page) => $page
            ->has('data.customers', 1)->where('data.customers.0.name', 'Aling Rosalinda'));
    }
});

test('orders and allocations have separate newest-first history pages', function () {
    Order::factory()->count(25)->for($this->suki)->create(['store_id' => $this->store->id]);
    Payment::factory()->count(26)->for($this->order)->create(['amount_cents' => 1]);
    $url = route('customers.show', $this->suki);

    $this->get($url)->assertInertia(fn ($page) => $page->component('customer')
        ->where('customer.balanceCents', 4974)
        ->has('orders', 25)->where('orders.0.id', Order::max('id'))
        ->has('payments', 25)->where('payments.0.id', Payment::max('id')));
    $this->get($url.'?orders_page=2&payments_page=2')->assertInertia(fn ($page) => $page
        ->has('orders', 1)->where('orders.0.id', $this->order->id)
        ->has('payments', 1)->where('payments.0.id', Payment::min('id')));
});

test('dashboard searches and suki history leave the write rate limit untouched', function () {
    $this->get('/dashboard?view=customers&q=Rose')->assertOk()->assertHeaderMissing('X-RateLimit-Limit');
    $this->get(route('customers.show', $this->suki))->assertOk()->assertHeaderMissing('X-RateLimit-Limit');

    $this->post($this->url, ['amount' => 1, 'method' => 'cash'])
        ->assertSessionHasNoErrors()
        ->assertHeader('X-RateLimit-Limit', 120)
        ->assertHeader('X-RateLimit-Remaining', 119);
});

test('settling an already clear balance does nothing and explicit payments are still rejected', function () {
    $settle = route('utang.settle', $this->suki);
    $this->post($settle)->assertSessionHasNoErrors();
    $this->post($settle)->assertSessionHasNoErrors();
    $this->post($this->url, ['amount' => 1, 'method' => 'cash'])->assertSessionHasErrors('amount');

    expect(Payment::sole()->amount_cents)->toBe(5000);
});
