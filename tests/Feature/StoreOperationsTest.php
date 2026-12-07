<?php

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;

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

    $this->actingAs($user)->post(route('utang.settle', $customer))->assertForbidden();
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

    $this->actingAs($user)->post(route('products.restock', $product))->assertForbidden();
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
