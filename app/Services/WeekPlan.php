<?php

namespace App\Services;

use App\Enums\GoalStatus;
use App\Models\Goal;
use App\Models\User;
use App\Models\WeekBudget;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;

/**
 * План недели по часам: свободное время против оценок задач со сроком на этой неделе.
 * Место занимают сначала важные задачи, потом те, у которых раньше срок.
 */
class WeekPlan
{
    /** Предположение, пока пользователь не указал свои часы. */
    public const DEFAULT_MINUTES = 10 * 60;

    public const MAX_WEEK_HOURS = 168;

    public const MAX_TASK_HOURS = 1000;

    public const WITHOUT_DATE_LIMIT = 20;

    private readonly CarbonImmutable $from;

    public function __construct(private readonly User $user, CarbonImmutable $anyDay)
    {
        $this->from = $anyDay->startOfWeek();
    }

    public function data(): array
    {
        $budget = $this->budget();
        $minutes = $budget?->minutes ?? self::DEFAULT_MINUTES;
        $done = $this->user->goals()->where('status', GoalStatus::Done)
            ->whereBetween('completed_at', [$this->from, $this->from->endOfWeek()])
            ->orderBy('completed_at')->get();
        $spent = (int) $done->sum('estimate_minutes');

        $open = $this->byImportance($this->openTasks()->get());
        [$estimated, $unestimated] = $open->partition(fn (Goal $task) => $task->estimate_minutes !== null);

        $left = max(0, $minutes - $spent);
        [$fits, $overflow] = $estimated->partition(function (Goal $task) use (&$left) {
            $need = $task->remainingMinutes();
            if ($need > $left) {
                return false;
            }
            $left -= $need;

            return true;
        });

        $planned = $estimated->sum(fn (Goal $task) => $task->remainingMinutes());
        $withoutDate = $this->byImportance($this->user->goals()->whereNull('due_date')->whereIn('status', self::openStatuses())->get());

        return [
            'from' => $this->from,
            'to' => $this->from->endOfWeek(),
            'isCurrent' => $this->isCurrent(),
            'minutes' => $minutes,
            'budgetFrom' => $budget?->week,
            'isOwnBudget' => (bool) $budget?->week->isSameDay($this->from),
            'spent' => $spent,
            'planned' => $planned,
            'balance' => $minutes - $spent - $planned,
            'done' => $done,
            'fits' => $fits->values(),
            'overflow' => $overflow->values(),
            'unestimated' => $unestimated->values(),
            'withoutDate' => $withoutDate->take(self::WITHOUT_DATE_LIMIT),
            'withoutDateMore' => max(0, $withoutDate->count() - self::WITHOUT_DATE_LIMIT),
        ];
    }

    public function setBudget(int $minutes): void
    {
        $budget = $this->user->weekBudgets()->whereDate('week', $this->from)->first()
            ?? $this->user->weekBudgets()->make(['week' => $this->from]);
        $budget->fill(['minutes' => $minutes])->save();
    }

    public function setEstimate(int $id, ?int $minutes): void
    {
        $this->user->goals()->whereIn('status', self::openStatuses())->findOrFail($id)->update(['estimate_minutes' => $minutes]);
    }

    /** Переносит задачу этой недели на соседнюю, день недели сохраняется. В прошлое не переносим. */
    public function moveTask(int $id, int $weeks): void
    {
        $target = $this->from->addWeeks($weeks);
        abort_if($target->lt(CarbonImmutable::today()->startOfWeek()), 422);
        $task = $this->openTasks()->findOrFail($id);
        $task->update(['due_date' => $target->addDays($task->due_date->dayOfWeekIso - 1)]);
    }

    /** Берёт задачу без срока в эту неделю: срок — воскресенье. */
    public function takeTask(int $id): void
    {
        $this->user->goals()->whereNull('due_date')->whereIn('status', self::openStatuses())
            ->findOrFail($id)->update(['due_date' => $this->from->addDays(6)]);
    }

    /** Часы из поля ввода («1,5» или «1.5») в минуты; null — если это не число в допустимых границах. */
    public static function parseHours(mixed $value, float $min, float $max): ?int
    {
        $value = is_scalar($value) ? str_replace(',', '.', trim((string) $value)) : '';

        return is_numeric($value) && $value >= $min && $value <= $max ? (int) round($value * 60) : null;
    }

    /** Минуты числом часов для поля ввода: 90 → 1.5. */
    public static function hours(?int $minutes): ?float
    {
        return $minutes === null ? null : round($minutes / 60, 2);
    }

    public static function format(int $minutes): string
    {
        $h = intdiv($minutes, 60);
        $m = $minutes % 60;

        return trim(($h || ! $m ? "$h ч" : '').($m ? " $m мин" : ''));
    }

    private function budget(): ?WeekBudget
    {
        return $this->user->weekBudgets()->whereDate('week', '<=', $this->from)->orderByDesc('week')->first();
    }

    private function isCurrent(): bool
    {
        return $this->from->isSameDay(CarbonImmutable::today()->startOfWeek());
    }

    /** Открытые задачи со сроком на этой неделе; в текущую попадают и просроченные. */
    private function openTasks(): Builder
    {
        return $this->user->goals()->getQuery()
            ->whereIn('status', self::openStatuses())
            ->whereDate('due_date', '<=', $this->from->endOfWeek())
            ->when(! $this->isCurrent(), fn (Builder $query) => $query->whereDate('due_date', '>=', $this->from));
    }

    private function byImportance($tasks)
    {
        return $tasks->sortBy([
            fn (Goal $a, Goal $b) => $b->importance->weight() <=> $a->importance->weight(),
            fn (Goal $a, Goal $b) => $a->due_date <=> $b->due_date,
            fn (Goal $a, Goal $b) => $a->id <=> $b->id,
        ])->values();
    }

    private static function openStatuses(): array
    {
        return [GoalStatus::Planned, GoalStatus::InProgress];
    }
}
