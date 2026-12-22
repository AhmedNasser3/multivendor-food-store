<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // الأموال كلها integer بالقرش (minor units) عشان نتجنب أخطاء الـ float
        Schema::create('stores', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->restrictOnDelete(); // المالك الأساسي
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->string('logo_path')->nullable();
            $table->string('cover_path')->nullable();
            $table->string('phone', 20)->nullable();
            $table->string('email')->nullable();

            // دورة حياة المتجر: pending → active → suspended / closed
            $table->string('status', 20)->default('pending');
            $table->timestamp('approved_at')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('suspension_reason')->nullable();

            // العنوان
            $table->string('city', 100)->nullable();
            $table->string('area', 100)->nullable();
            $table->string('address_line')->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();

            // الإعدادات التجارية
            $table->char('currency', 3)->default('EGP');
            $table->string('timezone', 50)->default('Africa/Cairo');
            $table->decimal('commission_rate', 5, 2)->default(10.00);
            $table->decimal('tax_rate', 5, 2)->default(0);
            $table->boolean('supports_pickup')->default(true);
            $table->boolean('supports_delivery')->default(false);
            $table->boolean('supports_dine_in')->default(false);
            $table->unsignedInteger('min_order_amount')->default(0);
            $table->unsignedInteger('delivery_fee')->default(0);
            $table->decimal('delivery_radius_km', 5, 2)->nullable();
            $table->unsignedSmallInteger('avg_prep_minutes')->default(15);
            $table->boolean('is_accepting_orders')->default(true);

            // أرقام مجمعة للعرض السريع
            $table->decimal('rating_avg', 3, 2)->default(0);
            $table->unsignedInteger('rating_count')->default(0);

            $table->timestamps();
            $table->softDeletes();

            $table->index(['status', 'city']);
        });

        // أي حد شغال في المتجر (مالك، مدير، باريستا، مسؤول منيو...). تقدر تضيف أكتر من مالك.
        Schema::create('store_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('role_id')->constrained()->restrictOnDelete();
            $table->string('status', 20)->default('active'); // active / suspended
            $table->foreignId('invited_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('joined_at')->nullable();
            $table->timestamps();

            $table->unique(['store_id', 'user_id']);
            $table->index('user_id');
        });

        Schema::create('store_invitations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_id')->constrained()->cascadeOnDelete();
            $table->string('email');
            $table->foreignId('role_id')->constrained()->restrictOnDelete();
            $table->string('token', 64)->unique();
            $table->foreignId('invited_by')->constrained('users')->cascadeOnDelete();
            $table->timestamp('expires_at');
            $table->timestamp('accepted_at')->nullable();
            $table->timestamps();

            $table->index(['store_id', 'email']);
        });

        Schema::create('store_opening_hours', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('day_of_week'); // 0 = الأحد ... 6 = السبت
            $table->time('opens_at')->nullable();
            $table->time('closes_at')->nullable();
            $table->boolean('is_closed')->default(false);
            $table->timestamps();

            $table->unique(['store_id', 'day_of_week', 'opens_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_opening_hours');
        Schema::dropIfExists('store_invitations');
        Schema::dropIfExists('store_members');
        Schema::dropIfExists('stores');
    }
};
