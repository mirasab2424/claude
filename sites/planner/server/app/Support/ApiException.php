<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;
use RuntimeException;

/** Ошибка, понятная клиенту: код для программы и текст для человека. */
class ApiException extends RuntimeException
{
    public function __construct(public int $status, public string $errorCode, string $message)
    {
        parent::__construct($message);
    }

    public function report(): bool
    {
        return true;
    }

    public function render(): JsonResponse
    {
        return self::json($this->status, $this->errorCode, $this->getMessage());
    }

    public static function json(int $status, string $code, string $message, array $fields = []): JsonResponse
    {
        return response()->json(['error' => ['code' => $code, 'message' => $message] + ($fields ? ['fields' => $fields] : [])], $status);
    }
}
