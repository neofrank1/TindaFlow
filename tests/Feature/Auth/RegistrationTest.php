<?php

use App\Enums\Plan;
use App\Models\User;
use Laravel\Fortify\Features;

beforeEach(function () {
    $this->skipUnlessFortifyHas(Features::registration());
});

test('registration screen can be rendered', function () {
    $response = $this->get(route('register'));

    $response->assertOk();
});

/**
 * @return array<string, mixed>
 */
function registrationPayload(array $overrides = []): array
{
    return [
        'name' => 'Marites Santos',
        'email' => 'marites@example.com',
        'mobile' => '917 842 9104',
        'password' => 'password',
        'password_confirmation' => 'password',
        'store_name' => 'Marites Sari-Sari',
        'business_type' => 'sari_sari',
        'location' => 'Mandaue City, Cebu',
        'gcash_number' => '0917 842 9104',
        'starter_packs' => ['beverages', 'snacks'],
        'utang_enabled' => true,
        'low_stock_alerts' => false,
        'plan' => 'pro',
        'billing_cycle' => 'annual',
        ...$overrides,
    ];
}

test('new users can register with a store', function () {
    $response = $this->post(route('register.store'), registrationPayload());

    $this->assertAuthenticated();
    $response->assertRedirect(route('dashboard', absolute: false));

    $user = User::firstWhere('email', 'marites@example.com');
    $store = $user->store;

    expect($user->mobile)->toBe('+639178429104')
        ->and($store->name)->toBe('Marites Sari-Sari')
        ->and($store->code)->toStartWith('TF-')
        ->and($store->gcash_number)->toBe('+639178429104')
        ->and($store->starter_packs)->toBe(['beverages', 'snacks'])
        ->and($store->low_stock_alerts)->toBeFalse()
        ->and($store->plan)->toBe(Plan::Pro)
        ->and($store->onTrial())->toBeTrue();
});

test('the starter plan has no trial', function () {
    $this->post(route('register.store'), registrationPayload(['plan' => 'starter']));

    expect(User::firstWhere('email', 'marites@example.com')->store->onTrial())->toBeFalse();
});

test('registration needs a store name and a valid mobile number', function () {
    $response = $this->post(route('register.store'), registrationPayload([
        'store_name' => '',
        'mobile' => '12345',
    ]));

    $response->assertSessionHasErrors(['store_name', 'mobile']);
    $this->assertGuest();
    expect(User::count())->toBe(0);
});

test('a mobile number can only be used once', function () {
    User::factory()->create(['mobile' => '+639178429104']);

    $this->post(route('register.store'), registrationPayload())
        ->assertSessionHasErrors('mobile');
});
