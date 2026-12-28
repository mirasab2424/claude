package kz.lifeplan.wear

import kz.lifeplan.shared.watch.WatchDay
import kz.lifeplan.shared.watch.WatchStatus
import kz.lifeplan.wear.data.WatchState
import kz.lifeplan.wear.reminders.ReminderPlanner
import kz.lifeplan.wear.tile.TileClick
import kz.lifeplan.wear.tile.tileTasks
import java.time.LocalTime
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ReminderPlannerTest {
    private fun plan(state: WatchState, time: String) = ReminderPlanner.plan(state, at(time), ZONE)

    private fun only(id: String) = sampleSnapshot().let { s -> WatchState(s.copy(tasks = s.tasks.filter { it.id == id })) }

    @Test fun remindsBeforeStart() = assertEquals(at("17:50"), plan(only("gym"), "12:00").single().at)

    @Test fun lateWakeRemindsAtStartInstead() {
        assertEquals("Часы включили за 5 минут до начала", at("18:00"), plan(only("gym"), "17:55").single().at)
        assertEquals(at("18:00"), plan(only("gym"), "18:30").single().at)
        assertTrue("Через час после начала уже не нужно", plan(only("gym"), "19:01").isEmpty())
    }

    @Test fun noReminderWithoutTimeOrSetting() {
        assertTrue(plan(only("read"), "12:00").isEmpty())
        val off = only("gym").let { s -> s.copy(snapshot = s.snapshot!!.copy(tasks = s.snapshot!!.tasks.map { it.copy(remindMin = null) })) }
        assertTrue(plan(off, "12:00").isEmpty())
    }

    @Test fun movedTaskRemindsAgain() {
        val s = only("gym")
        val shown = s.copy(reminded = setOf(ReminderPlanner.key(s.task("gym")!!)))
        assertTrue(plan(shown, "12:00").isEmpty())
        val moved = shown.copy(snapshot = shown.snapshot!!.copy(tasks = shown.snapshot!!.tasks.map { it.copy(startTime = "20:00") }))
        assertEquals(at("19:50"), plan(moved, "12:00").single().at)
    }

    @Test fun doneTaskIsSilent() {
        val s = only("gym").let { s -> s.copy(snapshot = s.snapshot!!.copy(tasks = s.snapshot!!.tasks.map { it.copy(status = WatchStatus.DONE) })) }
        assertTrue(plan(s, "12:00").isEmpty())
    }

    @Test fun tileShowsWhatIsNextFirst() {
        val day = WatchDay.of(sampleState().tasks(), TODAY, ZONE)
        assertEquals(listOf("gym", "read"), tileTasks(day, LocalTime.of(12, 0)).map { it.id })
        assertTrue(tileTasks(WatchDay(emptyList(), emptyList(), emptyList()), LocalTime.NOON).isEmpty())
    }

    @Test fun tileClickIdIsReversible() {
        val click = TileClick("a:b", "123")
        assertEquals(click, TileClick.parse(click.id))
        assertNull(TileClick.parse("open:today:"))
        assertNull(TileClick.parse(null))
    }

    @Test fun formats() {
        assertEquals("1:05", formatClock(65))
        assertEquals("1:01:05", formatClock(3665))
        assertEquals("1 ч 30 мин", formatMinutes(90))
        assertEquals("18:00 · 1 ч · тест", sampleState().task("gym")!!.whenText(TODAY))
        assertEquals("вчера · тест", sampleState().task("bill")!!.whenText(TODAY))
    }
}
