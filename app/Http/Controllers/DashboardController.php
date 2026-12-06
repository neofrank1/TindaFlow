<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $store = $request->user()?->store;

        return Inertia::render('dashboard', [
            'store' => $store === null ? null : [
                'name' => $store->name,
                'code' => $store->code,
                'location' => $store->location,
                'businessType' => $store->business_type->label(),
                'plan' => $store->plan->label(),
                'trialEndsAt' => $store->trial_ends_at?->toFormattedDateString(),
            ],
        ]);
    }
}
