<?php

namespace App\Filament\Cabinet\Pages;

use App\Enums\InterestStatus;
use App\Services\InterestPlan;
use BackedEnum;
use Carbon\CarbonImmutable;
use Filament\Actions\Action;
use Filament\Forms\Components\DatePicker;
use Filament\Forms\Components\TextInput;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Support\Icons\Heroicon;
use Livewire\Attributes\Locked;

class InterestsPage extends Page
{
    public const SESSIONS = [15, 30, 60, 120];

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedSparkles;

    protected static string|\UnitEnum|null $navigationGroup = 'Записи';

    protected static ?string $title = 'Хочу всё';

    protected static ?string $slug = 'interests';

    protected static ?int $navigationSort = 4;

    protected string $view = 'filament.cabinet.pages.interests';

    public string $lines = '';

    #[Locked]
    public ?int $minutes = null;

    public function add(): void
    {
        $this->validate(['lines' => 'required|string|max:10000'], ['lines.required' => 'Напишите хотя бы один интерес.']);
        $added = $this->plan()->addLines($this->lines);
        $this->lines = '';
        Notification::make()->title($added ? "Добавлено: $added" : 'Новых интересов нет — такие уже в списке')->success()->send();
    }

    public function changeHours(int $by): void
    {
        abort_unless(in_array($by, [-1, 1], true), 422);
        auth()->user()->forceFill(['interest_hours' => min(60, max(1, $this->plan()->hours() + $by))])->save();
    }

    public function suggest(int $minutes): void
    {
        abort_unless(in_array($minutes, self::SESSIONS, true), 422);
        $this->minutes = $minutes;
    }

    public function log(int $id, int $minutes): void
    {
        abort_unless(in_array($minutes, self::SESSIONS, true), 422);
        $this->plan()->log($id, $minutes);
        $this->minutes = null;
        Notification::make()->title("Записано: $minutes мин")->success()->send();
    }

    public function undo(int $id): void
    {
        $this->plan()->undo($id);
    }

    public function focus(int $id): void
    {
        if (! $this->plan()->focus($id)) {
            Notification::make()->title('Фокус занят')
                ->body('Сначала верните в очередь или завершите что-то из фокуса.')->warning()->send();
        }
    }

    public function first(int $id): void
    {
        $this->plan()->first($id);
    }

    public function extend(int $id): void
    {
        $this->plan()->extend($id);
    }

    public function wait(int $id): void
    {
        $this->plan()->requeue($id);
    }

    public function keep(int $id): void
    {
        $this->plan()->setStatus($id, InterestStatus::Kept);
    }

    public function habit(int $id): void
    {
        $this->plan()->toHabit($id)
            ? Notification::make()->title('Привычка создана: 3 дня в неделю')->body('Поменять можно в разделе «Привычки».')->success()->send()
            : Notification::make()->title('Такая привычка уже есть')->warning()->send();
    }

    public function release(int $id): void
    {
        $this->plan()->setStatus($id, InterestStatus::Released);
    }

    public function editAction(): Action
    {
        return Action::make('edit')->label('Изменить')->color('gray')->size('sm')
            ->modalHeading('Интерес')->modalSubmitActionLabel('Сохранить')
            ->fillForm(fn (array $arguments) => $this->plan()->find((int) $arguments['id'])->only(['name', 'next_step', 'trial_hours']))
            ->schema([
                TextInput::make('name')->label('Название')->required()->maxLength(120),
                TextInput::make('next_step')->label('Следующий шаг')->maxLength(200)
                    ->helperText('Маленький и конкретный, чтобы начать сразу, не раздумывая.'),
                TextInput::make('trial_hours')->label('Часов на пробу')->required()->integer()->minValue(1)->maxValue(500),
            ])
            ->action(fn (array $data, array $arguments) => $this->plan()->find((int) $arguments['id'])->update($data));
    }

    public function recordAction(): Action
    {
        return Action::make('record')->label('Другое время')->color('gray')->size('sm')
            ->modalHeading('Записать время')->modalSubmitActionLabel('Записать')
            ->fillForm(fn () => ['minutes' => 45, 'date' => CarbonImmutable::today()->toDateString()])
            ->schema([
                TextInput::make('minutes')->label('Минут')->required()->integer()->minValue(1)->maxValue(720),
                DatePicker::make('date')->label('День')->required()
                    ->minDate(CarbonImmutable::today()->subDays(60))->maxDate(CarbonImmutable::today()),
            ])
            ->action(fn (array $data, array $arguments) => $this->plan()
                ->log((int) $arguments['id'], (int) $data['minutes'], CarbonImmutable::parse($data['date'])->startOfDay()));
    }

    public function deleteAction(): Action
    {
        return Action::make('delete')->label('Удалить')->color('danger')->size('sm')->link()
            ->requiresConfirmation()->modalHeading('Удалить интерес?')
            ->modalDescription('Вместе с ним удалится записанное время.')
            ->action(fn (array $arguments) => $this->plan()->find((int) $arguments['id'])->delete());
    }

    protected function getViewData(): array
    {
        return $this->plan()->data($this->minutes);
    }

    private function plan(): InterestPlan
    {
        return new InterestPlan(auth()->user());
    }
}
