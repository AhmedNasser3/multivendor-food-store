<?php

use App\Http\Controllers\Shop\CartController;
use App\Http\Controllers\Shop\CartItemController;
use App\Http\Controllers\Shop\FavoriteStoreController;
use App\Http\Controllers\Shop\OrderController;
use Illuminate\Support\Facades\Route;

Route::prefix('shop')->group(function () {
    Route::get('products/{id}', [CartController::class, 'product']);

    Route::get('offers/{id}', [CartController::class, 'offer']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('counts', [CartController::class, 'counts']);
        Route::get('cart', [CartController::class, 'index']);
        Route::post('cart', [CartController::class, 'add']);
        Route::get('cart/{id}/options', [CartItemController::class, 'show'])->whereNumber('id');
        Route::put('cart/{id}', [CartItemController::class, 'update'])->whereNumber('id');
        Route::patch('cart/{id}', [CartController::class, 'update']);
        Route::delete('cart/{id}', [CartController::class, 'remove']);
        Route::get('wishlist', [CartController::class, 'wishlist']);
        Route::post('wishlist/{productId}', [CartController::class, 'toggleWish']);
        Route::get('favorites/stores', [FavoriteStoreController::class, 'index']);
        Route::post('favorites/stores/{slug}', [FavoriteStoreController::class, 'toggle'])
            ->middleware('throttle:60,1');
        Route::get('checkout/{storeId}', [OrderController::class, 'options']);
        Route::get('orders', [OrderController::class, 'index']);
        Route::post('orders', [OrderController::class, 'store']);
        Route::post('orders/{id}/cancel', [OrderController::class, 'cancel']);
    });
});
