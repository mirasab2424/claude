package kz.lifeplan.shared

import java.time.DateTimeException
import java.time.LocalDate
import java.time.temporal.ChronoUnit

/**
 * Повторы: подмножество RFC 5545 из CONTRACT.md §4. Зеркало `web/src/features/capture/repeat.ts`,
 * обе версии проверяются на `contract/repeat-cases.json`.
 */
data class Repeat(
    val freq: Freq,
    val interval: Int = 1,
    /** Дни недели, понедельник = 0. Только для WEEKLY. */
    val byDay: List<Int>? = null,
    val byMonthDay: Int? = null,
    val byMonth: Int? = null,
    val until: LocalDate? = null,
) {
    enum class Freq { DAILY, WEEKLY, MONTHLY, YEARLY }

    /** Первый день по правилу строго после [after]; [date] — день самой задачи. */
    fun next(date: LocalDate, after: LocalDate): LocalDate? = first(date, after.plusDays(1))

    /** Первый день не раньше [from] или null, если повторы закончились. */
    fun first(start: LocalDate, from: LocalDate): LocalDate? = walk(start, from).firstOrNull()?.takeIf { until == null || it <= until }

    /** Дни в промежутке, обе границы включены. */
    fun between(start: LocalDate, from: LocalDate, to: LocalDate): List<LocalDate> =
        walk(start, from).takeWhile { it <= to && (until == null || it <= until) }.toList()

    private fun walk(start: LocalDate, from: LocalDate): Sequence<LocalDate> {
        val first = maxOf(from, start)
        return when (freq) {
            Freq.DAILY -> {
                val n = ChronoUnit.DAYS.between(start, first)
                generateSequence(start.plusDays((n + interval - 1) / interval * interval)) { it.plusDays(interval.toLong()) }
            }
            Freq.WEEKLY -> {
                val days = (byDay?.ifEmpty { null } ?: listOf(start.dayOfWeek.value - 1)).sorted()
                val base = Dates.periodStart(Horizon.WEEK, start)
                val skipped = ChronoUnit.WEEKS.between(base, first) / interval * interval
                generateSequence(base.plusWeeks(skipped)) { it.plusWeeks(interval.toLong()) }
                    .flatMap { week -> days.asSequence().map { week.plusDays(it.toLong()) } }
                    .filter { it >= first }
            }
            Freq.MONTHLY, Freq.YEARLY -> {
                val step = if (freq == Freq.MONTHLY) interval.toLong() else interval * 12L
                val dom = byMonthDay ?: start.dayOfMonth
                val base = start.withDayOfMonth(1).let { if (freq == Freq.YEARLY && byMonth != null) it.withMonth(byMonth) else it }
                val skipped = (ChronoUnit.MONTHS.between(base, first.withDayOfMonth(1)) / step).coerceAtLeast(0)
                generateSequence(base.plusMonths(skipped * step)) { it.plusMonths(step) }
                    .map { it.withDayOfMonth(minOf(dom, it.lengthOfMonth())) }
                    .filter { it >= first }
            }
        }
    }

    fun format(): String = listOfNotNull(
        "FREQ=$freq",
        interval.takeIf { it > 1 }?.let { "INTERVAL=$it" },
        byDay?.ifEmpty { null }?.let { d -> "BYDAY=" + d.distinct().sorted().joinToString(",") { CODES[it] } },
        byMonth?.let { "BYMONTH=$it" },
        byMonthDay?.let { "BYMONTHDAY=$it" },
        until?.let { "UNTIL=" + it.toString().replace("-", "") },
    ).joinToString(";")

    /** Правило словами: «каждый вторник», «по вт и чт», «раз в 2 недели». */
    fun describe(): String {
        val days = byDay.orEmpty().sorted()
        val list = days.map { SHORT[it] }.let { d -> if (d.size > 1) d.dropLast(1).joinToString(", ") + " и " + d.last() else d.joinToString() }
        val text = when (freq) {
            Freq.DAILY -> when (interval) {
                1 -> "каждый день"
                2 -> "через день"
                else -> "каждые $interval ${plural(interval, "день", "дня", "дней")}"
            }
            Freq.WEEKLY -> when {
                interval > 1 -> "раз в $interval ${plural(interval, "неделю", "недели", "недель")}" + if (days.isEmpty()) "" else ", $list"
                days.isEmpty() -> "каждую неделю"
                days.size == 7 -> "каждый день"
                days == listOf(0, 1, 2, 3, 4) -> "по будням"
                days == listOf(5, 6) -> "по выходным"
                days.size == 1 -> EVERY[days[0]]
                else -> "по $list"
            }
            Freq.MONTHLY -> (if (interval == 1) "каждый месяц" else "раз в $interval ${plural(interval, "месяц", "месяца", "месяцев")}") +
                (byMonthDay?.let { ", $it-го" } ?: "")
            Freq.YEARLY -> (if (interval == 1) "каждый год" else "раз в $interval ${plural(interval, "год", "года", "лет")}") +
                if (byMonthDay != null && byMonth != null) ", $byMonthDay ${Dates.MONTHS_OF[byMonth - 1]}" else ""
        }
        return text + (until?.let { " до ${it.dayOfMonth} ${Dates.MONTHS_OF[it.monthValue - 1]} ${it.year}" } ?: "")
    }

    companion object {
        private val CODES = listOf("MO", "TU", "WE", "TH", "FR", "SA", "SU")
        private val SHORT = listOf("пн", "вт", "ср", "чт", "пт", "сб", "вс")
        private val EVERY = listOf(
            "каждый понедельник", "каждый вторник", "каждую среду", "каждый четверг", "каждую пятницу", "каждую субботу", "каждое воскресенье",
        )

        /** Непонятное правило даёт null, а не наполовину верный повтор. */
        fun parse(rule: String?): Repeat? {
            if (rule.isNullOrBlank()) return null
            var freq: Freq? = null
            var r = Repeat(Freq.DAILY)
            fun int(v: String, range: IntRange) = v.toIntOrNull()?.takeIf { it in range }
            for (part in rule.trim().uppercase().removePrefix("RRULE:").split(';')) {
                val value = part.substringAfter('=', "")
                when (part.substringBefore('=')) {
                    "FREQ" -> freq = Freq.entries.find { it.name == value } ?: return null
                    "INTERVAL" -> r = r.copy(interval = int(value, 1..999) ?: return null)
                    "BYDAY" -> {
                        val days = value.split(',').map { CODES.indexOf(it) }
                        if (-1 in days) return null
                        r = r.copy(byDay = days.distinct().sorted())
                    }
                    "BYMONTHDAY" -> r = r.copy(byMonthDay = int(value, 1..31) ?: return null)
                    "BYMONTH" -> r = r.copy(byMonth = int(value, 1..12) ?: return null)
                    "UNTIL" -> {
                        val d = value.take(8).takeIf { it.length == 8 }?.toIntOrNull() ?: return null
                        r = r.copy(until = try { LocalDate.of(d / 10000, d / 100 % 100, d % 100) } catch (_: DateTimeException) { return null })
                    }
                    else -> return null
                }
            }
            return freq?.let { r.copy(freq = it) }
        }

        fun plural(n: Int, one: String, few: String, many: String): String = when {
            n % 10 == 1 && n % 100 != 11 -> one
            n % 10 in 2..4 && n % 100 !in 12..14 -> few
            else -> many
        }
    }
}
