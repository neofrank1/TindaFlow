<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\SuperadminLoginController;
use App\Http\Controllers\UtangController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware('guest')->group(function () {
    Route::get('superadmin/login', [SuperadminLoginController::class, 'create'])->name('superadmin.login');
    Route::post('superadmin/login', [SuperadminLoginController::class, 'store'])->middleware('throttle:5,1')->name('superadmin.login.store');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::post('orders', [OrderController::class, 'store'])->name('orders.store');
    Route::post('products', [ProductController::class, 'store'])->name('products.store');
    Route::post('products/{product}/restock', [ProductController::class, 'restock'])->name('products.restock');
    Route::post('utang/{customer}/settle', [UtangController::class, 'settle'])->name('utang.settle');
});

Route::middleware(['auth', 'verified', 'superadmin'])->group(function () {
    Route::inertia('superadmin', 'superadmin')->name('superadmin');
});

require __DIR__.'/settings.php';
