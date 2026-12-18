<?php

namespace Database\Factories;

use App\Enums\PaymentMethod;
use App\Models\Order;
use App\Models\Payment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Payment>
 */
class PaymentFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'order_id' => Order::factory(),
            'store_id' => fn (array $attributes) => Order::whereKey($attributes['order_id'])->value('store_id'),
            'method' => PaymentMethod::Cash,
            'amount_cents' => fake()->numberBetween(1000, 100000),
            'reference' => null,
            'paid_at' => now(),
        ];
    }
}
