<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('login')->unique();
            $t->string('name');
            $t->string('password');
            $t->unsignedBigInteger('rev')->default(0);
            $t->unsignedBigInteger('last_number')->default(0);
            $t->string('created_at');
        });
        Schema::create('devices', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->uuid('user_id')->index();
            $t->string('name');
            $t->string('kind');
            $t->string('token_hash')->unique();
            $t->string('last_used_at');
            $t->string('created_at');
        });
        Schema::create('pairings', function (Blueprint $t) {
            $t->string('code_hash')->primary();
            $t->uuid('user_id');
            $t->string('expires_at');
        });

        $this->table('areas', function (Blueprint $t) {
            $t->string('name');
            $t->string('color');
            $t->string('icon');
            $t->double('sort');
        });
        $this->table('tasks', function (Blueprint $t) {
            $t->unsignedBigInteger('number')->nullable();
            $t->string('title');
            $t->string('importance');
            $t->uuid('area_id')->nullable();
            $t->string('horizon');
            $t->uuid('parent_id')->nullable();
            $t->string('date')->nullable();
            $t->string('start_time')->nullable();
            $t->integer('duration_min')->nullable();
            $t->integer('remind_min')->nullable();
            $t->string('repeat_rule')->nullable();
            $t->uuid('series_id')->nullable();
            $t->string('status');
            $t->string('done_at')->nullable();
            $t->integer('moved_count');
            $t->text('notes');
            $t->uuid('place_id')->nullable();
            $t->double('sort');
        });
        $this->table('task_comments', function (Blueprint $t) {
            $t->uuid('task_id');
            $t->text('body');
            $t->integer('rating')->nullable();
        });
        $this->table('time_logs', function (Blueprint $t) {
            $t->uuid('task_id');
            $t->string('started_at');
            $t->integer('duration_sec')->nullable();
            $t->string('source');
        });
        $this->table('places', function (Blueprint $t) {
            $t->string('name');
            $t->double('lat');
            $t->double('lng');
            $t->uuid('area_id')->nullable();
            $t->text('note');
        });
        $this->table('visits', function (Blueprint $t) {
            $t->uuid('place_id');
            $t->uuid('task_id')->nullable();
            $t->string('date');
            $t->text('note');
        });
        $this->table('reviews', function (Blueprint $t) {
            $t->string('period');
            $t->string('period_start');
            $t->string('closed_at')->nullable();
            $t->integer('rating')->nullable();
            $t->text('note');
            $t->text('moved_task_ids');
        });
        $this->table('templates', function (Blueprint $t) {
            $t->string('name');
            $t->text('payload');
            $t->integer('use_count');
            $t->double('sort');
        });
        $this->table('settings', function (Blueprint $t) {
            $t->string('key');
            $t->text('value')->nullable();
        });
    }

    /** Общие поля синхронизируемых таблиц. Внешних ключей нет: записи приходят в любом порядке. */
    private function table(string $name, Closure $columns): void
    {
        Schema::create($name, function (Blueprint $t) use ($columns) {
            $t->uuid('user_id');
            $t->uuid('id');
            $columns($t);
            $t->boolean('is_test');
            $t->string('created_at');
            $t->string('updated_at');
            $t->string('deleted_at')->nullable();
            $t->unsignedBigInteger('rev');
            $t->text('field_times');
            $t->primary(['user_id', 'id']);
            $t->index(['user_id', 'rev']);
        });
    }

    public function down(): void
    {
        foreach (['settings', 'templates', 'reviews', 'visits', 'places', 'time_logs', 'task_comments', 'tasks', 'areas', 'pairings', 'devices', 'users'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
