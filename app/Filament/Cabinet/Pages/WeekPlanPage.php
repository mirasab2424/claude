<?php

namespace App\Filament\Cabinet\Pages;

use App\Services\WeekPlan;
use BackedEnum;
use Carbon\CarbonImmutable;
use Filament\Pages\Page;
use Filament\Support\Icons\Heroicon;
use Livewire\Attributes\Locked;

class WeekPlanPage extends Page
{
    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedClock;

    protected static string|\UnitEnum|null $navigationGroup = 'Обзор';

    protected static ?string $title = 'План недели';

    protected static ?string $slug = 'week-plan';

    protected static ?int $navigationSort = 0;

    protected string $view = 'filament.cabinet.pages.week-plan';

    #[Locked]
    public string $week;

    public function mount(): void
    {
        $this->week = CarbonImmutable::today()->startOfWeek()->toDateString();
    }

    public function shift(int $by): void
    {
        abort_unless(in_array($by, [-1, 1], true), 422);
        $next = CarbonImmutable::parse($this->week)->addWeeks($by);
        if ($next->gte(CarbonImmutable::today()->startOfWeek())) {
            $this->week = $next->toDateString();
        }
    }

    public function setHours(mixed $hours): void
    {
        $this->resetErrorBag();
        $minutes = WeekPlan::parseHours($hours, 0, WeekPlan::MAX_WEEK_HOURS);
        if ($minutes === null) {
            $this->addError('hours', 'Введите число часов от 0 до '.WeekPlan::MAX_WEEK_HOURS.'.');

            return;
        }
        $this->plan()->setBudget($minutes);
    }

    /** Пустое поле снимает оценку. */
    public function setEstimate(int $id, mixed $hours): void
    {
        $this->resetErrorBag();
        $minutes = WeekPlan::parseHours($hours, 0.05, WeekPlan::MAX_TASK_HOURS);
        if ($minutes === null && $hours !== '' && $hours !== null) {
            $this->addError("estimate.$id", 'Введите число часов больше 0, например 1,5.');

            return;
        }
        $this->plan()->setEstimate($id, $minutes);
    }

    public function moveTask(int $id, int $weeks): void
    {
        abort_unless(in_array($weeks, [-1, 1], true), 422);
        $this->plan()->moveTask($id, $weeks);
    }

    public function takeTask(int $id): void
    {
        $this->plan()->takeTask($id);
    }

    protected function getViewData(): array
    {
        return $this->plan()->data();
    }

    private function plan(): WeekPlan
    {
        return new WeekPlan(auth()->user(), CarbonImmutable::parse($this->week));
    }
}
