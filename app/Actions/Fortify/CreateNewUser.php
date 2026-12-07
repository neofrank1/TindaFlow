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
use App\Support\PhMobile;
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
        $input['mobile'] = PhMobile::normalize($input['mobile'] ?? null);
        $input['gcash_number'] = PhMobile::normalize($input['gcash_number'] ?? null);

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
}
