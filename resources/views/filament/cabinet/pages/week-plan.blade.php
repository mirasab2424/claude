@php
    use App\Filament\Cabinet\Resources\Goals\GoalResource;
    use App\Services\WeekPlan;
    $field = 'width:5.5rem; padding:4px 8px; border-radius:8px; border:1px solid rgba(128,128,128,.4); background:transparent';
    $groups = [
        ['fits', '✅ Влезает', $fits, 'Пока ничего: поставьте задачам срок на этой неделе и оценку в часах.'],
        ['overflow', '⛔ Не влезает', $overflow, null],
        ['unestimated', '❔ Без оценки', $unestimated, null],
        ['without-date', '🗓 Без срока', $withoutDate, null],
    ];
    $hints = [
        'overflow' => 'На эти задачи времени уже не хватает. Перенесите их, уменьшите оценку или добавьте часов.',
        'unestimated' => 'Срок на этой неделе есть, а времени не указано, поэтому в расчёт они не входят.',
        'without-date' => 'Можно взять в эту неделю: срок станет воскресеньем.',
    ];
@endphp
<x-filament-panels::page>
    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap">
        @unless ($isCurrent)<x-filament::button color="gray" size="sm" icon="heroicon-o-chevron-left" wire:click="shift(-1)" aria-label="Предыдущая неделя" />@endunless
        <h2 style="font-size:1.15rem; font-weight:700; margin:0 6px">{{ $from->translatedFormat('j M') }} – {{ $to->translatedFormat('j M Y') }}</h2>
        <x-filament::button color="gray" size="sm" icon="heroicon-o-chevron-right" wire:click="shift(1)" aria-label="Следующая неделя" />
        @if ($isCurrent)<span style="opacity:.6; font-size:.85rem">текущая неделя</span>@endif
    </div>

    <x-filament::section>
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap">
            <label for="week-hours" style="font-weight:600">Свободных часов на всю неделю</label>
            <input id="week-hours" type="text" inputmode="decimal" wire:key="hours-{{ $from->toDateString() }}-{{ $minutes }}"
                value="{{ str_replace('.', ',', WeekPlan::hours($minutes)) }}" style="{{ $field }}"
                x-on:change="$wire.setHours($event.target.value)">
        </div>
        @error('hours')<p role="alert" style="color:#dc2626; margin-top:6px">{{ $message }}</p>@enderror
        @if (! $budgetFrom)
            <p style="margin-top:6px; font-size:.85rem; opacity:.75">{{ WeekPlan::format($minutes) }} — это предположение, а не ваши данные. Впишите, сколько времени у вас есть на самом деле.</p>
        @elseif (! $isOwnBudget)
            <p style="margin-top:6px; font-size:.85rem; opacity:.75">Столько же, сколько на неделе с {{ $budgetFrom->translatedFormat('j F') }}. Можно поправить для этой недели.</p>
        @endif

        <progress value="{{ min($minutes, $spent + $planned) }}" max="{{ max(1, $minutes) }}" aria-label="Занятое время" style="accent-color:{{ $balance < 0 ? '#dc2626' : '#16a34a' }}; width:100%; margin-top:12px"></progress>
        <p>
            Сделано на {{ WeekPlan::format($spent) }}, осталось задач на {{ WeekPlan::format($planned) }}.
            @if ($balance >= 0)
                <b>Свободно ещё {{ WeekPlan::format($balance) }}.</b>
            @else
                <b style="color:#dc2626">Не хватает {{ WeekPlan::format(-$balance) }}.</b>
            @endif
        </p>
    </x-filament::section>

    @foreach ($groups as [$key, $heading, $tasks, $empty])
        @continue($tasks->isEmpty() && ! $empty)
        <x-filament::section :heading="$heading" :description="$hints[$key] ?? null" wire:key="group-{{ $key }}">
            @forelse ($tasks as $task)
                <div wire:key="{{ $key }}-{{ $task->id }}" data-group="{{ $key }}" style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-block:10px">
                    <div style="flex:1 1 220px; overflow-wrap:anywhere">
                        <a href="{{ GoalResource::getUrl('edit', ['record' => $task]) }}" style="text-decoration:underline; text-underline-offset:3px">{{ $task->title }}</a>
                        <small style="display:block; opacity:.7">
                            {{ $task->importance->getLabel() }}@if ($task->due_date) · {{ $task->isOverdue() ? 'просрочено с' : 'до' }} {{ $task->due_date->translatedFormat('j M') }}@endif
                            @if ($task->estimate_minutes && $task->progress) · осталось {{ WeekPlan::format($task->remainingMinutes()) }}@endif
                        </small>
                        @error("estimate.{$task->id}")<small role="alert" style="color:#dc2626">{{ $message }}</small>@enderror
                    </div>
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap">
                        <input type="text" inputmode="decimal" aria-label="Оценка в часах: {{ $task->title }}" placeholder="—"
                            wire:key="estimate-{{ $task->id }}-{{ $task->estimate_minutes }}"
                            value="{{ str_replace('.', ',', WeekPlan::hours($task->estimate_minutes) ?? '') }}" style="{{ $field }}"
                            x-on:change="$wire.setEstimate({{ $task->id }}, $event.target.value)"> ч
                        @if ($key === 'without-date')
                            <x-filament::button size="sm" wire:click="takeTask({{ $task->id }})" wire:loading.attr="disabled">Взять в неделю</x-filament::button>
                        @else
                            @unless ($isCurrent)<x-filament::button color="gray" size="sm" wire:click="moveTask({{ $task->id }}, -1)" wire:loading.attr="disabled">На неделю раньше</x-filament::button>@endunless
                            <x-filament::button color="gray" size="sm" wire:click="moveTask({{ $task->id }}, 1)" wire:loading.attr="disabled">На неделю позже</x-filament::button>
                        @endif
                    </div>
                </div>
            @empty
                <p>{{ $empty }}</p>
            @endforelse
            @if ($key === 'without-date' && $withoutDateMore)
                <p style="opacity:.7">И ещё {{ $withoutDateMore }} — в <a href="{{ GoalResource::getUrl() }}" style="text-decoration:underline">списке задач</a>.</p>
            @endif
        </x-filament::section>
    @endforeach

    @if ($done->isNotEmpty())
        <x-filament::section heading="Сделано за неделю">
            @foreach ($done as $task)
                <p style="overflow-wrap:anywhere">{{ $task->title }} <small style="opacity:.7">· {{ $task->estimate_minutes ? WeekPlan::format($task->estimate_minutes) : 'без оценки' }}</small></p>
            @endforeach
        </x-filament::section>
    @endif
</x-filament-panels::page>
