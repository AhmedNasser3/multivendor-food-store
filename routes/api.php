<?php

use App\Http\Controllers\Api\Admin\AdminAuthController;
use App\Http\Controllers\Api\Admin\AdminStoreController;
use App\Http\Controllers\Api\Admin\AdminUserController;
use App\Http\Controllers\Api\Customer\CustomerAuthController;
use App\Http\Controllers\Api\MeController;
use App\Http\Controllers\Api\PublicStoreController;
use App\Http\Controllers\Api\Store\StoreAuthController;
use App\Http\Controllers\Api\Store\StoreLinksController;
use App\Http\Controllers\Api\Store\StoreMenuController;
use App\Http\Controllers\Api\Store\StoreOfferController;
use App\Http\Controllers\Api\Store\StoreOperationsController;
use App\Http\Controllers\Api\Store\StoreOverviewController;
use App\Http\Controllers\Api\Store\StoreProfileController;
use App\Http\Controllers\Api\Store\StoreSalesController;
use App\Http\Controllers\Api\Store\StoreWorkspaceController;
use Illuminate\Support\Facades\Route;

Route::get('/me', [MeController::class, 'show']);

// صفحات العميل: من غير تسجيل دخول
Route::prefix('public')->middleware('throttle:120,1')->group(function () {
    Route::get('home', [PublicStoreController::class, 'home']);
    Route::get('stores/{slug}', [PublicStoreController::class, 'show']);
});

Route::prefix('customer')->group(function () {
    Route::post('register', [CustomerAuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('login', [CustomerAuthController::class, 'login'])->middleware('throttle:20,1');
    Route::post('logout', [CustomerAuthController::class, 'logout']);
});

Route::prefix('store')->group(function () {
    Route::post('register', [StoreAuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('login', [StoreAuthController::class, 'login'])->middleware('throttle:20,1');
    Route::post('logout', [StoreAuthController::class, 'logout']);

    Route::middleware('auth:sanctum')->group(function () {
        // الرئيسية: الإحصائيات والماليات
        Route::get('my/overview', StoreOverviewController::class)->middleware('throttle:60,1');

        Route::get('my/profile', [StoreProfileController::class, 'show']);
        Route::get('my/operations', [StoreOperationsController::class, 'show']);
        Route::put('my/operations', [StoreOperationsController::class, 'update'])->middleware('throttle:30,1');
        Route::prefix('my/menu')->middleware('throttle:60,1')->group(function () {
            Route::get('/', [StoreMenuController::class, 'index']);
            Route::post('reorder', [StoreMenuController::class, 'reorder']);
            Route::post('categories/{id?}', [StoreMenuController::class, 'saveCategory'])->whereNumber('id');
            Route::delete('categories/{id}', [StoreMenuController::class, 'deleteCategory'])->whereNumber('id');
            Route::post('products/{id?}', [StoreMenuController::class, 'saveProduct'])->whereNumber('id');
            Route::delete('products/{id}', [StoreMenuController::class, 'deleteProduct'])->whereNumber('id');
        });

        Route::prefix('my/offers')->middleware('throttle:60,1')->group(function () {
            Route::get('/', [StoreOfferController::class, 'index']);
            Route::post('{id}/toggle', [StoreOfferController::class, 'toggle'])->whereNumber('id');
            Route::post('{id?}', [StoreOfferController::class, 'save'])->whereNumber('id');
            Route::delete('{id}', [StoreOfferController::class, 'destroy'])->whereNumber('id');
        });

        // الطلبات والعملاء
        Route::get('my/orders', [StoreSalesController::class, 'orders']);
        Route::get('my/orders/{id}', [StoreSalesController::class, 'order'])->whereNumber('id');
        Route::patch('my/orders/{id}/status', [StoreSalesController::class, 'status'])
            ->whereNumber('id')->middleware('throttle:60,1');
        Route::get('my/customers', [StoreSalesController::class, 'customers']);

        Route::get('my/links', [StoreLinksController::class, 'show']);
        Route::put('my/links', [StoreLinksController::class, 'update'])->middleware('throttle:20,1');

        // POST مش PUT عشان PHP يقرا الملفات
        Route::post('my/profile', [StoreProfileController::class, 'update'])->middleware('throttle:20,1');
    });

    Route::get('{store}', [StoreWorkspaceController::class, 'show'])
        ->whereNumber('store')->middleware(['auth:sanctum', 'store.member']);
});

Route::prefix('admin')->group(function () {
    Route::post('register', [AdminAuthController::class, 'register'])->middleware('throttle:5,1');
    Route::post('login', [AdminAuthController::class, 'login'])->middleware('throttle:20,1');
    Route::post('logout', [AdminAuthController::class, 'logout']);

    Route::middleware(['auth:sanctum', 'platform.admin:platform.stores.manage'])->group(function () {
        Route::get('stores', [AdminStoreController::class, 'index']);
        Route::patch('stores/{store}/status', [AdminStoreController::class, 'status']);
        Route::delete('stores/{store}', [AdminStoreController::class, 'destroy']);

        // إدارة المتجر بالكامل من لوحة الأدمن
        require __DIR__ . '/admin_store.php';
    });

    Route::middleware(['auth:sanctum', 'platform.admin:platform.users.manage'])->group(function () {
        Route::get('users', [AdminUserController::class, 'index']);
        Route::get('users/options', [AdminUserController::class, 'options']);
        Route::patch('users/{user}/active', [AdminUserController::class, 'active']);
        Route::put('users/{user}/stores/{store}', [AdminUserController::class, 'setStore']);
        Route::delete('users/{user}/stores/{store}', [AdminUserController::class, 'removeStore']);
    });

    Route::put('users/{user}/platform-role', [AdminUserController::class, 'platformRole'])
        ->middleware(['auth:sanctum', 'platform.admin:platform.admins.manage']);
});

require __DIR__ . '/store_types.php';
require __DIR__ . '/shop.php';