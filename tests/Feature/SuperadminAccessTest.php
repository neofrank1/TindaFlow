<?php

use App\Enums\OrderStatus;
use App\Enums\Plan;
use App\Models\Order;
use App\Models\Store;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to the superadmin login page', function () {
    $response = $this->get(route('superadmin'));

    $response->assertRedirect(route('superadmin.login'));
});

test('ordinary users cannot access the superadmin dashboard', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('superadmin'))
        ->assertForbidden();
});

test('approved superadmins can sign in and access the dashboard', function () {
    $user = User::factory()->create(['is_superadmin' => true]);

    $response = $this->post(route('superadmin.login.store'), [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $response->assertRedirect(route('superadmin', absolute: false));
    $this->assertAuthenticatedAs($user);
    $this->get(route('superadmin'))->assertOk();
});

test('ordinary users cannot sign in through the superadmin login page', function () {
    $user = User::factory()->create();

    $this->from(route('superadmin.login'))
        ->post(route('superadmin.login.store'), [
            'email' => $user->email,
            'password' => 'password',
        ])
        ->assertRedirect(route('superadmin.login'))
        ->assertSessionHasErrors('email');

    $this->assertGuest();
});

test('superadmin console receives live store metrics and excludes refunded orders from 30d GMV', function () {
    $admin = User::factory()->create(['is_superadmin' => true]);
    $starterStore = Store::factory()->create(['plan' => Plan::Starter, 'location' => 'Mandaue City']);
    $proStore = Store::factory()->create(['plan' => Plan::Pro, 'location' => 'Cebu City']);

    Order::factory()->create([
        'store_id' => $starterStore->id,
        'status' => OrderStatus::Paid,
        'total_cents' => 25000,
    ]);
    Order::factory()->create([
        'store_id' => $proStore->id,
        'status' => OrderStatus::Refunded,
        'total_cents' => 99900,
    ]);

    $this->actingAs($admin)
        ->get(route('superadmin'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('superadmin')
            ->where('metrics.activeStores', 2)
            ->where('metrics.proStores', 1)
            ->where('metrics.pendingUpgradesCount', 1)
            ->where('metrics.gmv30dCents', 25000)
            ->has('stores', 2)
            ->has('pendingUpgrades', 1)
            ->where('pendingUpgrades.0.id', $starterStore->id));
});

test('superadmin can toggle maintenance mode and approve pro upgrades', function () {
    $admin = User::factory()->create(['is_superadmin' => true]);
    $store = Store::factory()->create([
        'plan' => Plan::Starter,
        'trial_ends_at' => now()->addDays(14),
    ]);

    $this->actingAs($admin)
        ->post(route('superadmin.maintenance'), ['enabled' => true])
        ->assertRedirect();

    expect(Cache::get('tindaflow.maintenance_mode'))->toBeTrue();

    $this->actingAs($admin)
        ->post(route('superadmin.stores.approve-pro', $store))
        ->assertRedirect();

    $store->refresh();
    expect($store->plan)->toBe(Plan::Pro)
        ->and($store->trial_ends_at)->toBeNull();
});

test('ordinary users cannot toggle maintenance mode or approve pro upgrades', function () {
    $user = User::factory()->create();
    $store = Store::factory()->create(['plan' => Plan::Starter]);

    $this->actingAs($user)
        ->post(route('superadmin.maintenance'), ['enabled' => true])
        ->assertForbidden();

    $this->actingAs($user)
        ->post(route('superadmin.stores.approve-pro', $store))
        ->assertForbidden();

    expect($store->fresh()->plan)->toBe(Plan::Starter);
});
