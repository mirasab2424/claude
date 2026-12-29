<?php

namespace Tests\Feature;

use App\Enums\InterestStatus;
use App\Filament\Cabinet\Pages\InterestsPage;
use App\Filament\Cabinet\Widgets\InterestNow;
use App\Models\User;
use App\Services\Coach;
use App\Services\InterestPlan;
use App\Services\MonthReview;
use App\Services\WeekReview;
use Carbon\CarbonImmutable;
use Filament\Facades\Filament;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class InterestsTest extends TestCase
{
    use RefreshDatabase;

    private function signIn(): User
    {
        $this->travelTo(CarbonImmutable::parse('2026-12-29 12:00'));
        $user = User::factory()->create()->refresh();
        $this->actingAs($user);
        Filament::setCurrentPanel('cabinet');

        return $user;
    }

    public function test_list_is_added_line_by_line_without_duplicates(): void
    {
        $user = $this->signIn();
        $this->get('/cabinet/interests')->assertOk()->assertSee('Напишите всё, что хочется попробовать');
        Livewire::test(InterestsPage::class)->call('add')->assertHasErrors('lines')
            ->set('lines', "- Гитара\n2. Blender\n\nгитара\n3D-печать")->call('add')->assertHasNoErrors()
            ->assertSee('30 ч, это ≈ 6 нед.');
        $this->assertSame(['Гитара', 'Blender', '3D-печать'], $user->interests()->pluck('name')->all());
    }

    public function test_focus_is_limited_by_weekly_hours_and_queue_is_forecast(): void
    {
        $user = $this->signIn();
        $plan = new InterestPlan($user);
        $plan->addLines("А\nБ\nВ\nГ");
        [$a, $b, $c, $d] = $user->interests()->pluck('id')->all();
        $this->assertTrue($plan->focus($a));
        $this->assertTrue($plan->focus($b));
        $this->assertFalse($plan->focus($c));

        // 20 часов в фокусе по 5 ч в неделю — В через 4 недели, Г ещё через 2.
        $queue = $plan->data()['queue'];
        $this->assertSame(['2027-01-26', '2027-02-09'], $queue->map(fn ($q) => $q['start']->toDateString())->all());

        $plan->first($d);
        $this->assertSame('Г', $plan->data()['queue'][0]['interest']->name);
        Livewire::test(InterestsPage::class)->call('changeHours', 1)->call('focus', $c);
        $this->assertSame(3, $user->interests()->where('status', InterestStatus::Focus)->count());
    }

    public function test_suggestion_picks_the_neglected_interest_and_logging_can_be_undone(): void
    {
        $user = $this->signIn();
        $a = $user->interests()->create(['name' => 'Гитара', 'status' => 'focus', 'sort_order' => 1]);
        $b = $user->interests()->create(['name' => 'Blender', 'status' => 'focus', 'sort_order' => 2, 'next_step' => 'Смоделировать кружку']);
        $page = Livewire::test(InterestsPage::class)->call('suggest', 30)->assertSee('Готово, записать 30 мин')
            ->call('log', $a->id, 30)->assertSet('minutes', null);
        $this->assertSame($b->id, (new InterestPlan($user))->data(15)['pick']->id);
        $page->call('undo', $a->id);
        $this->assertSame(0, $a->sessions()->count());
        $page->call('log', $a->id, 7)->assertStatus(422);
    }

    public function test_finished_trial_asks_for_a_decision(): void
    {
        $user = $this->signIn();
        $i = $user->interests()->create(['name' => 'Гитара', 'status' => 'focus', 'trial_hours' => 1]);
        $page = Livewire::test(InterestsPage::class)->call('log', $i->id, 60)->assertSee('Проба закончена');
        $this->assertNull((new InterestPlan($user))->data(15)['pick']);
        $page->call('extend', $i->id)->assertDontSee('Проба закончена');
        $this->assertSame(11, $i->refresh()->trial_hours);
        $page->call('keep', $i->id);
        $this->assertSame(InterestStatus::Kept, $i->refresh()->status);
        $page->callAction('delete', arguments: ['id' => $i->id]);
        $this->assertModelMissing($i);
    }

    public function test_edit_saves_the_next_step(): void
    {
        $user = $this->signIn();
        $i = $user->interests()->create(['name' => 'Гитара']);
        Livewire::test(InterestsPage::class)
            ->callAction('edit', ['name' => 'Гитара', 'next_step' => 'Выучить аккорд Am', 'trial_hours' => 5], ['id' => $i->id])
            ->assertHasNoFormErrors();
        $this->assertSame(['Выучить аккорд Am', 5], [$i->refresh()->next_step, $i->trial_hours]);
    }

    public function test_kept_interest_becomes_a_private_habit_once(): void
    {
        $user = $this->signIn();
        $i = $user->interests()->create(['name' => 'Гитара', 'status' => 'kept']);
        Livewire::test(InterestsPage::class)->call('habit', $i->id)->call('habit', $i->id);
        $habit = $user->habits()->sole();
        $this->assertSame(['Гитара', 3, false], [$habit->name, $habit->days_per_week, (bool) $habit->is_public]);
        $waiting = $user->interests()->create(['name' => 'Blender']);
        Livewire::test(InterestsPage::class)->call('habit', $waiting->id)->assertStatus(422);
    }

    public function test_dashboard_widget_suggests_and_logs_half_an_hour(): void
    {
        $user = $this->signIn();
        $this->assertFalse(InterestNow::canView());
        $i = $user->interests()->create(['name' => 'Гитара', 'status' => 'focus', 'next_step' => 'Аккорд Am']);
        $this->get('/cabinet')->assertOk()->assertSee('Есть полчаса?')->assertSee('Аккорд Am');
        Livewire::test(InterestNow::class)->call('log', $i->id);
        $this->assertSame(30, $i->refresh()->spentMinutes());
    }

    public function test_time_appears_in_week_review_and_timeline_and_coach_reminds(): void
    {
        $user = $this->signIn();
        $i = $user->interests()->create(['name' => 'Гитара', 'status' => 'focus']);
        $this->assertNull($this->interestTip($user));
        foreach ([60, 30] as $minutes) {
            $i->sessions()->create(['date' => '2026-12-28', 'minutes' => $minutes]);
        }
        $i->sessions()->create(['date' => '2026-12-20', 'minutes' => 15]);
        $foreign = User::factory()->create()->interests()->create(['name' => 'Чужой интерес', 'status' => 'focus']);
        $foreign->sessions()->create(['date' => '2026-12-28', 'minutes' => 60]);

        $week = WeekReview::for($user, CarbonImmutable::today())->data();
        $this->assertSame([['name' => 'Гитара', 'minutes' => 90]], $week['interests']->all());
        $this->assertContains('время на интересы: 1,5 ч', $week['verdict']['good']);
        $this->get('/cabinet/week')->assertOk()->assertSee('1,5 ч')->assertDontSee('Чужой интерес');
        $this->get('/cabinet/timeline')->assertOk()->assertSee('Гитара: 1,5 ч')->assertDontSee('Чужой интерес');

        $this->travelTo(CarbonImmutable::parse('2027-01-08 12:00'));
        $this->assertSame('Интерес ждёт', $this->interestTip($user));
        $i->update(['trial_hours' => 1]);
        $this->assertSame('Проба закончена', $this->interestTip($user));
    }

    private function interestTip(User $user): ?string
    {
        return collect(Coach::for($user)->tips(20))->firstWhere('icon', '✨')['title'] ?? null;
    }

    public function test_time_can_be_recorded_for_a_past_day_but_not_the_future(): void
    {
        $user = $this->signIn();
        $i = $user->interests()->create(['name' => 'Гитара', 'status' => 'focus']);
        Livewire::test(InterestsPage::class)
            ->callAction('record', ['minutes' => 45, 'date' => '2026-12-30'], ['id' => $i->id])->assertHasFormErrors(['date']);
        Livewire::test(InterestsPage::class)
            ->callAction('record', ['minutes' => 45, 'date' => '2026-12-27'], ['id' => $i->id])->assertHasNoFormErrors()
            ->assertSee('Отменить запись');
        $this->assertSame('2026-12-27', $i->sessions()->sole()->date->toDateString());

        $month = (new MonthReview($user, CarbonImmutable::today()))->data()['current'];
        $this->assertSame(45, $month['totals']['interests']);
        $this->assertSame('2026-12-27', $month['bestDay']->toDateString());
        $this->get('/cabinet/month-review')->assertOk();
        Livewire::test(InterestsPage::class)->call('undo', $i->id);
        $this->assertSame(0, $i->sessions()->count());
    }

    public function test_returning_a_finished_interest_gives_it_a_new_trial(): void
    {
        $user = $this->signIn();
        $i = $user->interests()->create(['name' => 'Гитара', 'status' => 'released', 'trial_hours' => 1]);
        $i->sessions()->create(['date' => '2026-12-28', 'minutes' => 60]);
        Livewire::test(InterestsPage::class)->call('wait', $i->id);
        $this->assertSame([InterestStatus::Waiting, 11], [$i->refresh()->status, $i->trial_hours]);
    }

    public function test_foreign_interests_are_hidden_and_not_mutable(): void
    {
        $foreign = User::factory()->create()->interests()->create(['name' => 'Чужой интерес', 'status' => 'focus']);
        $this->signIn();
        $this->get('/cabinet/interests')->assertOk()->assertDontSee('Чужой интерес');
        foreach (['focus', 'habit', 'wait', 'keep', 'release', 'first', 'extend', 'undo'] as $method) {
            Livewire::test(InterestsPage::class)->call($method, $foreign->id)->assertNotFound();
        }
        Livewire::test(InterestsPage::class)->call('log', $foreign->id, 30)->assertNotFound();
        $this->assertSame(InterestStatus::Focus, $foreign->refresh()->status);
        $this->get('/u/'.$foreign->user->username)->assertDontSee('Чужой интерес');
    }
}
