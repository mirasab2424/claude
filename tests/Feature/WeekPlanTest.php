<?php

namespace Tests\Feature;

use App\Enums\GoalStatus;
use App\Filament\Cabinet\Pages\WeekPlanPage;
use App\Filament\Cabinet\Resources\Goals\Pages\CreateGoal;
use App\Filament\Cabinet\Resources\Goals\Pages\EditGoal;
use App\Models\User;
use App\Services\GoalsCsvImport;
use App\Services\WeekPlan;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class WeekPlanTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(CarbonImmutable::parse('2026-11-18 12:00')); // среда, неделя 16–22 ноября
        $this->user = User::factory()->create();
    }

    private function task(string $title, ?string $due, ?int $minutes, array $extra = [])
    {
        return $this->user->goals()->create(['title' => $title, 'due_date' => $due, 'estimate_minutes' => $minutes, 'importance' => 'need', ...$extra]);
    }

    private function data(string $day = '2026-11-18'): array
    {
        return (new WeekPlan($this->user, CarbonImmutable::parse($day)))->data();
    }

    private function titles(array $data, string $group): array
    {
        return $data[$group]->pluck('title')->all();
    }

    public function test_important_tasks_take_time_first_and_smaller_ones_fill_the_rest(): void
    {
        $this->task('Хочется большое', '2026-11-18', 240, ['importance' => 'want']);
        $this->task('Хочется малое', '2026-11-22', 60, ['importance' => 'want']);
        $this->task('Необходимое', '2026-11-22', 180, ['importance' => 'must']);
        $this->task('Просроченное', '2026-11-10', 60);
        $this->task('Без оценки', '2026-11-19', null);
        $this->task('Без срока', null, 60);
        $this->task('Следующая неделя', '2026-11-23', 60);
        $this->task('Отменено', '2026-11-19', 60, ['status' => 'dropped']);
        (new WeekPlan($this->user, CarbonImmutable::today()))->setBudget(300);

        $data = $this->data();
        $this->assertSame(['Необходимое', 'Просроченное', 'Хочется малое'], $this->titles($data, 'fits'));
        $this->assertSame(['Хочется большое'], $this->titles($data, 'overflow'));
        $this->assertSame(['Без оценки'], $this->titles($data, 'unestimated'));
        $this->assertSame(['Без срока'], $this->titles($data, 'withoutDate'));
        $this->assertSame(-240, $data['balance']);
        $this->assertSame(['Следующая неделя'], $this->titles($this->data('2026-11-25'), 'fits'));
    }

    public function test_done_tasks_spend_the_week_and_progress_reduces_the_rest(): void
    {
        $this->task('Готово', '2026-11-17', 120, ['status' => GoalStatus::Done]);
        $this->task('Готово раньше', '2026-11-10', 120, ['status' => GoalStatus::Done, 'completed_at' => '2026-11-10']);
        $this->task('Наполовину', '2026-11-20', 120, ['status' => GoalStatus::InProgress, 'progress' => 50]);

        $data = $this->data();
        $this->assertSame([120, 60, 420], [$data['spent'], $data['planned'], $data['balance']]);
    }

    public function test_hours_start_as_a_marked_guess_and_carry_over_to_later_weeks(): void
    {
        $this->actingAs($this->user)->get('/cabinet/week-plan')->assertOk()->assertSee('10 ч — это предположение');

        Livewire::test(WeekPlanPage::class)
            ->call('setHours', '6,5')->assertHasNoErrors()->assertDontSee('это предположение')->assertSee('Свободно ещё 6 ч 30 мин')
            ->call('setHours', '6')
            ->call('shift', 1)->assertSee('Столько же, сколько на неделе с 16 ноября')
            ->call('setHours', '3')
            ->call('shift', -1)->assertSee('Свободно ещё 6 ч.')
            ->call('shift', -1)->assertSet('week', '2026-11-16')
            ->call('setHours', '200')->assertHasErrors('hours')
            ->call('setHours', 'много')->assertHasErrors('hours')
            ->call('setHours', ['x'])->assertHasErrors('hours');
        $this->assertSame([360, 180], $this->user->weekBudgets()->orderBy('week')->pluck('minutes')->all());
    }

    public function test_estimates_and_moves_from_the_page(): void
    {
        $task = $this->task('Задача', '2026-11-12', null); // четверг прошлой недели
        $idea = $this->task('Попробовать новое', null, null);

        $page = Livewire::actingAs($this->user)->test(WeekPlanPage::class)
            ->call('setEstimate', $task->id, '1,5')->assertHasNoErrors()
            ->call('setEstimate', $task->id, '-1')->assertHasErrors("estimate.{$task->id}");
        $this->assertSame(90, $task->refresh()->estimate_minutes);

        $page->call('takeTask', $idea->id)->call('moveTask', $task->id, 1);
        $this->assertSame('2026-11-22', $idea->refresh()->due_date->toDateString());
        $this->assertSame('2026-11-26', $task->refresh()->due_date->toDateString());

        $page->call('shift', 1)->call('moveTask', $task->id, -1);
        $this->assertSame('2026-11-19', $task->refresh()->due_date->toDateString());
        $page->call('shift', -1)->call('setEstimate', $task->id, '');
        $this->assertNull($task->refresh()->estimate_minutes);
        $page->call('moveTask', $task->id, -1)->assertStatus(422);
    }

    public function test_other_peoples_tasks_are_hidden_and_protected(): void
    {
        $task = $this->task('Чужая задача', '2026-11-18', 60);
        $idea = $this->task('Чужая идея', null, 60);
        $other = User::factory()->create();

        $this->actingAs($other)->get('/cabinet/week-plan')->assertOk()->assertDontSee('Чужая');
        foreach ([['setEstimate', $task->id, '5'], ['moveTask', $task->id, 1], ['takeTask', $idea->id]] as $call) {
            Livewire::actingAs($other)->test(WeekPlanPage::class)->call(...$call)->assertNotFound();
        }
        $this->assertSame(60, $task->refresh()->estimate_minutes);
        $this->assertNull($idea->refresh()->due_date);
    }

    public function test_goal_form_and_csv_use_hours(): void
    {
        $this->actingAs($this->user);
        Livewire::test(CreateGoal::class)->fillForm(['title' => 'Из формы', 'estimate_minutes' => 1.5])->call('create')->assertHasNoFormErrors();
        $goal = $this->user->goals()->where('title', 'Из формы')->sole();
        $this->assertSame(90, $goal->estimate_minutes);
        Livewire::test(EditGoal::class, ['record' => $goal->getRouteKey()])->assertFormSet(['estimate_minutes' => 1.5])
            ->call('save')->assertHasNoFormErrors();
        $this->assertSame(90, $goal->refresh()->estimate_minutes);

        (new GoalsCsvImport)->import($this->user, "Цель;Оценка, ч\nИз файла;2,5\nБез оценки;\n");
        $this->assertSame(150, $this->user->goals()->where('title', 'Из файла')->value('estimate_minutes'));
        $this->assertNull($this->user->goals()->where('title', 'Без оценки')->value('estimate_minutes'));
    }
}
