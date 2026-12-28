package kz.lifeplan.shared.watch

import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId

/** Список на сегодня, уже разложенный по порядку показа. */
data class WatchDay(
    /** Открытые на сегодня: сначала по времени, затем без времени по важности. */
    val open: List<WatchTask>,
    /** Открытые с прошлых дней, свежие сверху. */
    val overdue: List<WatchTask>,
    /** Сделанные сегодня, последние сверху. */
    val done: List<WatchTask>,
) {
    val doneCount: Int get() = done.size
    val total: Int get() = open.size + done.size

    /**
     * Что делать сейчас: ближайшее дело со временем, которое ещё впереди (или началось не больше
     * часа назад), иначе самое важное без времени, иначе любое открытое.
     */
    fun next(now: LocalTime): WatchTask? {
        val nowMin = now.toSecondOfDay() / 60
        return open.firstOrNull { t -> t.minuteOfDay()?.let { it >= nowMin - GRACE_MIN } == true }
            ?: open.firstOrNull { it.startTime == null }
            ?: open.firstOrNull()
            ?: overdue.firstOrNull()
    }

    companion object {
        private const val GRACE_MIN = 60

        fun of(tasks: List<WatchTask>, today: LocalDate, zone: ZoneId): WatchDay {
            val iso = today.toString()
            val open = tasks.filter { it.status == WatchStatus.OPEN }
            return WatchDay(
                open = open.filter { it.date == iso }.sortedWith(
                    compareBy<WatchTask> { it.minuteOfDay() ?: Int.MAX_VALUE }
                        .thenBy { it.importance }
                        .thenBy { it.sort }
                        .thenBy { it.title },
                ),
                overdue = open.filter { t -> t.date?.let { it < iso } == true }.sortedWith(
                    compareByDescending<WatchTask> { it.date }.thenBy { it.importance }.thenBy { it.sort },
                ),
                done = tasks.filter { it.status == WatchStatus.DONE && it.doneOn(zone) == today }
                    .sortedByDescending { it.doneAt ?: 0L },
            )
        }
    }
}

fun WatchTask.localTime(): LocalTime? = startTime?.let { runCatching { LocalTime.parse(it) }.getOrNull() }

fun WatchTask.localDate(): LocalDate? = date?.let { runCatching { LocalDate.parse(it) }.getOrNull() }

/** Местный день выполнения считаем из done_at: просроченное, сделанное сегодня, — это сегодняшняя победа. */
private fun WatchTask.doneOn(zone: ZoneId): LocalDate? =
    doneAt?.let { Instant.ofEpochMilli(it).atZone(zone).toLocalDate() } ?: localDate()

private fun WatchTask.minuteOfDay(): Int? = localTime()?.let { it.toSecondOfDay() / 60 }
