<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('stores', fn (Blueprint $t) => $t->json('operations')->nullable());

        Schema::create('store_tables', function (Blueprint $t) {
            $t->id();
            $t->foreignId('store_id')->constrained()->cascadeOnDelete();
            $t->string('label', 30);
            $t->unsignedSmallInteger('seats')->default(4);
            $t->string('area', 50)->nullable();
            $t->boolean('is_active')->default(true);
            $t->timestamps();
            $t->unique(['store_id', 'label']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_tables');
        Schema::table('stores', fn (Blueprint $t) => $t->dropColumn('operations'));
    }
};
