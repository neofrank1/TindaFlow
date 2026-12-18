<?php

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Illuminate\Support\Carbon;

function ownerWithStore(): array
{
    $user = User::factory()->create();
    $store = Store::factory()->for($user)->create();

    return [$user, $store];
}

function stockedProduct(Store $store, array $attributes = []): Product
{
    return Product::factory()->create([
        'store_id' => $store->id,
        'price_cents' => 1600,
        'stock' => 10,
        ...$attributes,
    ]);
}

test('a new store starts with an empty dashboard', function () {
    [$user] = ownerWithStore();

    $this->actingAs($user)->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('dashboard')
            ->where('data.todaysSalesCents', 0)
            ->where('data.ordersCount', 0)
            ->has('data.inventory', 0)
            ->has('data.utang', 0));
});

test('the dashboard only shows the signed in store', function () {
    [$user, $store] = ownerWithStore();
    [, $other] = ownerWithStore();
    stockedProduct($store, ['name' => 'Mine']);
    stockedProduct($other, ['name' => 'Theirs']);

    $this->actingAs($user)->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page
            ->has('data.inventory', 1)
            ->where('data.inventory.0.name', 'Mine'));
});

test('a cash sale saves the order, takes stock and records the payment', function () {
    [$user, $store] = ownerWithStore();
    $product = stockedProduct($store);

    $this->actingAs($user)->post(route('orders.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 3]],
        'payment' => 'cash',
    ])->assertRedirect();

    $order = Order::sole();

    expect($order->store_id)->toBe($store->id)
        ->and($order->total_cents)->toBe(4800)
        ->and($order->status)->toBe(OrderStatus::Paid)
        ->and($order->items->first()->quantity)->toBe(3)
        ->and($order->payments->first()->method)->toBe(PaymentMethod::Cash)
        ->and($product->refresh()->stock)->toBe(7);

    $this->actingAs($user)->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page
            ->where('data.todaysSalesCents', 4800)
            ->where('data.ordersCount', 1)
            ->where('data.payments.cash', 1));
});

test('a sale cannot take more than the stock on hand', function () {
    [$user, $store] = ownerWithStore();
    $product = stockedProduct($store, ['stock' => 2]);

    $this->actingAs($user)->post(route('orders.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 5]],
        'payment' => 'cash',
    ])->assertSessionHasErrors('items');

    expect(Order::count())->toBe(0)
        ->and($product->refresh()->stock)->toBe(2);
});

test('a sale cannot use another store\'s product', function () {
    [$user] = ownerWithStore();
    [, $other] = ownerWithStore();
    $product = stockedProduct($other);

    $this->actingAs($user)->post(route('orders.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 1]],
        'payment' => 'cash',
    ])->assertSessionHasErrors('items');

    expect(Order::count())->toBe(0);
});

test('an utang sale is pending and needs a suki name', function () {
    [$user, $store] = ownerWithStore();
    $product = stockedProduct($store);

    $this->actingAs($user)->post(route('orders.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 1]],
        'payment' => 'utang',
    ])->assertSessionHasErrors('customer_name');

    $this->actingAs($user)->post(route('orders.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 2]],
        'payment' => 'utang',
        'customer_name' => 'Ate Rose',
    ])->assertSessionDoesntHaveErrors();

    $order = Order::sole();

    expect($order->status)->toBe(OrderStatus::Pending)
        ->and($order->customer->name)->toBe('Ate Rose')
        ->and($order->payments)->toHaveCount(0);

    $this->actingAs($user)->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page
            ->where('data.utang.0.name', 'Ate Rose')
            ->where('data.utang.0.balanceCents', 3200));
});

test('settling a suki marks their orders paid', function () {
    [$user, $store] = ownerWithStore();
    $customer = Customer::factory()->create(['store_id' => $store->id]);
    Order::factory()->pending()->create([
        'store_id' => $store->id,
        'customer_id' => $customer->id,
        'subtotal_cents' => 5000,
        'vat_cents' => 0,
        'total_cents' => 5000,
    ]);

    $this->actingAs($user)->post(route('utang.settle', $customer))->assertRedirect();

    $order = Order::sole();

    expect($order->status)->toBe(OrderStatus::Paid)
        ->and($order->payments->first()->amount_cents)->toBe(5000);
});

test('an owner cannot settle another store\'s suki', function () {
    [$user] = ownerWithStore();
    [, $other] = ownerWithStore();
    $customer = Customer::factory()->create(['store_id' => $other->id]);

    $this->actingAs($user)->post(route('utang.settle', $customer))->assertNotFound();
});

test('products can be added and restocked', function () {
    [$user, $store] = ownerWithStore();

    $this->actingAs($user)->post(route('products.store'), [
        'name' => 'Pancit Canton',
        'price' => '16.50',
        'stock' => 24,
    ])->assertRedirect();

    $product = Product::sole();

    expect($product->store_id)->toBe($store->id)
        ->and($product->price_cents)->toBe(1650)
        ->and($product->low_stock_threshold)->toBe(5);

    $this->actingAs($user)->post(route('products.restock', $product))->assertRedirect();

    expect($product->refresh()->stock)->toBe(34);
});

test('an owner cannot restock another store\'s product', function () {
    [$user] = ownerWithStore();
    [, $other] = ownerWithStore();
    $product = stockedProduct($other);

    $this->actingAs($user)->post(route('products.restock', $product))->assertNotFound();
});

test('users without a store cannot ring up sales', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->post(route('orders.store'), [
        'items' => [['product_id' => 1, 'quantity' => 1]],
        'payment' => 'cash',
    ])->assertForbidden();
});

test('the profile page can update the store name and mobile number', function () {
    [$user, $store] = ownerWithStore();

    $this->actingAs($user)->patch(route('profile.update'), [
        'name' => $user->name,
        'email' => $user->email,
        'mobile' => '0917 842 9104',
        'store_name' => 'Neo Sari-Sari',
    ])->assertSessionHasNoErrors();

    expect($user->refresh()->mobile)->toBe('+639178429104')
        ->and($store->refresh()->name)->toBe('Neo Sari-Sari');
});

test('a product can be renamed and repriced', function () {
    [$user, $store] = ownerWithStore();
    $product = stockedProduct($store);

    $this->actingAs($user)->patch(route('products.update', $product), [
        'name' => 'Coke Mismo',
        'price' => '22.50',
        'low_stock_threshold' => 8,
    ])->assertSessionHasNoErrors();

    $product->refresh();

    expect($product->name)->toBe('Coke Mismo')
        ->and($product->price_cents)->toBe(2250)
        ->and($product->low_stock_threshold)->toBe(8);
});

test('a deleted product leaves the catalogue but keeps past orders', function () {
    [$user, $store] = ownerWithStore();
    $product = stockedProduct($store);

    $this->actingAs($user)->post(route('orders.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 1]],
        'payment' => 'cash',
    ]);

    $this->actingAs($user)->delete(route('products.destroy', $product))->assertRedirect();

    expect(Product::count())->toBe(0)
        ->and(Order::sole()->items->first()->name)->toBe($product->name);

    $this->actingAs($user)->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page->has('data.inventory', 0));
});

test('an owner cannot edit or delete another store\'s product', function () {
    [$user] = ownerWithStore();
    [, $other] = ownerWithStore();
    $product = stockedProduct($other);

    $this->actingAs($user)->patch(route('products.update', $product), [
        'name' => 'Hijacked',
        'price' => '1',
        'low_stock_threshold' => 1,
    ])->assertNotFound();
    $this->actingAs($user)->delete(route('products.destroy', $product))->assertNotFound();
    $this->actingAs($user)->post(route('products.adjust', $product), ['type' => 'add', 'quantity' => 1])->assertNotFound();
});

test('stock can be added to, removed from or set', function () {
    [$user, $store] = ownerWithStore();
    $product = stockedProduct($store, ['stock' => 10]);

    $this->actingAs($user)->post(route('products.adjust', $product), ['type' => 'add', 'quantity' => 15]);
    expect($product->refresh()->stock)->toBe(25);

    $this->actingAs($user)->post(route('products.adjust', $product), ['type' => 'remove', 'quantity' => 5]);
    expect($product->refresh()->stock)->toBe(20);

    $this->actingAs($user)->post(route('products.adjust', $product), ['type' => 'set', 'quantity' => 0]);
    expect($product->refresh()->stock)->toBe(0);
});

test('stock cannot go below zero', function () {
    [$user, $store] = ownerWithStore();
    $product = stockedProduct($store, ['stock' => 3]);

    $this->actingAs($user)->post(route('products.adjust', $product), ['type' => 'remove', 'quantity' => 4])
        ->assertSessionHasErrors('quantity');

    expect($product->refresh()->stock)->toBe(3);
});

test('starter packs load once and start with no stock', function () {
    [$user, $store] = ownerWithStore();

    $this->actingAs($user)->post(route('starter-packs.load'), ['packs' => ['beverages', 'eload']])
        ->assertSessionHasNoErrors();

    $count = Product::count();

    expect($count)->toBeGreaterThan(0)
        ->and(Product::where('store_id', $store->id)->where('stock', '>', 0)->count())->toBe(0)
        ->and(Product::where('name', 'Load 50')->exists())->toBeTrue();

    $this->actingAs($user)->post(route('starter-packs.load'), ['packs' => ['beverages', 'eload']]);

    expect(Product::count())->toBe($count);
});

test('unknown starter packs are rejected', function () {
    [$user] = ownerWithStore();

    $this->actingAs($user)->post(route('starter-packs.load'), ['packs' => ['nope']])
        ->assertSessionHasErrors('packs.0');
});

test('refunding a paid order puts the stock back and drops it from sales', function () {
    [$user, $store] = ownerWithStore();
    $product = stockedProduct($store);

    $this->actingAs($user)->post(route('orders.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 4]],
        'payment' => 'gcash',
    ]);

    $order = Order::sole();

    $this->actingAs($user)->post(route('orders.refund', $order))->assertSessionHasNoErrors();

    expect($order->refresh()->status)->toBe(OrderStatus::Refunded)
        ->and($product->refresh()->stock)->toBe(10);

    $this->actingAs($user)->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page
            ->where('data.todaysSalesCents', 0)
            ->where('data.orders.0.status', 'Refunded'));
});

test('voiding a pending utang order clears it from the suki\'s balance', function () {
    [$user, $store] = ownerWithStore();
    $product = stockedProduct($store);

    $this->actingAs($user)->post(route('orders.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 2]],
        'payment' => 'utang',
        'customer_name' => 'Kuya Ben',
    ]);

    $this->actingAs($user)->post(route('orders.refund', Order::sole()));

    expect($product->refresh()->stock)->toBe(10);

    $this->actingAs($user)->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page->has('data.utang', 0));
});

test('an order cannot be refunded twice', function () {
    [$user, $store] = ownerWithStore();
    $product = stockedProduct($store);

    $this->actingAs($user)->post(route('orders.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 1]],
        'payment' => 'cash',
    ]);
    $order = Order::sole();

    $this->actingAs($user)->post(route('orders.refund', $order));
    $this->actingAs($user)->post(route('orders.refund', $order))->assertSessionHasErrors('order');

    expect($product->refresh()->stock)->toBe(10);
});

test('an owner cannot refund another store\'s order', function () {
    [$user] = ownerWithStore();
    [, $other] = ownerWithStore();
    $order = Order::factory()->create(['store_id' => $other->id]);

    $this->actingAs($user)->post(route('orders.refund', $order))->assertNotFound();
});

test('sales between midnight and 8 AM Manila time count as today', function () {
    [$user, $store] = ownerWithStore();

    $this->travelTo(Carbon::parse('2026-12-14 10:00', 'Asia/Manila'));

    foreach ([
        ['2026-12-14 06:00', 1000],   // early today
        ['2026-12-13 23:00', 2000],   // late yesterday
    ] as [$when, $cents]) {
        Order::factory()->create([
            'store_id' => $store->id,
            'status' => OrderStatus::Paid,
            'subtotal_cents' => $cents,
            'vat_cents' => 0,
            'total_cents' => $cents,
            'created_at' => Carbon::parse($when, 'Asia/Manila')->utc(),
        ]);
    }

    $this->actingAs($user)->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page
            ->where('data.todaysSalesCents', 1000)
            ->where('data.ordersCount', 1)
            ->where('data.yesterdaySalesCents', 2000)
            ->where('data.hourly.0.hour', 6));
});

test('the hourly chart stretches for early and late sales', function () {
    [$user, $store] = ownerWithStore();

    $this->travelTo(Carbon::parse('2026-12-14 23:30', 'Asia/Manila'));

    Order::factory()->create([
        'store_id' => $store->id,
        'status' => OrderStatus::Paid,
        'subtotal_cents' => 500,
        'vat_cents' => 0,
        'total_cents' => 500,
        'created_at' => Carbon::parse('2026-12-14 22:15', 'Asia/Manila')->utc(),
    ]);

    $this->actingAs($user)->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page
            ->where('data.hourly.0.hour', 8)
            ->where('data.hourly.14.hour', 22)
            ->where('data.hourly.14.cents', 500));
});

test('utang sales are refused when the store has turned utang off', function () {
    [$user, $store] = ownerWithStore();
    $store->update(['utang_enabled' => false]);
    $product = stockedProduct($store);

    $this->actingAs($user)->post(route('orders.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 1]],
        'payment' => 'utang',
        'customer_name' => 'Ate Rose',
    ])->assertSessionHasErrors('payment');

    expect(Order::count())->toBe(0)
        ->and($product->refresh()->stock)->toBe(10);

    $this->actingAs($user)->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page->where('store.utangEnabled', false));
});

test('a sale is refused when the price changed since the basket was built', function () {
    [$user, $store] = ownerWithStore();
    $product = stockedProduct($store, ['price_cents' => 2000]);

    $this->actingAs($user)->post(route('orders.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 2]],
        'payment' => 'cash',
        'expected_total_cents' => 3200,
    ])->assertSessionHasErrors('items');

    expect(Order::count())->toBe(0)
        ->and($product->refresh()->stock)->toBe(10);

    $this->actingAs($user)->post(route('orders.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 2]],
        'payment' => 'cash',
        'expected_total_cents' => 4000,
    ])->assertSessionDoesntHaveErrors();

    expect(Order::count())->toBe(1);
});

test('suki names match without regard to capitals', function () {
    [$user, $store] = ownerWithStore();
    $product = stockedProduct($store);

    foreach (['Ate Rose', 'ate rose  '] as $name) {
        $this->actingAs($user)->post(route('orders.store'), [
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
            'payment' => 'utang',
            'customer_name' => $name,
        ]);
    }

    expect(Customer::count())->toBe(1)
        ->and(Order::count())->toBe(2);
});

test('products cannot be free', function () {
    [$user] = ownerWithStore();

    $this->actingAs($user)->post(route('products.store'), [
        'name' => 'Freebie',
        'price' => '0',
        'stock' => 5,
    ])->assertSessionHasErrors('price');
});

test('a settled utang order still counts as utang in the payment mix', function () {
    [$user, $store] = ownerWithStore();
    $product = stockedProduct($store);

    $this->actingAs($user)->post(route('orders.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 1]],
        'payment' => 'utang',
        'customer_name' => 'Kuya Ben',
    ]);

    $this->actingAs($user)->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page
            ->where('data.utangTodayCents', 1600)
            ->where('data.payments.utang', 1));

    $this->actingAs($user)->post(route('utang.settle', Customer::sole()));

    $this->actingAs($user)->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page
            ->where('data.utangTodayCents', 0)
            ->where('data.payments.utang', 1)
            ->where('data.payments.cash', 0)
            ->where('data.orders.0.payment', 'Utang (paid)'));
});

test('orders are listed 25 to a page', function () {
    [$user, $store] = ownerWithStore();

    Order::factory()->count(30)->create(['store_id' => $store->id]);

    $this->actingAs($user)->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page
            ->has('data.orders', 25)
            ->where('data.ordersPage', 1)
            ->where('data.ordersLastPage', 2));

    $this->actingAs($user)->get(route('dashboard', ['orders_page' => 2]))
        ->assertInertia(fn ($page) => $page
            ->has('data.orders', 5)
            ->where('data.ordersPage', 2));
});

test('the product list can be searched and is capped', function () {
    [$user, $store] = ownerWithStore();

    stockedProduct($store, ['name' => 'Coke Mismo', 'stock' => 2]);
    stockedProduct($store, ['name' => 'Sprite Mismo']);
    Product::factory()->count(110)->create(['store_id' => $store->id, 'stock' => 50, 'low_stock_threshold' => 5]);

    $this->actingAs($user)->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page
            ->has('data.inventory', 100)
            ->where('data.productCount', 112)
            ->where('data.lowStockCount', 1)
            ->where('data.lowStock.0.name', 'Coke Mismo'));

    $this->actingAs($user)->get(route('dashboard', ['q' => 'mismo']))
        ->assertInertia(fn ($page) => $page
            ->has('data.inventory', 2)
            ->where('data.inventoryMatches', 2)
            ->where('data.lowStockCount', 1));
});

test('refunding a cash sale removes only its payments from collections', function () {
    [$user, $store] = ownerWithStore();
    $product = stockedProduct($store);
    $this->actingAs($user);

    foreach (['cash', 'gcash'] as $method) {
        $this->post(route('orders.store'), [
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
            'payment' => $method,
        ])->assertSessionHasNoErrors();
    }

    $this->get('/dashboard')->assertInertia(fn ($page) => $page->where('data.collectedTodayCents', 3200));
    $this->post(route('orders.refund', Order::oldest('id')->firstOrFail()))->assertSessionHasNoErrors();
    $this->get('/dashboard')->assertInertia(fn ($page) => $page->where('data.collectedTodayCents', 1600));
});

test('refunding a settled tab excludes every installment and preserves the suki history', function () {
    [$user, $store] = ownerWithStore();
    $product = stockedProduct($store);
    $this->actingAs($user)->post(route('orders.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 2]],
        'payment' => 'utang',
        'customer_name' => 'Ate Rose',
    ])->assertSessionHasNoErrors();

    $suki = Customer::sole();
    $url = route('utang.payments', $suki);
    $this->post($url, ['amount' => 12, 'method' => 'maya'])->assertSessionHasNoErrors();
    $this->get('/dashboard')->assertInertia(fn ($page) => $page
        ->where('data.collectedTodayCents', 1200)
        ->where('data.utang.0.balanceCents', 2000));

    $this->post($url, ['amount' => 20, 'method' => 'cash'])->assertSessionHasNoErrors();
    $this->get(route('customers.show', $suki))->assertInertia(fn ($page) => $page
        ->where('customer.balanceCents', 0)->where('orders.0.status', 'Paid')->has('payments', 2));
    $this->get('/dashboard')->assertInertia(fn ($page) => $page->where('data.collectedTodayCents', 3200));

    $this->post(route('orders.refund', Order::sole()))->assertSessionHasNoErrors();
    $this->get('/dashboard')->assertInertia(fn ($page) => $page
        ->where('data.collectedTodayCents', 0)->where('data.todaysSalesCents', 0)->has('data.utang', 0));
    $this->get(route('customers.show', $suki))->assertInertia(fn ($page) => $page
        ->where('orders.0.status', 'Refunded')->has('payments', 2));
    expect($product->refresh()->stock)->toBe(10);
});
