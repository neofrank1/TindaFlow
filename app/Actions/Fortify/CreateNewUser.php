<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Enums\BillingCycle;
use App\Enums\BusinessType;
use App\Enums\Plan;
use App\Enums\StarterPack;
use App\Models\Store;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered owner together with their store.
     *
     * @param  array<string, mixed>  $input
     */
    public function create(array $input): User
    {
        $input['mobile'] = $this->normalizeMobile($input['mobile'] ?? null);
        $input['gcash_number'] = $this->normalizeMobile($input['gcash_number'] ?? null);

        $data = Validator::make($input, [
            ...$this->profileRules(),
            'mobile' => ['required', 'string', 'regex:/^\+639\d{9}$/', Rule::unique(User::class, 'mobile')],
            'password' => $this->passwordRules(),
            'store_name' => ['required', 'string', 'max:255'],
            'business_type' => ['required', Rule::enum(BusinessType::class)],
            'location' => ['nullable', 'string', 'max:255'],
            'gcash_number' => ['nullable', 'string', 'regex:/^\+639\d{9}$/'],
            'starter_packs' => ['nullable', 'array'],
            'starter_packs.*' => ['string', Rule::enum(StarterPack::class)],
            'utang_enabled' => ['nullable', 'boolean'],
            'low_stock_alerts' => ['nullable', 'boolean'],
            'plan' => ['required', Rule::enum(Plan::class)],
            'billing_cycle' => ['required', Rule::enum(BillingCycle::class)],
        ])->validate();

        return DB::transaction(function () use ($data): User {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'mobile' => $data['mobile'],
                'password' => $data['password'],
            ]);

            $plan = Plan::from($data['plan']);

            $user->store()->create([
                'code' => Store::generateCode(),
                'name' => $data['store_name'],
                'business_type' => $data['business_type'],
                'location' => $data['location'] ?? null,
                'gcash_number' => $data['gcash_number'] ?? null,
                'starter_packs' => array_values($data['starter_packs'] ?? []),
                'utang_enabled' => (bool) ($data['utang_enabled'] ?? true),
                'low_stock_alerts' => (bool) ($data['low_stock_alerts'] ?? true),
                'plan' => $plan,
                'billing_cycle' => $data['billing_cycle'],
                'trial_ends_at' => $plan === Plan::Pro ? now()->addDays(14) : null,
            ]);

            return $user;
        });
    }

    /**
     * Turn "0917 123 4567", "917 123 4567" or "+63 917 123 4567" into +639171234567.
     * Anything that is not a valid Philippine mobile number is returned unchanged
     * so the validation rule rejects it.
     */
    private function normalizeMobile(mixed $value): mixed
    {
        if (! is_string($value) || trim($value) === '') {
            return null;
        }

        $digits = preg_replace('/\D+/', '', $value) ?? '';

        if (str_starts_with($digits, '63')) {
            $digits = substr($digits, 2);
        } elseif (str_starts_with($digits, '0')) {
            $digits = substr($digits, 1);
        }

        return preg_match('/^9\d{9}$/', $digits) === 1 ? '+63'.$digits : $value;
    }
}
