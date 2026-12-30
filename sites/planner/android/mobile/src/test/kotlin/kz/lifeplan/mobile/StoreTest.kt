package kz.lifeplan.mobile

import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kz.lifeplan.mobile.data.Store
import kz.lifeplan.mobile.data.Table
import kz.lifeplan.mobile.data.WEAK_TIME
import kz.lifeplan.mobile.data.fields
import kz.lifeplan.mobile.data.str
import kz.lifeplan.shared.TaskStatus
import kz.lifeplan.shared.Uuids
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.time.LocalDate

@RunWith(RobolectricTestRunner::class)
class StoreTest {
    private val clock = TestClock()

    @Test fun `типы по умолчанию видны без сети и не уходят на сервер`() = runTest {
        val store = testStore(clock)
        assertEquals(5, store.load().areas.size)
        assertEquals(0, store.pending())
    }

    @Test fun `правка переживает перезапуск и отправляется только изменёнными полями`() = runTest {
        val db = memoryDb()
        val store = testStore(clock, db)
        val (id) = store.createTask(fields("title" to "Зал", "date" to TODAY))
        store.applyRemote(store.outgoing().sent, JsonObject(emptyMap()), 1)
        assertEquals(0, store.pending())

        store.updateTask(id, fields("title" to "Зал", "notes" to "взять воду"))
        val again = testStore(clock, db)
        assertEquals("взять воду", again.load().task(id)!!.notes)
        val row = again.outgoing().changes.getValue("tasks").jsonArray.single().jsonObject
        assertEquals(setOf("id", "updated_at", "notes"), row.keys)
        assertEquals(1, again.cursor())
    }

    @Test fun `у каждого поля своё время правки`() = runTest {
        val store = testStore(clock)
        val (id) = store.createTask(fields("title" to "А"))
        store.applyRemote(store.outgoing().sent, JsonObject(emptyMap()), 1)
        store.updateTask(id, fields("title" to "Б"))
        store.updateTask(id, fields("notes" to "в"))
        val rows = store.outgoing().changes.getValue("tasks").jsonArray.map { it.jsonObject }
        assertEquals(2, rows.size)
        assertTrue(rows[0].str("updated_at")!! < rows[1].str("updated_at")!!)
        assertTrue("title" in rows[0] && "notes" !in rows[0])
    }

    @Test fun `ответ сервера не стирает неотправленное и хранит незнакомые поля`() = runTest {
        val store = testStore(clock)
        val (id) = store.createTask(fields("title" to "Моё"))
        val sent = store.outgoing()
        // Пока шёл запрос, заголовок поменяли ещё раз.
        store.updateTask(id, fields("title" to "Моё новое"))
        val remote = JsonObject(fields("id" to id, "title" to "Моё", "notes" to "с сайта", "number" to 7, "future_field" to "x"))
        store.applyRemote(sent.sent, JsonObject(mapOf("tasks" to JsonArray(listOf(remote)), "unknown_table" to JsonArray(emptyList()))), 5)
        val task = store.load().task(id)!!
        assertEquals("Моё новое", task.title)
        assertEquals("с сайта", task.notes)
        assertEquals(7, task.number)
        assertEquals("x", store.load().raw(Table.TASKS, id)!!.json.str("future_field"))
        assertEquals(1, store.pending())
    }

    @Test fun `повторяющаяся задача получает следующую запись, отмена её убирает`() = runTest {
        val store = testStore(clock)
        val (id) = store.createTask(fields("title" to "Слова", "date" to TODAY, "repeat_rule" to "FREQ=DAILY", "notes" to "20 штук"))
        val undo = store.finishTask(id)
        val next = store.load().task(Uuids.nextOccurrence(id))!!
        assertEquals(TODAY.plusDays(1), next.date)
        assertEquals(id, next.seriesId)
        assertEquals("20 штук", next.notes)
        assertTrue(next.isOpen)
        undo()
        assertTrue(store.load().task(id)!!.isOpen)
        assertNull(store.load().task(next.id))
        // Повторная отметка возвращает ту же запись, а не вторую.
        store.finishTask(id)
        assertEquals(2, store.load().tasks.size)
        store.reopenTask(id)
        assertEquals(1, store.load().tasks.size)
    }

    @Test fun `просроченный повтор перескакивает на завтра`() = runTest {
        val store = testStore(clock)
        val (id) = store.createTask(fields("title" to "Слова", "date" to TODAY.minusDays(4), "repeat_rule" to "FREQ=DAILY"))
        store.finishTask(id, TaskStatus.SKIPPED)
        assertEquals(TODAY.plusDays(1), store.load().task(Uuids.nextOccurrence(id))!!.date)
        assertNull(store.load().task(id)!!.doneAt)
    }

    @Test fun `перенос вперёд считается, назад — нет`() = runTest {
        val store = testStore(clock)
        val (id) = store.createTask(fields("title" to "Отчёт", "date" to TODAY))
        store.moveTask(id, TODAY.plusDays(1))
        store.moveTask(id, TODAY)
        assertEquals(1, store.load().task(id)!!.movedCount)
        store.updateTask(id, fields("date" to null))
        assertNull(store.load().task(id)!!.date)
    }

    @Test fun `идёт только один таймер, выполнение его останавливает`() = runTest {
        val store = testStore(clock)
        val (a) = store.createTask(fields("title" to "А", "date" to TODAY))
        val (b) = store.createTask(fields("title" to "Б", "date" to TODAY))
        store.startTimer(a)
        clock.at = clock.at.plusMinutes(25)
        store.startTimer(b)
        assertEquals(25, store.load().spentMin(a))
        assertEquals(b, store.load().runningTimer!!.taskId)
        assertNull(store.load().spentMin(b))
        clock.at = clock.at.plusMinutes(10)
        store.finishTask(b)
        assertNull(store.load().runningTimer)
        assertEquals(10, store.load().spentMin(b))
    }

    @Test fun `значения по умолчанию уходят со слабым временем`() = runTest {
        val store = testStore(clock)
        store.createTask(fields("title" to "А", "date" to TODAY))
        val rows = store.outgoing().changes.getValue("tasks").jsonArray.map { it.jsonObject }
        assertEquals(WEAK_TIME, rows[0].str("updated_at"))
        assertTrue("importance" in rows[0] && "created_at" in rows[0] && "title" !in rows[0])
        assertEquals(setOf("id", "updated_at", "title", "date"), rows[1].keys)
    }

    @Test fun `следующая запись повтора не спорит с другим устройством`() = runTest {
        val store = testStore(clock)
        val (id) = store.createTask(fields("title" to "Слова", "date" to TODAY, "repeat_rule" to "FREQ=DAILY"))
        store.finishTask(id)
        val next = Uuids.nextOccurrence(id)
        val strong = store.outgoing(500).changes.getValue("tasks").jsonArray.map { it.jsonObject }.filter { it.str("id") == next && it.str("updated_at") != WEAK_TIME }
        assertEquals(setOf("id", "updated_at", "deleted_at"), strong.single().keys)
        // Изменённая следующая запись при отмене остаётся.
        store.updateTask(next, fields("notes" to "с заметкой"))
        store.reopenTask(id)
        assertNotNull(store.load().task(next))
    }

    @Test fun `правка всегда новее того, что заменяет, даже если часы отстают`() = runTest {
        val store = testStore(clock)
        val remote = JsonObject(fields("id" to "t", "title" to "Старое", "updated_at" to "2026-12-28T09:00:00.000Z", "status" to "open"))
        store.applyRemote(emptyList(), JsonObject(mapOf("tasks" to JsonArray(listOf(remote)))), 1)
        store.updateTask("t", fields("title" to "Новое"))
        assertEquals("2026-12-28T09:00:00.001Z", store.load().raw(Table.TASKS, "t")!!.json.str("updated_at"))
    }

    @Test fun `отказ сервера не теряет запись и не мешает остальным`() = runTest {
        val store = testStore(clock)
        val (id) = store.createTask(fields("title" to "А"))
        store.applyRemote(store.outgoing().sent, JsonObject(emptyMap()), 1)
        store.updateTask(id, fields("notes" to "б"))
        fun no(code: String) = listOf(Store.Rejected("tasks", id, code, "Не подходит"))
        // Нет на сервере: в следующий раз уходит целиком.
        store.applyRemote(store.outgoing().sent, JsonObject(emptyMap()), 2, no("missing"))
        val rows = store.outgoing().changes.getValue("tasks").jsonArray.map { it.jsonObject }
        assertTrue(rows.any { "title" in it } && rows.any { "notes" in it })
        store.applyRemote(store.outgoing().sent, JsonObject(emptyMap()), 3, no("invalid"))
        assertEquals(1, store.held())
        assertEquals(0, store.outgoing().sent.size)
        store.updateTask(id, fields("notes" to "в"))
        assertEquals(0, store.held())
        assertEquals(1, store.outgoing().sent.size)
    }

    @Test fun `сервер из старой копии получает всё заново`() = runTest {
        val store = testStore(clock)
        store.createTask(fields("title" to "А"))
        store.applyRemote(store.outgoing().sent, JsonObject(emptyMap()), 50)
        assertEquals(0, store.pending())
        store.applyRemote(emptyList(), JsonObject(emptyMap()), 3)
        assertTrue("\"А\"" in store.outgoing().changes.toString())
        assertEquals(3, store.cursor())
    }

    @Test fun `два таймера после обмена сводятся к последнему, забытый не трогаем`() = runTest {
        val store = testStore(clock)
        val (a) = store.createTask(fields("title" to "А"))
        fun log(id: String, at: String) = JsonObject(fields("id" to id, "task_id" to a, "started_at" to at, "duration_sec" to null, "deleted_at" to null))
        store.applyRemote(emptyList(), JsonObject(mapOf("time_logs" to JsonArray(listOf(
            log("old", "2026-12-26T00:00:00.000Z"), log("x", "2026-12-28T04:00:00.000Z"), log("y", "2026-12-28T04:30:00.000Z"),
        )))), 1)
        store.settleTimers()
        val logs = store.load().timeLogs.associate { it.id to it.durationSec }
        assertEquals(mapOf("old" to null, "x" to 1800, "y" to null), logs)
        assertEquals("y", store.load().runningTimer!!.id)
        store.stopTimer()
        assertNull(store.load().running(clock.at, ZONE))
        assertEquals("old", store.load().runningTimer!!.id)
    }

    @Test fun `удаление мягкое и отменяется`() = runTest {
        val store = testStore(clock)
        val (id) = store.createTask(fields("title" to "А"))
        val undo = store.removeTask(id)
        assertNull(store.load().task(id))
        assertNotNull(store.load().raw(Table.TASKS, id))
        undo()
        assertNotNull(store.load().task(id))
        assertFalse(store.load().raw(Table.TASKS, id)!!.deleted)
        assertEquals(LocalDate.of(2026, 12, 28), store.today())
    }
}
