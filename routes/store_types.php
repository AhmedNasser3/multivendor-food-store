<?php

use App\Http\Controllers\Api\Admin\StoreTypeController;
use Illuminate\Support\Facades\Route;

// عام: صفحة تسجيل المتجر
Route::get('store-types', [StoreTypeController::class, 'active']);

// الأدمن: إدارة الأقسام
Route::prefix('admin/store-types')
    ->middleware(['auth:sanctum', 'platform.admin:platform.stores.manage'])
    ->group(function () {
        Route::get('/', [StoreTypeController::class, 'index']);
        Route::post('/', [StoreTypeController::class, 'store']);
        Route::put('reorder', [StoreTypeController::class, 'reorder']);
        Route::patch('{storeType}', [StoreTypeController::class, 'update']);
        Route::delete('{storeType}', [StoreTypeController::class, 'destroy']);
    });
