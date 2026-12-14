<?php

use App\Enums\OrderStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to the login page', function () {
    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('authenticated users can visit the dashboard', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->get(route('dashboard'));
    $response->assertOk();
});

test('the sidebar counts are shared with the settings pages', function () {
    $store = Store::factory()->create();
    Product::factory()->lowStock()->create(['store_id' => $store->id]);
    Order::factory()->create([
        'store_id' => $store->id,
        'customer_id' => Customer::factory()->create(['store_id' => $store->id])->id,
        'status' => OrderStatus::Pending,
        'total_cents' => 14500,
    ]);

    $this->actingAs($store->user)
        ->get(route('profile.edit'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('navCounts.lowStock', 1)
            ->where('navCounts.utangCents', 14500));
});
