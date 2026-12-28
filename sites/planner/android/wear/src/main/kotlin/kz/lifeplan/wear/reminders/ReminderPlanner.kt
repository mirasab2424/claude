package kz.lifeplan.wear.reminders

import java.time.ZoneId
import kz.lifeplan.shared.watch.WatchStatus
import kz.lifeplan.shared.watch.WatchTask
import kz.lifeplan.shared.watch.localDate
import kz.lifeplan.shared.watch.localTime
import kz.lifeplan.wear.data.WatchState

data class Reminder(val task: WatchTask, val at: Long, val key: String, val startsAt: Long?)

/** Решает, о чём и когда напоминать. Без Android, чтобы проверять тестами. */
object ReminderPlanner {
    private const val MINUTE = 60_000L

    /** Будильник обычно срабатывает сразу; больше этого опоздания — момент «заранее» считаем упущенным. */
    private const val LEAD_TOLERANCE = 2 * MINUTE

    /** О деле, которое началось раньше, напоминать уже поздно. */
    private const val LATE_LIMIT = 60 * MINUTE

    fun plan(state: WatchState, now: Long, zone: ZoneId): List<Reminder> {
        val open = state.tasks().filter { it.status == WatchStatus.OPEN }
        return open.mapNotNull { task ->
            state.snoozed[task.id]?.let { return@mapNotNull Reminder(task, it, key(task), startOf(task, zone)) }
            val lead = task.remindMin ?: return@mapNotNull null
            val start = startOf(task, zone) ?: return@mapNotNull null
            if (key(task) in state.reminded) return@mapNotNull null
            val early = start - lead * MINUTE
            val at = when {
                now <= early + LEAD_TOLERANCE -> early
                now <= start + LATE_LIMIT -> start
                else -> return@mapNotNull null
            }
            Reminder(task, at, key(task), start)
        }.sortedBy { it.at }
    }

    /** Перенесли на другое время — ключ другой, напомним снова. */
    fun key(task: WatchTask): String = "${task.id}@${task.date} ${task.startTime}"

    private fun startOf(task: WatchTask, zone: ZoneId): Long? {
        val date = task.localDate() ?: return null
        val time = task.localTime() ?: return null
        return date.atTime(time).atZone(zone).toInstant().toEpochMilli()
    }
}
