package kz.lifeplan.wear

import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale
import kz.lifeplan.shared.watch.WatchTask
import kz.lifeplan.shared.watch.localDate

private val RU = Locale.forLanguageTag("ru")
private val DAY = DateTimeFormatter.ofPattern("EE, d MMM", RU)

/** 75 → «1:15», 3675 → «1:01:15». */
fun formatClock(totalSec: Int): String {
    val h = totalSec / 3600
    val m = totalSec % 3600 / 60
    val s = totalSec % 60
    return if (h > 0) "%d:%02d:%02d".format(Locale.ROOT, h, m, s) else "%d:%02d".format(Locale.ROOT, m, s)
}

/** 90 → «1 ч 30 мин». */
fun formatMinutes(min: Int): String = when {
    min < 60 -> "$min мин"
    min % 60 == 0 -> "${min / 60} ч"
    else -> "${min / 60} ч ${min % 60} мин"
}

fun formatDay(date: LocalDate, today: LocalDate): String = when (date) {
    today -> "сегодня"
    today.plusDays(1) -> "завтра"
    today.minusDays(1) -> "вчера"
    else -> DAY.format(date)
}

/** «сегодня, 18:00», «вчера», «18:00 · 1 ч». Дату сегодняшних дел не повторяем. */
fun WatchTask.whenText(today: LocalDate, always: Boolean = false): String {
    val day = localDate()?.takeIf { always || it != today }?.let { formatDay(it, today) }
    val time = listOfNotNull(day, startTime).joinToString(", ")
    return listOfNotNull(
        time.takeIf { it.isNotEmpty() },
        durationMin?.takeIf { it > 0 }?.let(::formatMinutes),
        "тест".takeIf { isTest },
    ).joinToString(" · ")
}
