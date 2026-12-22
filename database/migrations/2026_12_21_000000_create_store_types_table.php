<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // أقسام الموقع (أنواع النشاط). غير جدول categories الخاص بمنيو كل متجر.
    public function up(): void
    {
        Schema::create('store_types', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->unique();
            $table->string('name_en', 100)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0)->index();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('stores', function (Blueprint $table) {
            $table->foreignId('store_type_id')->nullable()->after('owner_id')
                ->constrained()->restrictOnDelete();
        });

        $defaults = [
            'مطعم' => 'Restaurant', 'مقهى' => 'Café', 'مشويات' => 'Grills', 'مندي' => 'Mandi',
            'أكل شعبي' => 'Traditional food', 'وجبات سريعة' => 'Fast food', 'حلويات' => 'Desserts',
            'سوبر ماركت' => 'Supermarket', 'صيدلية' => 'Pharmacy', 'خدمات' => 'Services',
        ];
        $order = 0;
        foreach ($defaults as $name => $nameEn) {
            DB::table('store_types')->insert([
                'name' => $name, 'name_en' => $nameEn, 'sort_order' => ++$order,
                'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::table('stores', function (Blueprint $table) {
            $table->dropConstrainedForeignId('store_type_id');
        });
        Schema::dropIfExists('store_types');
    }
};
