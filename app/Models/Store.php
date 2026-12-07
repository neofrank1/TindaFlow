<?php

namespace App\Models;

use App\Enums\BillingCycle;
use App\Enums\BusinessType;
use App\Enums\Plan;
use Database\Factories\StoreFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property int $user_id
 * @property string $code
 * @property string $name
 * @property BusinessType $business_type
 * @property string|null $location
 * @property string|null $gcash_number
 * @property array<int, string> $starter_packs
 * @property bool $utang_enabled
 * @property bool $low_stock_alerts
 * @property Plan $plan
 * @property BillingCycle $billing_cycle
 * @property Carbon|null $trial_ends_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'code',
    'name',
    'business_type',
    'location',
    'gcash_number',
    'starter_packs',
    'utang_enabled',
    'low_stock_alerts',
    'plan',
    'billing_cycle',
    'trial_ends_at',
])]
class Store extends Model
{
    /** @use HasFactory<StoreFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'business_type' => BusinessType::class,
            'plan' => Plan::class,
            'billing_cycle' => BillingCycle::class,
            'starter_packs' => 'array',
            'utang_enabled' => 'boolean',
            'low_stock_alerts' => 'boolean',
            'trial_ends_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany<Product, $this>
     */
    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }

    /**
     * @return HasMany<Customer, $this>
     */
    public function customers(): HasMany
    {
        return $this->hasMany(Customer::class);
    }

    /**
     * @return HasMany<Order, $this>
     */
    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    /**
     * Make a short, unique, easy-to-read store code such as TF-4821-K9Q.
     */
    public static function generateCode(): string
    {
        do {
            $code = 'TF-'.random_int(1000, 9999).'-'.Str::upper(Str::random(3));
        } while (self::where('code', $code)->exists());

        return $code;
    }

    /**
     * Whether the store is still inside its free Pro trial.
     */
    public function onTrial(): bool
    {
        return $this->trial_ends_at !== null && $this->trial_ends_at->isFuture();
    }
}
