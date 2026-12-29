<?php

namespace App\Services;

use App\Enums\InterestStatus;
use App\Models\Interest;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * «Хочу всё»: интересов много, часов мало. Каждому интересу — короткая проба
 * на N часов, одновременно в фокусе 1–3, остальные ждут в очереди.
 */
class InterestPlan
{
    public const MAX_INTERESTS = 200;

    public function __construct(private readonly User $user) {}

    public function hours(): int
    {
        return max(1, (int) ($this->user->interest_hours ?? 5));
    }

    /** Сколько интересов держать одновременно, чтобы каждому досталось хотя бы часа два в неделю. */
    public function focusLimit(): int
    {
        return match (true) {
            $this->hours() < 4 => 1,
            $this->hours() < 6 => 2,
            default => 3,
        };
    }

    public function data(?int $minutes = null): array
    {
        $all = $this->user->interests()->with('sessions')->get();
        $focus = $all->where('status', InterestStatus::Focus)->values();
        $waiting = $all->where('status', InterestStatus::Waiting)->values();
        $left = $focus->merge($waiting)->sum(fn (Interest $i) => $i->leftMinutes());
        $weekStart = CarbonImmutable::today()->startOfWeek()->toDateString();

        return [
            'focus' => $focus,
            'queue' => $this->forecast($focus, $waiting),
            'kept' => $all->where('status', InterestStatus::Kept)->values(),
            'released' => $all->where('status', InterestStatus::Released)->values(),
            'hours' => $this->hours(),
            'limit' => $this->focusLimit(),
            'leftHours' => (int) ceil($left / 60),
            'weeks' => (int) ceil($left / 60 / $this->hours()),
            'weekMinutes' => (int) $all->sum(fn (Interest $i) => $i->sessions
                ->filter(fn ($s) => $s->date->toDateString() >= $weekStart)->sum('minutes')),
            'pick' => $minutes ? $this->pick($focus) : null,
        ];
    }

    /** Когда примерно дойдёт очередь: сначала всё, что стоит раньше, при текущих часах в неделю. */
    private function forecast(Collection $focus, Collection $waiting): Collection
    {
        $before = $focus->sum(fn (Interest $i) => $i->leftMinutes());

        return $waiting->map(function (Interest $interest) use (&$before) {
            $start = CarbonImmutable::today()->addDays((int) round($before / 60 / $this->hours() * 7));
            $before += $interest->leftMinutes();

            return ['interest' => $interest, 'start' => $start];
        });
    }

    /** Чем заняться сейчас: из фокуса — то, чему за последние 7 дней досталось меньше всего времени. */
    private function pick(Collection $focus): ?Interest
    {
        $from = CarbonImmutable::today()->subDays(6)->toDateString();

        return $focus->reject(fn (Interest $i) => $i->isTrialOver())->sortBy([
            fn (Interest $a, Interest $b) => $this->minutesSince($a, $from) <=> $this->minutesSince($b, $from),
            fn (Interest $a, Interest $b) => $a->spentMinutes() <=> $b->spentMinutes(),
            fn (Interest $a, Interest $b) => $a->sort_order <=> $b->sort_order,
        ])->first();
    }

    private function minutesSince(Interest $interest, string $from): int
    {
        return (int) $interest->sessions->filter(fn ($s) => $s->date->toDateString() >= $from)->sum('minutes');
    }

    /** Список «одна строка — один интерес». Повторы пропускаются. Возвращает, сколько добавлено. */
    public function addLines(string $text): int
    {
        $known = $this->user->interests()->pluck('name')->mapWithKeys(fn ($n) => [Str::lower($n) => true])->all();
        $sort = (int) $this->user->interests()->max('sort_order');
        $added = 0;
        foreach (preg_split('/\R/u', $text) ?: [] as $line) {
            $name = Str::limit(trim((string) preg_replace('/^\s*(?:[-*•–—]|\d+[.)])\s+/u', '', $line)), 120, '…');
            if ($name === '' || isset($known[Str::lower($name)]) || count($known) >= self::MAX_INTERESTS) {
                continue;
            }
            $this->user->interests()->create(['name' => $name, 'sort_order' => ++$sort]);
            $known[Str::lower($name)] = true;
            $added++;
        }

        return $added;
    }

    /** Взять в фокус. false — мест нет. */
    public function focus(int $id): bool
    {
        $interest = $this->find($id);
        if ($interest->status === InterestStatus::Focus) {
            return true;
        }
        if ($this->user->interests()->where('status', InterestStatus::Focus)->count() >= $this->focusLimit()) {
            return false;
        }

        return $interest->update(['status' => InterestStatus::Focus]);
    }

    public function setStatus(int $id, InterestStatus $status): void
    {
        $this->find($id)->update(['status' => $status]);
    }

    /** Вернуть в очередь. Если проба уже закончена, даём новую, иначе интерес сразу снова «закончится». */
    public function requeue(int $id): void
    {
        if ($this->find($id)->isTrialOver()) {
            $this->extend($id);
        }
        $this->setStatus($id, InterestStatus::Waiting);
    }

    /** Поставить в начало очереди. */
    public function first(int $id): void
    {
        $interest = $this->find($id);
        $this->user->interests()->whereKeyNot($id)->increment('sort_order');
        $interest->update(['sort_order' => 0]);
    }

    public function log(int $id, int $minutes, ?CarbonImmutable $date = null): void
    {
        $interest = $this->find($id);
        abort_unless($interest->status === InterestStatus::Focus, 422);
        $interest->sessions()->create(['date' => $date ?? CarbonImmutable::today(), 'minutes' => $minutes]);
    }

    /** Убрать последнюю запись, сделанную сегодня (нажали случайно). */
    public function undo(int $id): void
    {
        $this->find($id)->sessions()->whereDate('created_at', CarbonImmutable::today())->latest('id')->first()?->delete();
    }

    /** Ещё 10 часов сверх уже потраченного. */
    public function extend(int $id): void
    {
        $interest = $this->find($id);
        $interest->update(['trial_hours' => intdiv($interest->spentMinutes(), 60) + 10]);
    }

    /** Оставленный интерес — в привычки (приватно, 3 дня в неделю). false — такая привычка уже есть. */
    public function toHabit(int $id): bool
    {
        $interest = $this->find($id);
        abort_unless($interest->status === InterestStatus::Kept, 422);
        if ($this->user->habits()->active()->where('name', $interest->name)->exists()) {
            return false;
        }
        $this->user->habits()->create([
            'name' => $interest->name,
            'days_per_week' => 3,
            'sort_order' => (int) $this->user->habits()->max('sort_order') + 1,
        ]);

        return true;
    }

    public function find(int $id): Interest
    {
        return $this->user->interests()->findOrFail($id);
    }
}
