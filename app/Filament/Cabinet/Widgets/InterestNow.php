<?php

namespace App\Filament\Cabinet\Widgets;

use App\Services\InterestPlan;
use Filament\Notifications\Notification;
use Filament\Widgets\Widget;

/** Чем заняться сейчас: один интерес из фокуса «Хочу всё» и его следующий шаг. */
class InterestNow extends Widget
{
    protected static ?int $sort = 0;

    protected static bool $isLazy = false;

    protected string $view = 'filament.cabinet.interest-now';

    protected int|string|array $columnSpan = 'full';

    public static function canView(): bool
    {
        return (bool) auth()->user()?->interests()->where('status', 'focus')->exists();
    }

    public function log(int $id): void
    {
        (new InterestPlan(auth()->user()))->log($id, 30);
        Notification::make()->title('Записано: 30 мин')->success()->send();
    }

    protected function getViewData(): array
    {
        return (new InterestPlan(auth()->user()))->data(30);
    }
}
