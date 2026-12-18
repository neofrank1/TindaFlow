<?php

namespace App\Models;

use App\Enums\OrderStatus;
use Database\Factories\CustomerFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $store_id
 * @property string $name
 * @property string|null $phone
 * @property string|null $email
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['store_id', 'name', 'phone', 'email', 'notes'])]
class Customer extends Model
{
    /** @use HasFactory<CustomerFactory> */
    use HasFactory;

    public function balanceCents(): int
    {
        $orders = $this->relationLoaded('pendingOrders')
            ? $this->pendingOrders
            : $this->pendingOrders()->where('store_id', $this->store_id)->get();

        return (int) $orders->sum(fn (Order $order) => $order->balanceCents());
    }

    /** @return HasMany<Order, $this> */
    public function pendingOrders(): HasMany
    {
        return $this->orders()->where('status', OrderStatus::Pending)
            ->withSum('payments', 'amount_cents');
    }

    /**
     * @return HasMany<Order, $this>
     */
    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }
}
