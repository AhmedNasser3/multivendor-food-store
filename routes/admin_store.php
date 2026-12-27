<?php

use App\Http\Controllers\Api\Admin\StoreManageController as Manage;
use App\Http\Controllers\Api\Admin\StoreOrderController as Orders;
use Illuminate\Support\Facades\Route;

// لازم الملف ده يتعمله require جوه نفس جروب راوتس الأدمن (نفس الـ middleware والـ prefix)
Route::prefix('stores/{store}')->whereNumber(['store', 'id'])->group(function () {
    Route::get('manage', [Manage::class, 'show']);
    Route::patch('manage', [Manage::class, 'update']);

    Route::get('r/{resource}', [Manage::class, 'index']);
    Route::post('r/{resource}', [Manage::class, 'store']);
    Route::patch('r/{resource}/{id}', [Manage::class, 'edit']);
    Route::delete('r/{resource}/{id}', [Manage::class, 'destroy']);

    Route::get('orders', [Orders::class, 'index']);
    Route::post('orders', [Orders::class, 'store']);
    Route::get('orders/{id}', [Orders::class, 'show']);
    Route::patch('orders/{id}', [Orders::class, 'update']);
    Route::delete('orders/{id}', [Orders::class, 'destroy']);
});
