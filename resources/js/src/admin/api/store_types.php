<?php

use App\Http\Controllers\Api\Admin\StoreTypeController;
use App\Http\Middleware\EnsurePlatformAdmin;
use Illuminate\Support\Facades\Route;

// عام: الأقسام المفعّلة
Route::get('store-types', [StoreTypeController::class, 'active']);

// لوحة الأدمن
Route::middleware(['auth:sanctum', EnsurePlatformAdmin::class])
    ->prefix('admin/store-types')
    ->controller(StoreTypeController::class)
    ->group(function () {
        Route::get('/', 'index');
        Route::post('/', 'store');
        Route::put('reorder', 'reorder');
        Route::patch('{storeType}', 'update');
        Route::delete('{storeType}', 'destroy');
    });
