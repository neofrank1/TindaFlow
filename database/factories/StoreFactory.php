<?php

namespace Database\Factories;

use App\Enums\BillingCycle;
use App\Enums\BusinessType;
use App\Enums\Plan;
use App\Models\Store;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Store>
 */
class StoreFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'code' => Store::generateCode(),
            'name' => fake()->company().' Sari-Sari',
            'business_type' => BusinessType::SariSari,
            'location' => 'Brgy. Banilad, Mandaue City, Cebu',
            'gcash_number' => null,
            'starter_packs' => [],
            'utang_enabled' => true,
            'low_stock_alerts' => true,
            'plan' => Plan::Starter,
            'billing_cycle' => BillingCycle::Monthly,
            'trial_ends_at' => null,
        ];
    }
}
