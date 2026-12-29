<?php

namespace Tests\Feature;

use App\Enums\InterestStatus;
use App\Filament\Cabinet\Pages\InterestsPage;
use App\Models\User;
use App\Services\InterestPlan;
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

    public function test_foreign_interests_are_hidden_and_not_mutable(): void
    {
        $foreign = User::factory()->create()->interests()->create(['name' => 'Чужой интерес', 'status' => 'focus']);
        $this->signIn();
        $this->get('/cabinet/interests')->assertOk()->assertDontSee('Чужой интерес');
        foreach (['focus', 'wait', 'keep', 'release', 'first', 'extend', 'undo'] as $method) {
            Livewire::test(InterestsPage::class)->call($method, $foreign->id)->assertNotFound();
        }
        Livewire::test(InterestsPage::class)->call('log', $foreign->id, 30)->assertNotFound();
        $this->assertSame(InterestStatus::Focus, $foreign->refresh()->status);
        $this->get('/u/'.$foreign->user->username)->assertDontSee('Чужой интерес');
    }
}
