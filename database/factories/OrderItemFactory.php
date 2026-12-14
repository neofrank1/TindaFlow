<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<OrderItem>
 */
class OrderItemFactory extends Factory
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
            'product_id' => Product::factory(),
            'name' => fake()->words(3, true),
            'unit_price_cents' => fake()->numberBetween(500, 50000),
            'quantity' => fake()->numberBetween(1, 5),
            'line_total_cents' => fn (array $attributes) => (int) $attributes['unit_price_cents'] * (int) $attributes['quantity'],
        ];
    }
}
