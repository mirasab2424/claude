@php
    $time = fn (int $m) => \App\Models\InterestSession::time($m);
    $row = 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; padding-block:10px; border-bottom:1px solid rgba(128,128,128,.15)';
    $btns = 'display:flex; gap:6px; flex-wrap:wrap; align-items:center';
    $empty = $focus->isEmpty() && $queue->isEmpty() && $kept->isEmpty() && $released->isEmpty();
@endphp
<x-filament-panels::page>
    @unless ($empty)
        <x-filament::section>
            <div style="display:flex; justify-content:space-between; gap:16px; flex-wrap:wrap; align-items:center">
                <div style="flex:1 1 280px">
                    @if ($leftHours)
                        <p style="font-size:1.15rem; font-weight:700; margin:0">Попробовать всё из списка: {{ $leftHours }} ч, это ≈ {{ $weeks }} нед.</p>
                        <p style="opacity:.7; margin:4px 0 0">Всё сразу не поместится, а по очереди — поместится. Одновременно в фокусе: не больше {{ $limit }}.</p>
                    @else
                        <p style="font-size:1.15rem; font-weight:700; margin:0">Очередь пуста, пробы закончены.</p>
                    @endif
                </div>
                <div>
                    <div style="{{ $btns }}">
                        <x-filament::button color="gray" size="sm" wire:click="changeHours(-1)" aria-label="На час меньше">−</x-filament::button>
                        <b>{{ $hours }} ч в неделю</b>
                        <x-filament::button color="gray" size="sm" wire:click="changeHours(1)" aria-label="На час больше">+</x-filament::button>
                    </div>
                    <small style="opacity:.7">на этой неделе записано {{ $time($weekMinutes) }}</small>
                </div>
            </div>
        </x-filament::section>
    @endunless

    @if ($focus->isNotEmpty())
        <div wire:key="interest-timer" x-data="interestTimer" data-focus="{{ $focus->pluck('id')->toJson() }}">
        <x-filament::section heading="Есть свободное время?">
            <div x-show="timer" x-cloak style="margin-bottom:14px; overflow-wrap:anywhere">
                <p style="margin:0"><span x-text="timer?.name"></span></p>
                <b role="timer" style="display:block; font-size:2rem; font-variant-numeric:tabular-nums" x-text="clock()"></b>
                <div style="{{ $btns }}">
                    <x-filament::button x-on:click="finish()">Готово, записать <span x-text="timer?.minutes"></span> мин</x-filament::button>
                    <x-filament::button color="gray" x-on:click="stop()">Сбросить</x-filament::button>
                </div>
            </div>
            <div style="{{ $btns }}">
                @foreach (\App\Filament\Cabinet\Pages\InterestsPage::SESSIONS as $m)
                    <x-filament::button size="sm" color="{{ $minutes === $m ? 'primary' : 'gray' }}" wire:click="suggest({{ $m }})">{{ $time($m) }}</x-filament::button>
                @endforeach
            </div>
            @if ($pick)
                <div style="margin-top:14px; overflow-wrap:anywhere">
                    <p style="font-size:1.25rem; font-weight:700; margin:0">{{ $pick->name }}</p>
                    <p style="margin:4px 0 10px">{{ $pick->next_step ?: 'Следующий шаг не записан. Потратьте первые пять минут на то, чтобы его придумать.' }}</p>
                    <div style="{{ $btns }}">
                        <x-filament::button wire:click="log({{ $pick->id }}, {{ $minutes }})" wire:loading.attr="disabled" x-show="! timer">Готово, записать {{ $time($minutes) }}</x-filament::button>
                        <x-filament::button color="gray" :data-id="$pick->id" :data-name="$pick->name" :data-minutes="$minutes" x-show="! timer" x-on:click="start($el.dataset)">Включить таймер</x-filament::button>
                    </div>
                </div>
            @elseif ($minutes)
                <p style="margin:14px 0 0">Все пробы в фокусе закончены. Решите ниже, что с ними делать.</p>
            @endif
        </x-filament::section>
        </div>
    @endif

    @unless ($empty)
        <x-filament::section heading="В фокусе ({{ $focus->count() }} из {{ $limit }})">
            @forelse ($focus as $i)
                <div wire:key="focus-{{ $i->id }}" style="{{ $row }}">
                    <div style="flex:1 1 260px; overflow-wrap:anywhere">
                        <b>{{ $i->name }}</b> <small style="opacity:.7">{{ $time($i->spentMinutes()) }} из {{ $i->trial_hours }} ч</small>
                        <div aria-hidden="true" style="height:6px; max-width:320px; margin:6px 0; border-radius:3px; background:rgba(128,128,128,.2); overflow:hidden">
                            <div style="height:100%; border-radius:3px; background:#22a845; width:{{ min(100, round($i->spentMinutes() / $i->trial_hours / 60 * 100)) }}%"></div>
                        </div>
                        @if ($i->isTrialOver())
                            <span>Проба закончена. Что дальше?</span>
                        @else
                            <small>{{ $i->next_step ? 'Дальше: '.$i->next_step : 'Следующий шаг не записан' }}</small>
                        @endif
                    </div>
                    <div style="{{ $btns }}">
                        @if ($i->isTrialOver())
                            <x-filament::button size="sm" wire:click="keep({{ $i->id }})">Моё, оставляю</x-filament::button>
                            <x-filament::button size="sm" color="gray" wire:click="extend({{ $i->id }})">Ещё 10 часов</x-filament::button>
                            <x-filament::button size="sm" color="gray" wire:click="release({{ $i->id }})">Отпустить</x-filament::button>
                        @else
                            <x-filament::button size="sm" color="gray" wire:click="log({{ $i->id }}, 30)" wire:loading.attr="disabled">+30 мин</x-filament::button>
                            {{ ($this->recordAction)(['id' => $i->id]) }}
                            <x-filament::button size="sm" color="gray" wire:click="wait({{ $i->id }})">В очередь</x-filament::button>
                        @endif
                        @if ($i->sessions->contains(fn ($s) => $s->created_at->isToday()))
                            <x-filament::button size="sm" color="gray" wire:click="undo({{ $i->id }})">Отменить запись</x-filament::button>
                        @endif
                        {{ ($this->editAction)(['id' => $i->id]) }}
                    </div>
                </div>
            @empty
                <p style="margin:0">Пока пусто. Возьмите из очереди то, к чему тянет сильнее всего.</p>
            @endforelse
        </x-filament::section>
    @endunless

    @if ($queue->isNotEmpty())
        <x-filament::section heading="Очередь ({{ $queue->count() }})" description="Дата — когда примерно дойдёт очередь при ваших часах в неделю.">
            @foreach ($queue as ['interest' => $i, 'start' => $start])
                <div wire:key="queue-{{ $i->id }}" style="{{ $row }}">
                    <div style="flex:1 1 220px; overflow-wrap:anywhere"><b>{{ $i->name }}</b><br>
                        <small style="opacity:.7">{{ $start->isToday() ? 'можно начинать' : '≈ '.$start->translatedFormat('j M Y') }} · проба {{ $i->trial_hours }} ч</small></div>
                    <div style="{{ $btns }}">
                        @if ($focus->count() < $limit)
                            <x-filament::button size="sm" wire:click="focus({{ $i->id }})">В фокус</x-filament::button>
                        @endif
                        @unless ($loop->first)
                            <x-filament::button size="sm" color="gray" wire:click="first({{ $i->id }})">В начало</x-filament::button>
                        @endunless
                        {{ ($this->editAction)(['id' => $i->id]) }}
                        <x-filament::button size="sm" color="gray" wire:click="release({{ $i->id }})">Отпустить</x-filament::button>
                    </div>
                </div>
            @endforeach
        </x-filament::section>
    @endif

    <x-filament::section heading="{{ $empty ? 'Напишите всё, что хочется попробовать' : 'Добавить интересы' }}">
        <form wire:submit="add">
            <label for="interest-lines" style="display:block; margin-bottom:6px">Одна строка — один интерес. Порядок и мелочи не важны, потом поправите.</label>
            <x-filament::input.wrapper :valid="! $errors->has('lines')">
                <textarea id="interest-lines" wire:model="lines" rows="{{ $empty ? 8 : 3 }}" maxlength="10000"
                    style="width:100%; padding:8px 12px; background:transparent; border:0; outline:none; color:inherit"></textarea>
            </x-filament::input.wrapper>
            @error('lines')<p style="color:#dc2626; margin:6px 0 0">{{ $message }}</p>@enderror
            <x-filament::button type="submit" style="margin-top:10px" wire:loading.attr="disabled">Добавить в список</x-filament::button>
        </form>
    </x-filament::section>

    @foreach ([['Моё', $kept, 'Чтобы интерес не потерялся, сделайте его привычкой.'], ['Отпущено', $released, 'Попробовать и отказаться — тоже результат.']] as [$heading, $items, $hint])
        @if ($items->isNotEmpty())
            <x-filament::section :heading="$heading" :description="$hint" collapsible>
                @foreach ($items as $i)
                    <div wire:key="closed-{{ $i->id }}" style="{{ $row }}">
                        <span style="overflow-wrap:anywhere">{{ $i->name }} <small style="opacity:.7">{{ $time($i->spentMinutes()) }}</small></span>
                        <div style="{{ $btns }}">
                            @if ($i->status === \App\Enums\InterestStatus::Kept)
                                <x-filament::button size="sm" wire:click="habit({{ $i->id }})" wire:loading.attr="disabled">Сделать привычкой</x-filament::button>
                            @endif
                            <x-filament::button size="sm" color="gray" wire:click="wait({{ $i->id }})">Вернуть в очередь</x-filament::button>
                            {{ ($this->deleteAction)(['id' => $i->id]) }}
                        </div>
                    </div>
                @endforeach
            </x-filament::section>
        @endif
    @endforeach

    @script
    <script>
        // Таймер хранится в браузере: телефон может выгрузить вкладку, а отсчёт не собьётся.
        Alpine.data('interestTimer', () => ({
            timer: null, left: 0, tick: null,
            init() {
                try { this.timer = JSON.parse(localStorage.getItem('interest-timer')) } catch (e) {}
                if (this.timer && ! JSON.parse(this.$root.dataset.focus).includes(this.timer.id)) this.stop()
                if (this.timer) this.run()
            },
            start({ id, name, minutes }) {
                this.timer = { id: +id, name, minutes: +minutes, end: Date.now() + minutes * 60000 }
                try { localStorage.setItem('interest-timer', JSON.stringify(this.timer)) } catch (e) {}
                this.run()
            },
            run() {
                clearInterval(this.tick)
                const update = () => {
                    this.left = Math.max(0, Math.ceil((this.timer.end - Date.now()) / 1000))
                    if (! this.left) clearInterval(this.tick)
                }
                this.tick = setInterval(update, 500)
                update()
            },
            clock() {
                return this.left ? Math.floor(this.left / 60) + ':' + String(this.left % 60).padStart(2, '0') : 'Время вышло'
            },
            finish() {
                const { id, minutes } = this.timer
                this.stop()
                this.$wire.log(id, minutes)
            },
            stop() {
                clearInterval(this.tick)
                this.timer = null
                try { localStorage.removeItem('interest-timer') } catch (e) {}
            },
            destroy() { clearInterval(this.tick) },
        }))
    </script>
    @endscript
</x-filament-panels::page>
