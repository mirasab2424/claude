<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('goals', function (Blueprint $table) {
            $table->unsignedInteger('estimate_minutes')->nullable(); // сколько времени займёт вся задача
        });

        // Свободное время на неделю. Нет записи — берётся последняя предыдущая неделя. Всегда приватно.
        Schema::create('week_budgets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('week'); // понедельник
            $table->unsignedInteger('minutes');
            $table->timestamps();
            $table->unique(['user_id', 'week']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('week_budgets');
        Schema::table('goals', function (Blueprint $table) {
            $table->dropColumn('estimate_minutes');
        });
    }
};
