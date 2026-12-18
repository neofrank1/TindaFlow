<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\SuperadminController;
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
    Route::middleware('throttle:120,1')->group(function () {
        Route::post('orders', [OrderController::class, 'store'])->name('orders.store');
        Route::post('products', [ProductController::class, 'store'])->name('products.store');
        Route::post('orders/{order}/refund', [OrderController::class, 'refund'])->name('orders.refund');
        Route::post('starter-packs', [ProductController::class, 'loadStarterPacks'])->name('starter-packs.load');
        Route::patch('products/{product}', [ProductController::class, 'update'])->name('products.update');
        Route::delete('products/{product}', [ProductController::class, 'destroy'])->name('products.destroy');
        Route::post('products/{product}/stock', [ProductController::class, 'adjust'])->name('products.adjust');
        Route::post('products/{product}/restock', [ProductController::class, 'restock'])->name('products.restock');
        Route::post('utang/{customer}/settle', [UtangController::class, 'settle'])->name('utang.settle');
    });
});

Route::middleware(['auth', 'verified', 'superadmin'])->group(function () {
    Route::get('superadmin', [SuperadminController::class, 'index'])->name('superadmin');
    Route::post('superadmin/maintenance', [SuperadminController::class, 'toggleMaintenance'])->name('superadmin.maintenance');
    Route::post('superadmin/stores/{store}/approve-pro', [SuperadminController::class, 'approvePro'])->name('superadmin.stores.approve-pro');
});

require __DIR__.'/settings.php';
