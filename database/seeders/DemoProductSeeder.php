<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;

class DemoProductSeeder extends Seeder
{
    /**
     * Seed the sample sari-sari catalogue used by the landing page demo.
     *
     * Run it with: php artisan db:seed --class=DemoProductSeeder
     * It is safe to run more than once.
     */
    public function run(): void
    {
        $catalogue = [
            'Grocery' => [
                ['GRO-RICE-25', 'Premium Rice 25kg', 125000, 20],
                ['GRO-OIL-1L', 'Cooking Oil 1L', 18500, 40],
                ['GRO-SARDINES', 'Canned Sardines', 3200, 120],
                ['GRO-NOODLES', 'Instant Noodles', 1500, 200],
                ['GRO-SOY-350', 'Soy Sauce 350ml', 4800, 60],
            ],
            'Drinks' => [
                ['DRK-COFFEE-3IN1', 'Coffee 3-in-1', 800, 300],
                ['DRK-WATER-500', 'Bottled Water 500ml', 1500, 150],
                ['DRK-COKE-MISMO', 'Coke Mismo', 2000, 100],
                ['DRK-JUICE-250', 'Juice Drink 250ml', 1200, 90],
            ],
            'Snacks' => [
                ['SNK-CHICHARON', 'Chicharon Pack', 2500, 80],
                ['SNK-BOY-BAWANG', 'Boy Bawang', 1200, 100],
                ['SNK-SKYFLAKES', 'Skyflakes Pack', 1000, 120],
            ],
        ];

        foreach ($catalogue as $categoryName => $products) {
            $category = Category::firstOrCreate(['name' => $categoryName]);

            foreach ($products as [$sku, $name, $priceCents, $stock]) {
                Product::updateOrCreate(
                    ['sku' => $sku],
                    [
                        'category_id' => $category->id,
                        'name' => $name,
                        'price_cents' => $priceCents,
                        'stock' => $stock,
                        'low_stock_threshold' => 10,
                        'is_active' => true,
                    ],
                );
            }
        }
    }
}
