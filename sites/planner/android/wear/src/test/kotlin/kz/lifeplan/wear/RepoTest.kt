package kz.lifeplan.wear

import java.io.File
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.runTest
import kz.lifeplan.shared.watch.AddNoteOp
import kz.lifeplan.shared.watch.AddTaskOp
import kz.lifeplan.shared.watch.DeleteTaskOp
import kz.lifeplan.shared.watch.LogTimeOp
import kz.lifeplan.shared.watch.SetStatusOp
import kz.lifeplan.shared.watch.WatchImportance
import kz.lifeplan.shared.watch.WatchRunning
import kz.lifeplan.shared.watch.WatchStatus
import kz.lifeplan.wear.data.Repo
import kz.lifeplan.wear.data.StateFile
import kz.lifeplan.wear.voice.ParsedPhrase
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@OptIn(ExperimentalCoroutinesApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(application = android.app.Application::class)
class RepoTest {
    @get:Rule val folder = TemporaryFolder()
    private val effects = FakeEffects()
    private var now = at("12:00")

    private fun file() = File(folder.root, "state.json")
    private fun TestScope.repo() =
        Repo(StateFile(file()), effects, TestScope(UnconfinedTestDispatcher(testScheduler)), { now }, { ZONE })

    @Test fun offlineChangesSurviveRestartAndAreSentAgain() = runTest {
        val first = repo()
        first.onSnapshot(sampleSnapshot())
        first.toggleDone("gym")
        val sent = effects.sent.toList()
        assertEquals(1, sent.size)

        val second = repo()
        assertEquals(WatchStatus.DONE, second.state.value.task("gym")?.status)
        second.resend()
        assertEquals("Повторяем ту же операцию, а не новую", sent + sent, effects.sent)
    }

    @Test fun confirmedOpsAreForgotten() = runTest {
        val repo = repo()
        repo.onSnapshot(sampleSnapshot())
        repo.toggleDone("gym")
        val snapshot = sampleSnapshot(at("12:01")).let { s ->
            s.copy(
                appliedOps = effects.sent.map { it.id },
                tasks = s.tasks.map { if (it.id == "gym") it.copy(status = WatchStatus.DONE, doneAt = now) else it },
            )
        }
        repo.onSnapshot(snapshot)
        assertTrue(repo.state.value.pending.isEmpty())
        assertEquals(WatchStatus.DONE, repo.state.value.task("gym")?.status)
    }

    @Test fun voiceTaskIsUnderstoodAndCanBeUndone() = runTest {
        val repo = repo()
        val phrase = ParsedPhrase.parse("завтра в 18:30 бассейн", TODAY.atTime(12, 0), emptyList())
        val id = repo.addTask(phrase)
        val op = effects.sent.single() as AddTaskOp
        assertEquals("2026-12-29", op.date)
        assertEquals("18:30", op.startTime)
        assertEquals("завтра в 18:30 бассейн", op.phrase)
        assertEquals("Бассейн", repo.state.value.task(id)?.title)
        repo.undoAdd(id)
        assertNull(repo.state.value.task(id))
        assertTrue(effects.sent.last() is DeleteTaskOp)
    }

    @Test fun phraseWithoutDayMeansToday() {
        val p = ParsedPhrase.parse("купить хлеб", TODAY.atTime(12, 0), emptyList())
        assertEquals(TODAY, p.date)
        assertEquals(WatchImportance.NEED, p.importance)
        assertTrue(ParsedPhrase.parse("завтра", TODAY.atTime(12, 0), emptyList()).title.isNotBlank())
    }

    @Test fun timerLogsEachSegmentAndDoneStopsIt() = runTest {
        val repo = repo()
        repo.onSnapshot(sampleSnapshot())
        repo.startTimer("read")
        now += 10 * 60_000L
        repo.pauseTimer()
        now += 60 * 60_000L // пауза в счёт не идёт
        repo.startTimer("read")
        now += 5 * 60_000L
        assertEquals(15 * 60, repo.state.value.timer?.elapsedSec(now))
        repo.toggleDone("read")
        assertNull(repo.state.value.timer)
        val logs = effects.sent.filterIsInstance<LogTimeOp>()
        assertEquals(listOf(null, 600, null, 300), logs.map { it.seconds })
        assertEquals("Пауза закрывает ту же строку", logs[0].logId, logs[1].logId)
        assertTrue("Продолжение открывает новую", logs[1].logId != logs[2].logId)
        assertEquals(900, repo.state.value.task("read")?.loggedSec)
        assertTrue("Сначала время, потом отметка", effects.sent.last() is SetStatusOp)
    }

    @Test fun onlyOneTimerRunsAndAccidentalStartIsNotLogged() = runTest {
        val repo = repo()
        repo.onSnapshot(sampleSnapshot())
        repo.startTimer("read")
        now += 2_000
        repo.startTimer("gym")
        assertEquals("gym", repo.state.value.timer?.taskId)
        val logs = effects.sent.filterIsInstance<LogTimeOp>()
        assertEquals("Случайный отрезок удаляется", listOf("read" to null, "read" to 0, "gym" to null), logs.map { it.taskId to it.seconds })
        assertEquals(0, repo.state.value.task("read")?.loggedSec)
    }

    @Test fun timerFollowsOtherDevices() = runTest {
        val repo = repo()
        repo.onSnapshot(sampleSnapshot().copy(running = WatchRunning("web", "gym", at("11:50"))))
        assertEquals("Запущенный на сайте виден на часах", 600, repo.state.value.timer?.elapsedSec(now))
        assertEquals("Тренировка в зале", repo.state.value.timer?.title)

        repo.startTimer("read")
        val stale = sampleSnapshot(at("12:01")).copy(running = WatchRunning("web", "gym", at("11:50")))
        repo.onSnapshot(stale)
        assertEquals("Снимок без наших нажатий таймер не откатывает", "read", repo.state.value.timer?.taskId)

        repo.onSnapshot(sampleSnapshot(at("12:02")).copy(appliedOps = effects.sent.map { it.id }))
        assertNull("Остановили на сайте", repo.state.value.timer)
        repo.onSnapshot(sampleSnapshot(at("12:03")).copy(running = WatchRunning("old", "gym", now - 13 * 3600_000L)))
        assertNull("Забытый таймер часы не подхватывают", repo.state.value.timer)
    }

    @Test fun forgottenTimerIsNotCounted() = runTest {
        val repo = repo()
        repo.onSnapshot(sampleSnapshot())
        repo.startTimer("read")
        now += 13 * 3600_000L
        repo.stopTimer()
        assertNull(repo.state.value.timer)
        assertEquals(listOf<Int?>(null), effects.sent.filterIsInstance<LogTimeOp>().map { it.seconds })
    }

    @Test fun timerSignalComesOnceAfterPlannedTime() = runTest {
        val repo = repo()
        repo.onSnapshot(sampleSnapshot())
        repo.startTimer("read") // план 30 минут
        now += 29 * 60_000L
        repo.onWake()
        assertTrue(effects.signals.isEmpty())
        now += 60_000L
        repo.onWake()
        repo.onWake()
        assertEquals(1, effects.signals.size)
        assertTrue(repo.state.value.timer!!.running)
    }

    @Test fun reminderIsShownOnceAndSnoozeRepeatsIt() = runTest {
        val repo = repo()
        repo.onSnapshot(sampleSnapshot())
        assertEquals(at("17:50"), repo.nextWakeAt())
        now = at("17:50")
        repo.onWake()
        repo.onWake()
        assertEquals(listOf("gym"), effects.reminders.map { it.task.id })
        repo.snooze("gym", 10)
        assertEquals(at("18:00"), repo.nextWakeAt())
        now = at("18:00")
        repo.onWake()
        repo.onWake()
        assertEquals(2, effects.reminders.size)
    }

    @Test fun snoozeEndsWhenTaskIsDone() = runTest {
        val repo = repo()
        repo.onSnapshot(sampleSnapshot())
        repo.snooze("gym", 10)
        repo.toggleDone("gym")
        now = at("12:30")
        repo.onWake()
        assertTrue(effects.reminders.isEmpty())
    }

    @Test fun tileClickIsHandledOnceEvenIfRepeated() = runTest {
        val repo = repo()
        repo.onSnapshot(sampleSnapshot())
        repo.markDoneFromTile("gym", "1")
        repo.toggleDone("gym") // вернули в работу в приложении
        repo.markDoneFromTile("gym", "1") // система прислала старое нажатие ещё раз
        assertEquals(WatchStatus.OPEN, repo.state.value.task("gym")?.status)
        repo.markDoneFromTile("gym", "2")
        assertEquals(WatchStatus.DONE, repo.state.value.task("gym")?.status)
    }

    @Test fun emptyNoteIsNotSent() = runTest {
        val repo = repo()
        repo.onSnapshot(sampleSnapshot())
        repo.addNote("gym", "  ")
        repo.addNote("gym", "Полотенце")
        assertEquals("Полотенце", (effects.sent.single() as AddNoteOp).text)
        assertEquals("Взять форму и воду\nПолотенце", repo.state.value.task("gym")?.notes)
    }

    @Test fun brokenFileDoesNotCrashTheApp() = runTest {
        file().writeText("{не json")
        val repo = repo()
        assertNull(repo.state.value.snapshot)
        assertFalse(file().exists())
        repo.onSnapshot(sampleSnapshot())
        assertTrue(repo.state.value.tasks().isNotEmpty())
    }
}
