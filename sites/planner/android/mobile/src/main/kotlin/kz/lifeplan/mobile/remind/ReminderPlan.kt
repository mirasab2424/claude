package kz.lifeplan.mobile.remind

import kz.lifeplan.mobile.PhoneSettings
import kz.lifeplan.mobile.data.Snapshot
import kz.lifeplan.mobile.data.Task
import kz.lifeplan.shared.Horizon
import java.time.Duration
import java.time.LocalDate
import java.time.LocalDateTime

/** Одно срабатывание: задача, утренняя или вечерняя сводка. */
data class Alarm(val at: LocalDateTime, val kind: Kind, val taskId: String? = null) {
    enum class Kind { TASK, MORNING, EVENING }
}

/**
 * Чистый расчёт напоминаний. Будильник в системе всегда один — на ближайшее событие:
 * так нечему теряться, когда задачи меняются с сайта или часов.
 */
object ReminderPlan {
    /** После перезагрузки или долгого сна показываем пропущенное не старше этого. */
    private val LATE: Duration = Duration.ofHours(2)

    fun all(snap: Snapshot, s: PhoneSettings, snoozed: Map<String, LocalDateTime>, today: LocalDate): List<Alarm> {
        val tasks = snap.tasks.filter { it.isOpen && it.horizon == Horizon.DAY }
        val own = tasks.mapNotNull { t ->
            val date = t.date ?: return@mapNotNull null
            val time = t.startTime ?: return@mapNotNull null
            t.remindMin?.let { Alarm(date.atTime(time).minusMinutes(it.toLong()), Alarm.Kind.TASK, t.id) }
        }
        val later = snoozed.filterKeys { id -> tasks.any { it.id == id } }.map { (id, at) -> Alarm(at, Alarm.Kind.TASK, id) }
        val digests = (-1L..1L).flatMap { shift ->
            val day = today.plusDays(shift)
            listOfNotNull(s.morning?.let { Alarm(day.atTime(it), Alarm.Kind.MORNING) }, s.evening?.let { Alarm(day.atTime(it), Alarm.Kind.EVENING) })
        }
        return (own + later + digests).sortedBy { it.at }
    }

    /** Что показать сейчас: всё после прошлого срабатывания, но не слишком старое. */
    fun due(alarms: List<Alarm>, last: LocalDateTime, now: LocalDateTime): List<Alarm> =
        alarms.filter { it.at > last && it.at <= now && it.at >= now.minus(LATE) }.distinctBy { it.kind to it.taskId }

    fun next(alarms: List<Alarm>, now: LocalDateTime): LocalDateTime? = alarms.firstOrNull { it.at > now }?.at

    /** Задачи дня в порядке показа: сначала со временем, потом важные. */
    fun ofDay(snap: Snapshot, day: LocalDate): List<Task> =
        snap.tasks.filter { it.horizon == Horizon.DAY && it.date == day }
            .sortedWith(compareBy({ it.startTime == null }, { it.startTime }, { it.importance }, { it.sort }, { it.createdAt }))

    fun overdue(snap: Snapshot, today: LocalDate): List<Task> =
        snap.tasks.filter { it.isOpen && it.horizon == Horizon.DAY && it.date?.isBefore(today) == true }.sortedBy { it.date }
}
