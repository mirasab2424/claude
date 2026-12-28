package kz.lifeplan.shared

import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import java.time.temporal.TemporalAdjusters
import java.util.Locale

/** Даты контракта: местный день, местное ЧЧ:ММ и отметки времени в UTC с миллисекундами. */
object Dates {
    private val STAMP = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.ROOT).withZone(ZoneOffset.UTC)
    private val TIME = DateTimeFormatter.ofPattern("HH:mm", Locale.ROOT)
    private val RU = Locale.forLanguageTag("ru")
    private val WEEKDAY = DateTimeFormatter.ofPattern("EEEE", RU)

    val MONTHS_OF = listOf(
        "января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря",
    )

    fun stamp(at: Instant): String = STAMP.format(at)
    fun time(t: LocalTime): String = TIME.format(t)
    fun parseDay(s: String?): LocalDate? = s?.let { runCatching { LocalDate.parse(it.take(10)) }.getOrNull() }
    fun parseTime(s: String?): LocalTime? = s?.let { runCatching { LocalTime.parse(it.take(5)) }.getOrNull() }
    fun parseStamp(s: String?): Instant? = s?.let { runCatching { Instant.parse(it) }.getOrNull() }
    fun localDay(stamp: String?, zone: ZoneId): LocalDate? = parseStamp(stamp)?.atZone(zone)?.toLocalDate()

    fun periodStart(h: Horizon, d: LocalDate): LocalDate = when (h) {
        Horizon.DAY -> d
        Horizon.WEEK -> d.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
        Horizon.MONTH -> d.withDayOfMonth(1)
        Horizon.YEAR -> d.withDayOfYear(1)
    }

    /** «сегодня», «завтра», «вчера», «в пятницу» рядом с today, иначе «5 января». */
    fun relative(d: LocalDate, today: LocalDate): String = when (ChronoUnit.DAYS.between(today, d).toInt()) {
        0 -> "сегодня"
        1 -> "завтра"
        2 -> "послезавтра"
        -1 -> "вчера"
        in 3..6 -> weekday(d)
        else -> dayMonth(d) + if (d.year != today.year) " ${d.year}" else ""
    }

    fun dayMonth(d: LocalDate): String = "${d.dayOfMonth} ${MONTHS_OF[d.monthValue - 1]}"
    fun weekday(d: LocalDate): String = WEEKDAY.format(d)

    fun duration(min: Int): String {
        val h = min / 60
        val m = min % 60
        return listOfNotNull(if (h > 0) "$h ч" else null, if (m > 0 || h == 0) "$m мин" else null).joinToString(" ")
    }
}
