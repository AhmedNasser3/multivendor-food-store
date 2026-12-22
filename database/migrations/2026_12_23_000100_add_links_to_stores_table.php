<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $columns = [
            'whatsapp' => 20,
            'facebook_url' => 255,
            'instagram_url' => 255,
            'tiktok_url' => 255,
            'website_url' => 255,
        ];

        foreach ($columns as $name => $length) {
            if (! Schema::hasColumn('stores', $name)) {
                Schema::table('stores', function (Blueprint $table) use ($name, $length) {
                    $table->string($name, $length)->nullable();
                });
            }
        }
    }

    public function down(): void
    {
        // مش بنحذف حاجة: بعض الأعمدة كانت موجودة قبل الميجريشن ده وفيها بيانات
    }
};
