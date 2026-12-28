<?php

namespace App\Http\Controllers;

use App\Support\ApiException;
use App\Support\Time;
use App\Sync\Schema;
use App\Sync\Starter;
use App\Sync\SyncService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DataController
{
    public function __construct(private SyncService $sync) {}

    public function sync(Request $request): JsonResponse
    {
        $data = $request->validate(['cursor' => ['required', 'integer', 'min:0'], 'changes' => ['nullable', 'array']]);
        // Вложенные JSON-значения берём из исходного тела: в массивах PHP {} и [] неразличимы.
        $body = json_decode($request->getContent());
        $changes = array_map(fn ($rows) => is_array($rows) ? array_map(fn ($row) => is_object($row) ? (array) $row : $row, $rows) : $rows, (array) ($body->changes ?? []));
        $count = 0;
        foreach ($changes as $table => $rows) {
            if (! in_array($table, Schema::tables(), true) || ! is_array($rows)) {
                throw new ApiException(422, 'invalid', "Неизвестная таблица: $table");
            }
            $count += count($rows);
        }
        if ($count > SyncService::MAX_IN) {
            throw new ApiException(422, 'too_many', 'Слишком много изменений за один раз');
        }

        $userId = $request->attributes->get('user_id');
        $rejected = $changes ? $this->sync->push($userId, $changes) : [];

        return response()->json($this->sync->pull($userId, (int) $data['cursor']) + ['rejected' => $rejected, 'server_time' => Time::now()]);
    }

    public function loadTestData(Request $request, Starter $starter): JsonResponse
    {
        $today = $request->input('today');
        if (! Time::isDate($today)) {
            throw new ApiException(422, 'invalid', 'Нужен сегодняшний день в виде ГГГГ-ММ-ДД');
        }

        return response()->json(['ok' => true, 'count' => $starter->loadTestData($request->attributes->get('user_id'), $today)]);
    }

    public function wipeTestData(Request $request, Starter $starter): JsonResponse
    {
        return response()->json(['ok' => true, 'count' => $starter->wipeTestData($request->attributes->get('user_id'))]);
    }

    public function export(Request $request): JsonResponse
    {
        return response()->json(['exported_at' => Time::now(), 'contract' => 1, 'tables' => $this->sync->all($request->attributes->get('user_id'))], 200, [], JSON_UNESCAPED_UNICODE)
            ->header('Content-Disposition', 'attachment; filename="planner-'.substr(Time::now(), 0, 10).'.json"');
    }
}
