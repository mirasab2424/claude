<x-filament-widgets::widget>
    <x-filament::section heading="Есть полчаса?">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap">
            <div style="flex:1 1 240px; overflow-wrap:anywhere">
                @if ($pick)
                    <b>{{ $pick->name }}</b><br>
                    <span style="opacity:.75">{{ $pick->next_step ?: 'Следующий шаг не записан' }}</span>
                @else
                    Пробы в фокусе закончены. Решите, что оставить, а что отпустить.
                @endif
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap">
                @if ($pick)
                    <x-filament::button size="sm" wire:click="log({{ $pick->id }})" wire:loading.attr="disabled">Готово, +30 мин</x-filament::button>
                @endif
                <x-filament::button tag="a" size="sm" color="gray" href="{{ \App\Filament\Cabinet\Pages\InterestsPage::getUrl() }}">Хочу всё</x-filament::button>
            </div>
        </div>
    </x-filament::section>
</x-filament-widgets::widget>
