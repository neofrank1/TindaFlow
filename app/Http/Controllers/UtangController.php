<?php

namespace App\Http\Controllers;

use App\Actions\Utang\ApplyPayment;
use App\Enums\PaymentMethod;
use App\Models\Customer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UtangController extends Controller
{
    public function pay(Request $request, Customer $customer, ApplyPayment $apply): RedirectResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0', 'regex:/^\d{0,16}(?:\.\d{1,2})?$/'],
            'method' => ['required', Rule::enum(PaymentMethod::class)],
        ]);

        // Keep centavos exact without converting the submitted amount to a float.
        [$pesos, $fraction] = array_pad(explode('.', (string) $data['amount']), 2, '');
        $cents = (int) $pesos * 100 + (int) str_pad($fraction, 2, '0');
        $apply->handle($customer, PaymentMethod::from($data['method']), $cents);

        return back();
    }

    public function settle(Customer $customer, ApplyPayment $apply): RedirectResponse
    {
        $apply->handle($customer, PaymentMethod::Cash);

        return back();
    }
}
