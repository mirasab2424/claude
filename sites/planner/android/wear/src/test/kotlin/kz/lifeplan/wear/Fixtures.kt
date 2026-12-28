package kz.lifeplan.wear

import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import kz.lifeplan.shared.watch.WatchArea
import kz.lifeplan.shared.watch.WatchImportance
import kz.lifeplan.shared.watch.WatchOp
import kz.lifeplan.shared.watch.WatchSnapshot
import kz.lifeplan.shared.watch.WatchStatus
import kz.lifeplan.shared.watch.WatchTask
import kz.lifeplan.wear.data.Effects
import kz.lifeplan.wear.data.WatchState
import kz.lifeplan.wear.reminders.Reminder
import kz.lifeplan.wear.timer.TaskTimer

/** Выдуманные задачи: данных пользователя в тестах нет. */
val ZONE: ZoneId = ZoneId.of("Asia/Qyzylorda")
val TODAY: LocalDate = LocalDate.of(2026, 12, 28)

fun at(time: String, date: LocalDate = TODAY): Long =
    date.atTime(LocalTime.parse(time)).atZone(ZONE).toInstant().toEpochMilli()

fun sampleSnapshot(generatedAt: Long = at("08:00")) = WatchSnapshot(
    generatedAt = generatedAt,
    areas = listOf(
        WatchArea("sport", "Спорт", "coral"), WatchArea("know", "Знание", "blue"), WatchArea("home", "Дом", "lime"),
    ),
    tasks = listOf(
        WatchTask(
            "gym", "Тренировка в зале", WatchImportance.MUST, "sport", "2026-12-28", "18:00", 60,
            notes = "Взять форму и воду", remindMin = 10, isTest = true,
        ),
        WatchTask("read", "Прочитать главу о Kotlin", WatchImportance.NEED, "know", "2026-12-28", durationMin = 30, isTest = true),
        WatchTask("shelf", "Повесить полку", WatchImportance.WANT, "home", "2026-12-28", isTest = true),
        WatchTask("bill", "Оплатить интернет", WatchImportance.NEED, "home", "2026-12-27", isTest = true),
        WatchTask(
            "run", "Зарядка", WatchImportance.NEED, "sport", "2026-12-28", "07:30",
            status = WatchStatus.DONE, doneAt = at("07:50"), isTest = true,
        ),
        WatchTask("next", "Созвон", WatchImportance.NEED, null, "2026-12-29", "10:00", remindMin = 30, isTest = true),
    ),
)

fun sampleState() = WatchState(snapshot = sampleSnapshot())

class FakeEffects : Effects {
    val sent = mutableListOf<WatchOp>()
    val reminders = mutableListOf<Reminder>()
    val signals = mutableListOf<TaskTimer>()
    override suspend fun send(ops: List<WatchOp>) { sent += ops }
    override fun stateChanged(old: WatchState, new: WatchState) = Unit
    override fun showReminder(reminder: Reminder, now: Long) { reminders += reminder }
    override fun showTimerSignal(timer: TaskTimer) { signals += timer }
}
