<?php

namespace App\Support;

use App\Enums\StarterPack;
use App\Models\Store;

class StarterPacks
{
    /**
     * Common tindahan items per pack as [name, price in pesos]. Prices are
     * typical shelf prices to start from; owners can edit them afterwards.
     *
     * @return array<string, list<array{string, int}>>
     */
    public static function catalogue(): array
    {
        return [
            StarterPack::Beverages->value => [
                ['Coke Mismo', 20],
                ['Sprite Mismo', 20],
                ['Bottled Water 500ml', 15],
                ['Juice Drink 250ml', 12],
                ['Coffee 3-in-1', 8],
                ['Powdered Milk Sachet', 10],
            ],
            StarterPack::Canned->value => [
                ['Canned Sardines', 25],
                ['Corned Beef', 45],
                ['Instant Noodles', 15],
                ['Soy Sauce 350ml', 25],
                ['Vinegar 350ml', 20],
                ['Cooking Oil Sachet', 12],
            ],
            StarterPack::Snacks->value => [
                ['Chicharon Pack', 25],
                ['Boy Bawang', 12],
                ['Skyflakes Pack', 10],
                ['Piattos', 20],
                ['Candy (3 pcs)', 5],
                ['Chocolate Bar', 15],
            ],
            StarterPack::ELoad->value => [
                ['Load 10', 10],
                ['Load 30', 30],
                ['Load 50', 50],
                ['Load 100', 100],
            ],
        ];
    }

    /**
     * Add the chosen packs' products to the store. Products start with no
     * stock, and names the store already has are skipped, so this is safe to
     * run more than once.
     *
     * @param  list<string>  $packs
     * @return int Number of products added
     */
    public static function load(Store $store, array $packs): int
    {
        $catalogue = self::catalogue();
        $existing = $store->products()->pluck('name')->map(fn (string $name) => mb_strtolower($name))->all();
        $added = 0;

        foreach ($packs as $pack) {
            foreach ($catalogue[$pack] ?? [] as [$name, $pesos]) {
                if (in_array(mb_strtolower($name), $existing, true)) {
                    continue;
                }

                $store->products()->create([
                    'name' => $name,
                    'price_cents' => $pesos * 100,
                    'stock' => 0,
                    'low_stock_threshold' => 5,
                ]);

                $existing[] = mb_strtolower($name);
                $added++;
            }
        }

        return $added;
    }
}
