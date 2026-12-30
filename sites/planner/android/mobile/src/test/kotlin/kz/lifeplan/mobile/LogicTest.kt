package kz.lifeplan.mobile

import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.JsonObject
import kz.lifeplan.mobile.calendar.PhoneCalendar
import kz.lifeplan.mobile.data.Capture
import kz.lifeplan.mobile.data.DayPlan
import kz.lifeplan.mobile.data.Picks
import kz.lifeplan.mobile.data.PlannerJson
import kz.lifeplan.mobile.data.Rec
import kz.lifeplan.mobile.data.Snapshot
import kz.lifeplan.mobile.data.Store
import kz.lifeplan.mobile.data.Table
import kz.lifeplan.mobile.data.capture
import kz.lifeplan.mobile.data.fields
import kz.lifeplan.mobile.remind.Alarm
import kz.lifeplan.mobile.remind.ReminderPlan
import kz.lifeplan.mobile.watch.WatchSync
import kz.lifeplan.shared.Importance
import kz.lifeplan.shared.Uuids
import kz.lifeplan.shared.watch.AddCommentOp
import kz.lifeplan.shared.watch.AddNoteOp
import kz.lifeplan.shared.watch.AddTaskOp
import kz.lifeplan.shared.watch.DeleteTaskOp
import kz.lifeplan.shared.watch.LogTimeOp
import kz.lifeplan.shared.watch.MoveTaskOp
import kz.lifeplan.shared.watch.SetStatusOp
import kz.lifeplan.shared.watch.WatchOp
import kz.lifeplan.shared.watch.WatchProtocol
import kz.lifeplan.shared.watch.WatchStatus
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.time.LocalDateTime
import java.time.LocalTime

@RunWith(RobolectricTestRunner::class)
class LogicTest {
    private val now = LocalDateTime.of(2026, 12, 28, 10, 0)
    private val store = testStore()

    private suspend fun Store.add(phrase: String, picks: Picks = Picks()) = capture(Capture.draft(phrase, picks, load(), now), now, 10)
    private suspend fun titled(title: String) = store.load().tasks.first { it.title == title }

    // ---------- быстрый ввод ----------

    @Test fun `фраза становится полной задачей`() = runTest {
        store.add("завтра в 18:30 зал на час !!")
        val t = titled("Зал")
        assertEquals(TODAY.plusDays(1), t.date)
        assertEquals(LocalTime.of(18, 30), t.startTime)
        assertEquals(60, t.durationMin)
        assertEquals(Importance.MUST, t.importance)
        assertEquals("Спорт", store.load().area(t.areaId)!!.name)
        assertEquals(10, t.remindMin)
    }

    @Test fun `без дня — на сегодня, выбор касанием сильнее слов`() = runTest {
        store.add("купить билеты")
        assertEquals(TODAY, titled("Купить билеты").date)
        store.add("завтра кино", Picks(day = Picks.Day(null), importance = Importance.WANT))
        assertNull(titled("Кино").date)
        assertEquals(Importance.WANT, titled("Кино").importance)
    }

    @Test fun `повторно введённое берёт тип и длительность из прошлого раза`() = runTest {
        store.add("разбор почты 25 минут #работа")
        val before = titled("Разбор почты")
        val d = Capture.draft("разбор почты завтра", Picks(), store.load(), now)
        assertEquals(before.areaId, d.areaId)
        assertEquals(25, d.durationMin)
    }

    @Test fun `новый тип создаётся один раз`() = runTest {
        store.add("купить струны #музыка")
        store.add("выучить аккорды #музыка")
        assertEquals(1, store.load().areas.count { it.name == "Музыка" })
        assertEquals(titled("Купить струны").areaId, titled("Выучить аккорды").areaId)
    }

    @Test fun `напоминание не ставится в прошлое`() = runTest {
        store.add("в 10:05 созвон")
        assertEquals(0, titled("Созвон").remindMin)
    }

    @Test fun `поделились списком или статьёй`() {
        assertTrue(Capture.looksLikeList("- молоко\n- хлеб\n- сыр"))
        assertEquals(listOf("молоко", "хлеб"), Capture.lines("1. молоко\n\n2) хлеб"))
        assertTrue(!Capture.looksLikeList("Как устроен PHP\nhttps://example.com/a"))
        val d = Capture.draft(Capture.single("Как устроен PHP\nhttps://example.com/a"), Picks(), kz.lifeplan.mobile.data.Snapshot(), now)
        assertEquals("Как устроен PHP", d.task.title)
        assertEquals("https://example.com/a", d.task.notes)
    }

    // ---------- день и напоминания ----------

    @Test fun `что делать сейчас`() = runTest {
        store.add("в 10:30 созвон")
        store.add("прочитать главу")
        val plan = DayPlan.of(store.load(), TODAY, TODAY)
        assertEquals(DayPlan.Next.State.SOON, plan.next(LocalTime.of(10, 0))!!.state)
        assertEquals("Прочитать главу", plan.next(LocalTime.of(8, 0))!!.task.title)
        assertEquals(DayPlan.Next.State.NOW, plan.next(LocalTime.of(10, 40))!!.state)
    }

    @Test fun `будильник ставится на ближайшее, старое не всплывает`() = runTest {
        store.add("в 15:00 созвон")
        store.add("завтра в 9:00 врач")
        val all = ReminderPlan.all(store.load(), PhoneSettings(), emptyMap(), TODAY)
        assertEquals(now.withHour(14).withMinute(50), ReminderPlan.next(all, now))
        val due = ReminderPlan.due(all, now, now.withHour(14).withMinute(50))
        assertEquals(listOf(Alarm.Kind.TASK), due.map { it.kind })
        // Телефон был выключен до вечера: напоминание о созвоне уже не нужно, сводка — нужна.
        assertEquals(listOf(Alarm.Kind.EVENING), ReminderPlan.due(all, now, now.withHour(21).withMinute(30)).map { it.kind })
    }

    @Test fun `отложенное и выключенные сводки`() = runTest {
        store.add("прочитать главу")
        val id = titled("Прочитать главу").id
        val off = PhoneSettings(morning = null, evening = null)
        assertNull(ReminderPlan.next(ReminderPlan.all(store.load(), off, emptyMap(), TODAY), now))
        val all = ReminderPlan.all(store.load(), off, mapOf(id to now.plusMinutes(30), "нет такой" to now.plusMinutes(1)), TODAY)
        assertEquals(listOf(id), all.map { it.taskId })
    }

    // ---------- часы ----------

    private var n = 0
    private suspend fun watch(op: (String, Long) -> WatchOp) = WatchSync.apply(store, op("op${++n}", now.atZone(ZONE).toInstant().toEpochMilli()), 10, ZONE)

    @Test fun `голос с часов разбирает телефон, id остаётся от часов`() = runTest {
        val id = Uuids.random()
        repeat(2) { watch { op, at -> AddTaskOp(op, at, id, "Завтра в 7 вечера бег", "2026-12-28", phrase = "завтра в 7 вечера бег") } }
        val t = store.load().task(id)!!
        assertEquals("Бег", t.title)
        assertEquals(TODAY.plusDays(1), t.date)
        assertEquals(LocalTime.of(19, 0), t.startTime)
        assertEquals(1, store.load().tasks.size)
        watch { op, at -> DeleteTaskOp(op, at, id) }
        assertNull(store.load().task(id))
        watch { op, at -> AddNoteOp(op, at, id, "поздно") }
        assertNull(store.load().task(id))
    }

    @Test fun `отметка, заметка, вывод и перенос с часов`() = runTest {
        store.add("бег // разминка")
        val id = titled("Бег").id
        watch { op, at -> AddNoteOp(op, at, id, "темп 6:00") }
        watch { op, at -> SetStatusOp(op, at - 60_000, id, WatchStatus.DONE) }
        watch { op, at -> AddCommentOp(op, at, id, "легко", 5) }
        val snap = store.load()
        assertEquals("разминка\nтемп 6:00", snap.task(id)!!.notes)
        assertEquals("2026-12-28T04:59:00.000Z", snap.task(id)!!.doneAt)
        assertEquals(5, snap.comments.single().rating)
        watch { op, at -> SetStatusOp(op, at, id, WatchStatus.OPEN) }
        watch { op, at -> MoveTaskOp(op, at, id, "2026-12-30") }
        assertEquals(TODAY.plusDays(2), store.load().task(id)!!.date)
    }

    @Test fun `таймер часов виден на телефоне и не двоится`() = runTest {
        store.add("бег")
        store.add("чтение")
        val run = titled("Бег").id
        val at = now.atZone(ZONE).toInstant().toEpochMilli()
        store.startTimer(titled("Чтение").id)
        val log = Uuids.random()
        repeat(2) { watch { op, t -> LogTimeOp(op, t, run, log, at + 60_000) } }
        assertEquals(log, store.load().runningTimer!!.id)
        assertEquals(1, store.load().spentMin(titled("Чтение").id))
        assertEquals(log, WatchSync.snapshot(store.load(), TODAY, ZONE, 1, emptyList(), null).running!!.logId)
        repeat(2) { watch { op, t -> LogTimeOp(op, t, run, log, at + 60_000, 1500) } }
        assertNull(store.load().runningTimer)
        assertEquals(25, store.load().spentMin(run))
        watch { op, t -> LogTimeOp(op, t, run, log, at + 60_000, 0) }
        assertNull(store.load().spentMin(run))
    }

    @Test fun `дуга дня берёт часы из общей настройки`() {
        fun awake(value: String) = Snapshot(mapOf(Table.SETTINGS to mapOf("s" to Rec(
            PlannerJson.parseToJsonElement("""{"id":"s","key":"day_hours","value":$value}""") as JsonObject)))).awake
        assertEquals(7 * 60 to 23 * 60, Snapshot().awake)
        assertEquals(6 * 60 + 30 to 22 * 60, awake("""{"awake":{"start":"06:30","end":"22:00"}}"""))
        assertEquals(9 * 60 to 24 * 60, awake("""{"awake":{"start":"09:00","end":"01:00"}}"""))
        assertEquals(7 * 60 to 23 * 60, awake("""{"awake":"сломано"}"""))
    }

    @Test fun `в календарь телефона попадают дни повтора и сделанное`() = runTest {
        store.add("завтра в 18 зал на час каждую среду")
        store.add("сегодня молоко")
        store.finishTask(titled("Молоко").id)
        store.add("в этом году выучить язык")
        val plan = PhoneCalendar.plan(store.load(), TODAY)
        val gym = plan.filter { it.title == "Зал" }
        assertEquals(LocalTime.of(18, 0), gym.first().start)
        assertEquals(60, gym.first().minutes)
        assertTrue(gym.size in 12..14 && gym.drop(1).zipWithNext().all { (a, b) -> a.day.plusWeeks(1) == b.day })
        assertEquals(plan.size, plan.map { it.uid }.toSet().size)
        assertEquals(listOf("✓ Молоко"), (plan - gym.toSet()).map { it.title })
    }

    @Test fun `снимок для часов помещается в лимит`() = runTest {
        val random = java.util.Random(1)
        repeat(120) { i ->
            // Случайный текст почти не сжимается: худший случай.
            val notes = String(CharArray(3000) { ('а' + random.nextInt(32)) })
            store.createTask(fields("title" to "Задача $i", "date" to TODAY.plusDays((i % 9).toLong()), "notes" to notes))
        }
        val s = WatchSync.snapshot(store.load(), TODAY, ZONE, 1, emptyList(), null)
        assertTrue(WatchProtocol.encodeSnapshot(s).size < WatchProtocol.MAX_ITEM_BYTES)
        assertTrue(s.tasks.count { it.date == "2026-12-28" } >= 13)
        assertTrue(s.tasks.none { it.date == "2027-01-05" })
    }
}
