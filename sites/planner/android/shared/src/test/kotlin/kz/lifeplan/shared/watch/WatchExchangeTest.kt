package kz.lifeplan.shared.watch

import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class WatchExchangeTest {
    private val today = LocalDate.of(2026, 12, 28)
    private val zone = ZoneId.of("Asia/Qyzylorda")
    private val noon = today.atTime(12, 0).atZone(zone).toInstant().toEpochMilli()
    private fun task(id: String, time: String? = null, imp: WatchImportance = WatchImportance.NEED, date: String? = "2026-12-28") =
        WatchTask(id = id, title = id, startTime = time, importance = imp, date = date)

    private fun snap(vararg tasks: WatchTask, applied: List<String> = emptyList(), at: Long = 1) =
        WatchSnapshot(generatedAt = at, tasks = tasks.toList(), appliedOps = applied)

    @Test fun snapshotSurvivesTheWire() {
        val s = snap(task("a", "18:00").copy(notes = "Взять «форму»\nи воду"), applied = listOf("x"))
        assertEquals(s, WatchProtocol.decodeSnapshot(WatchProtocol.encodeSnapshot(s)))
    }

    @Test fun switchedOffRemindersStayOff() {
        val sent = snap().copy(defaultRemindMin = null)
        val got = WatchProtocol.decodeSnapshot(WatchProtocol.encodeSnapshot(sent))
        val add = listOf(AddTaskOp("1", 1, "n", "Новая", "2026-12-28", "18:00"))
        assertNull(WatchMerge.tasks(got, add).single().remindMin)
        assertEquals(15, WatchMerge.tasks(got.copy(defaultRemindMin = 15), add).single().remindMin)
        assertEquals("Телефон ещё не подключали", 10, WatchMerge.tasks(null, add).single().remindMin)
    }

    @Test fun everyOpSurvivesTheWire() {
        val ops = listOf(
            SetStatusOp("1", 1, "t", WatchStatus.DONE),
            AddTaskOp("2", 1, "t", "Купить воду", "2026-12-28", "18:00", 30, WatchImportance.MUST),
            AddNoteOp("3", 1, "t", "заметка"),
            AddCommentOp("4", 1, "t", "вывод", 4),
            MoveTaskOp("5", 1, "t", "2026-12-29"),
            LogTimeOp("6", 1, "t", "log", 0, 90),
            LogTimeOp("6a", 1, "t", "log", 0),
            DeleteTaskOp("7", 1, "t"),
        )
        ops.forEach { assertEquals(it, WatchProtocol.decodeOp(WatchProtocol.encodeOp(it))) }
        assertTrue(WatchProtocol.encodeOp(ops[0]).decodeToString().contains("\"op\":\"set_status\""))
    }

    @Test fun unknownFieldsFromNewerPhoneAreIgnored() {
        val s = WatchProtocol.json.decodeFromString(
            WatchSnapshot.serializer(), """{"generatedAt":5,"future":1,"tasks":[{"id":"a","title":"A","new":true}]}""",
        )
        assertEquals("A", s.tasks.single().title)
    }

    @Test fun ownChangeStaysVisibleUntilPhoneConfirmsIt() {
        val op = SetStatusOp("op1", 50, "a", WatchStatus.DONE)
        val old = snap(task("a"))
        assertEquals(WatchStatus.DONE, WatchMerge.tasks(old, listOf(op)).single().status)
        // После подтверждения решает телефон, даже если там задачу уже вернули в работу.
        val confirmed = snap(task("a"), applied = listOf("op1"), at = 2)
        assertEquals(WatchStatus.OPEN, WatchMerge.tasks(confirmed, listOf(op)).single().status)
        assertTrue(WatchMerge.stillPending(confirmed, listOf(op)).isEmpty())
    }

    @Test fun taskAddedOfflineCanBeDoneAndMovedAtOnce() {
        val add = AddTaskOp("1", 1, "n", "Новая", "2026-12-28")
        val done = SetStatusOp("2", 9, "n", WatchStatus.DONE)
        val undo = SetStatusOp("3", 10, "n", WatchStatus.OPEN)
        val move = MoveTaskOp("4", 11, "n", "2026-12-29")
        val t = WatchMerge.tasks(null, listOf(add, done, undo, move)).single()
        assertEquals("2026-12-29", t.date)
        assertEquals(WatchStatus.OPEN, t.status)
        assertNull(t.doneAt)
    }

    @Test fun confirmedAddWithPendingDoneDoesNotDuplicate() {
        val ops = listOf(AddTaskOp("1", 1, "n", "Новая", "2026-12-28"), SetStatusOp("2", 9, "n", WatchStatus.DONE))
        val t = WatchMerge.tasks(snap(task("n"), applied = listOf("1")), ops)
        assertEquals(1, t.size)
        assertEquals(WatchStatus.DONE, t.single().status)
    }

    @Test fun undoneVoiceTaskDisappears() {
        val ops = listOf(AddTaskOp("1", 1, "n", "Ой", "2026-12-28"), DeleteTaskOp("2", 2, "n"))
        assertTrue(WatchMerge.tasks(null, ops).isEmpty())
        assertTrue(WatchMerge.tasks(snap(task("n"), applied = listOf("1")), ops).isEmpty())
    }

    @Test fun opsForUnknownTaskAreHarmless() =
        assertTrue(WatchMerge.tasks(snap(), listOf(AddNoteOp("1", 1, "gone", "x"))).isEmpty())

    @Test fun notesAreAppendedNotReplaced() {
        assertEquals("было\nстало", WatchMerge.appendNote("было\n", " стало "))
        assertEquals("стало", WatchMerge.appendNote(null, "стало"))
    }

    @Test fun lateSnapshotDoesNotRollBack() {
        val new = snap(task("b"), at = 20)
        assertEquals(new, WatchMerge.newer(new, snap(task("a"), at = 10)))
        assertEquals(new, WatchMerge.newer(null, new))
    }

    @Test fun appliedOpsAreBoundedAndUnique() {
        var list = (1..WatchProtocol.APPLIED_OPS_LIMIT).map { "$it" }
        list = WatchProtocol.rememberApplied(list, "new")
        assertEquals(WatchProtocol.APPLIED_OPS_LIMIT, list.size)
        assertEquals("new", list.last())
        assertEquals(list, WatchProtocol.rememberApplied(list, "new"))
    }

    @Test fun dayIsSortedByTimeThenImportance() {
        val day = WatchDay.of(
            listOf(
                task("want", imp = WatchImportance.WANT), task("must", imp = WatchImportance.MUST),
                task("late", "18:00"), task("early", "09:30"),
                task("old", date = "2026-12-27"), task("tomorrow", date = "2026-12-29"),
                task("done").copy(status = WatchStatus.DONE, doneAt = noon),
                task("late win", date = "2026-12-20").copy(status = WatchStatus.DONE, doneAt = noon - 1),
                task("done yesterday").copy(status = WatchStatus.DONE, doneAt = noon - 24 * 3600_000L),
                task("skipped").copy(status = WatchStatus.SKIPPED),
            ),
            today, zone,
        )
        assertEquals(listOf("early", "late", "must", "want"), day.open.map { it.id })
        assertEquals(listOf("old"), day.overdue.map { it.id })
        assertEquals(listOf("done", "late win"), day.done.map { it.id })
        assertEquals(6, day.total)
    }

    @Test fun nextTaskFollowsTheClock() {
        val day = WatchDay.of(listOf(task("early", "09:30"), task("late", "18:00"), task("any")), today, zone)
        assertEquals("early", day.next(LocalTime.of(10, 0))?.id)
        assertEquals("late", day.next(LocalTime.of(11, 0))?.id)
        assertEquals("any", day.next(LocalTime.of(20, 0))?.id)
        assertNull(WatchDay.of(emptyList(), today, zone).next(LocalTime.NOON))
    }
}
