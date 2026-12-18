<?php

namespace App\Models;

use App\Enums\OrderStatus;
use Database\Factories\OrderFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $store_id
 * @property int|null $customer_id
 * @property int|null $cashier_id
 * @property OrderStatus $status
 * @property int $subtotal_cents
 * @property int $vat_cents
 * @property int $total_cents
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'store_id',
    'customer_id',
    'cashier_id',
    'status',
    'subtotal_cents',
    'vat_cents',
    'total_cents',
])]
class Order extends Model
{
    /** @use HasFactory<OrderFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class,
            'subtotal_cents' => 'integer',
            'vat_cents' => 'integer',
            'total_cents' => 'integer',
        ];
    }

    public function balanceCents(): int
    {
        if (array_key_exists('payments_sum_amount_cents', $this->attributes)) {
            $paid = $this->attributes['payments_sum_amount_cents'];
        } elseif ($this->relationLoaded('payments')) {
            $paid = $this->payments->sum('amount_cents');
        } else {
            $paid = $this->payments()->sum('amount_cents');
        }

        return max(0, $this->total_cents - (int) $paid);
    }

    /**
     * @return BelongsTo<Customer, $this>
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function cashier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cashier_id');
    }

    /**
     * @return HasMany<OrderItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /**
     * @return HasMany<Payment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class)
            ->withAttributes(['store_id' => $this->store_id], asConditions: false);
    }
}
