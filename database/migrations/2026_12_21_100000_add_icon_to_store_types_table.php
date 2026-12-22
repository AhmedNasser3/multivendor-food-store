<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('store_types', function (Blueprint $table) {
            $table->string('icon', 30)->default('grid')->after('name_en');
        });

        $icons = [
            'مطعم' => 'utensils', 'مقهى' => 'coffee', 'مشويات' => 'flame', 'مندي' => 'bowl',
            'أكل شعبي' => 'bowl', 'وجبات سريعة' => 'burger', 'حلويات' => 'cake',
            'سوبر ماركت' => 'cart', 'صيدلية' => 'pill', 'خدمات' => 'wrench',
        ];
        foreach ($icons as $name => $icon) {
            DB::table('store_types')->where('name', $name)->update(['icon' => $icon]);
        }
    }

    public function down(): void
    {
        Schema::table('store_types', function (Blueprint $table) {
            $table->dropColumn('icon');
        });
    }
};
