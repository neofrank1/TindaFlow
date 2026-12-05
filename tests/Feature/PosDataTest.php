<?php

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Product;
use Database\Seeders\DemoProductSeeder;

test('a category has many products', function () {
    $category = Category::factory()->create();
    Product::factory()->count(3)->create(['category_id' => $category->id]);

    expect($category->products)->toHaveCount(3)
        ->and($category->products->first()->category->is($category))->toBeTrue();
});

test('products at or below their threshold are low stock', function () {
    $low = Product::factory()->lowStock()->create();
    Product::factory()->create(['stock' => 50, 'low_stock_threshold' => 5]);

    expect($low->isLowStock())->toBeTrue()
        ->and(Product::lowStock()->pluck('id')->all())->toBe([$low->id]);
});

test('an out of stock product counts as low stock', function () {
    $product = Product::factory()->outOfStock()->create();

    expect($product->isLowStock())->toBeTrue();
});

test('deleting a product soft deletes it', function () {
    $product = Product::factory()->create();

    $product->delete();

    expect(Product::count())->toBe(0)
        ->and(Product::withTrashed()->count())->toBe(1);
});

test('an order has items, payments and a cashier', function () {
    $order = Order::factory()->create();
    OrderItem::factory()->count(2)->for($order)->create();
    Payment::factory()->for($order)->create(['method' => PaymentMethod::Gcash]);

    $order->refresh();

    expect($order->items)->toHaveCount(2)
        ->and($order->payments->first()->method)->toBe(PaymentMethod::Gcash)
        ->and($order->status)->toBe(OrderStatus::Paid)
        ->and($order->cashier)->not->toBeNull();
});

test('order totals add the vat to the subtotal', function () {
    $order = Order::factory()->create();

    expect($order->total_cents)->toBe($order->subtotal_cents + $order->vat_cents);
});

test('order items work out their line total', function () {
    $item = OrderItem::factory()->create(['unit_price_cents' => 14500, 'quantity' => 2]);

    expect($item->line_total_cents)->toBe(29000);
});

test('order items keep the product name and price after the product is removed', function () {
    $product = Product::factory()->create(['name' => 'Iced Latte', 'price_cents' => 14500]);
    $item = OrderItem::factory()->create([
        'product_id' => $product->id,
        'name' => 'Iced Latte',
        'unit_price_cents' => 14500,
        'quantity' => 2,
    ]);

    $product->forceDelete();
    $item->refresh();

    expect($item->product_id)->toBeNull()
        ->and($item->name)->toBe('Iced Latte')
        ->and($item->line_total_cents)->toBe(29000);
});

test('deleting an order removes its items and payments', function () {
    $order = Order::factory()->create();
    OrderItem::factory()->for($order)->create();
    Payment::factory()->for($order)->create();

    $order->delete();

    expect(OrderItem::count())->toBe(0)
        ->and(Payment::count())->toBe(0);
});

test('deleting a customer keeps their orders', function () {
    $customer = Customer::factory()->create();
    $order = Order::factory()->create(['customer_id' => $customer->id]);

    $customer->delete();
    $order->refresh();

    expect($order->customer_id)->toBeNull();
});

test('the demo product seeder can run more than once', function () {
    $this->seed(DemoProductSeeder::class);
    $this->seed(DemoProductSeeder::class);

    expect(Product::count())->toBe(12)
        ->and(Category::count())->toBe(3);
});
