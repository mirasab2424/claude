package kz.lifeplan.shared

import java.time.DateTimeException
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.YearMonth

/** Что распознано в фразе. Экран показывает это подсказками; снятая подсказка возвращается в название через ignore. */
data class QuickToken(val kind: Kind, val start: Int, val end: Int, val text: String) {
    enum class Kind { DATE, TIME, DURATION, REPEAT, IMPORTANCE, AREA, HORIZON, PLACE, COMMAND, NOTES }
}

data class QuickTask(
    val title: String,
    /** null — дня во фразе не было, его выбирает экран. Для недели, месяца и года — первый день периода. */
    val date: LocalDate? = null,
    val startTime: LocalTime? = null,
    val durationMin: Int? = null,
    val importance: Importance = Importance.NEED,
    val horizon: Horizon = Horizon.DAY,
    val repeatRule: String? = null,
    val areaId: String? = null,
    /** Тип из текста, которого ещё нет в списке. */
    val newArea: String? = null,
    val areaGuessed: Boolean = false,
    val notes: String = "",
    val place: String? = null,
    /** «до пятницы»: дата — это срок. */
    val deadline: Boolean = false,
    val tokens: List<QuickToken> = emptyList(),
)

/**
 * Разбор строки на русском: «завтра в 18:30 зал на час !! #спорт».
 * Зеркало `web/src/features/capture/parse.ts`; правила и их порядок держим одинаковыми,
 * обе версии проверяются на `contract/quick-entry.json`.
 */
object QuickParser {
    /** [day] — день, открытый на экране: подставляется, если во фразе дня нет. */
    fun parse(
        text: String, now: LocalDateTime, areas: List<AreaRef> = emptyList(), ignore: Collection<String> = emptyList(), day: LocalDate? = null,
    ): QuickTask = Parsing(text, now, areas, ignore, day).run()

    // ---------- словари ----------

    private const val A = """(?<![\p{L}\p{N}])"""
    private const val Z = """(?![\p{L}\p{N}])"""
    private val cache = java.util.concurrent.ConcurrentHashMap<String, Regex>()
    private fun rx(body: String) = cache.getOrPut(body) { Regex("$A(?:$body)$Z") }

    private val NUMBERS = mapOf(
        "один" to 1, "одну" to 1, "одного" to 1, "два" to 2, "две" to 2, "двух" to 2, "пару" to 2, "три" to 3, "трех" to 3,
        "четыре" to 4, "четырех" to 4, "пять" to 5, "пяти" to 5, "шесть" to 6, "шести" to 6, "семь" to 7, "семи" to 7,
        "восемь" to 8, "восьми" to 8, "девять" to 9, "девяти" to 9, "десять" to 10, "десяти" to 10, "одиннадцать" to 11,
        "одиннадцати" to 11, "двенадцать" to 12, "двенадцати" to 12, "пятнадцать" to 15, "пятнадцати" to 15, "двадцать" to 20,
        "двадцати" to 20, "тридцать" to 30, "сорок" to 40, "сорок пять" to 45, "пятьдесят" to 50,
    )
    private fun words(keys: Collection<String>) = keys.sortedByDescending { it.length }.joinToString("|")
    private val NUM = """\d{1,3}|${words(NUMBERS.keys)}"""
    private val HOUR = """\d{1,2}|${words(NUMBERS.filter { it.value in 2..12 && it.key != "пару" }.keys)}"""
    private fun num(s: String): Double = NUMBERS[s]?.toDouble() ?: s.replace(',', '.').toDouble()
    private fun int(s: String): Int = num(s).toInt()

    private val ORDINALS = listOf(
        "первого", "второго", "третьего", "четвертого", "пятого", "шестого", "седьмого", "восьмого", "девятого", "десятого",
        "одиннадцатого", "двенадцатого",
    )

    private const val WD_FULL = "понедельник(?:а|у|и|ам)?|вторник(?:а|у|и|ам)?|сред(?:а|у|ы|е|ам)|четверг(?:а|у|и|ам)?|пятниц(?:а|у|ы|е|ам)" +
        "|суббот(?:а|у|ы|е|ам)|воскресень(?:е|я|ю|ям)"
    private const val WD_SHORT = "(?:пн|вт|ср|чт|пт|сб|вс)"
    private const val WD = "(?:$WD_FULL|пн|вт|ср|чт|пт|сб|вс)"
    private const val WD_MANY = "(?:понедельникам|вторникам|средам|четвергам|пятницам|субботам|воскресеньям|пн|вт|ср|чт|пт|сб|вс)"
    private fun list(d: String) = """$d(?:(?:\s*,\s*(?:и\s+)?|\s+и\s+|\s+)$d)*"""
    private val WD_PREFIX = listOf("пн по", "вт вт", "ср ср", "чт че", "пт пя", "сб су", "вс во").map { it.split(' ') }
    private fun wd(s: String) = WD_PREFIX.indexOfFirst { s.take(2) in it }
    private fun wds(s: String) = rx(WD).findAll(s).map { wd(it.value) }.toList()

    private const val MONTH = "(?:январ[яь]|янв|феврал[яь]|фев|марта|март|мар|апрел[яь]|апр|мая|май|июн[яь]|июл[яь]|августа?|авг|сентябр[яь]|сент?" +
        "|октябр[яь]|окт|ноябр[яь]|ноя|декабр[яь]|дек)"
    private const val MONTH_IN = "(?:январе|феврале|марте|апреле|мае|июне|июле|августе|сентябре|октябре|ноябре|декабре)"
    private const val MONTH_NAME = "(?:январь|февраль|март|апрель|май|июнь|июль|август|сентябрь|октябрь|ноябрь|декабрь)"
    private val MONTH_PREFIX = listOf("янв", "фев", "мар", "апр", "ма", "июн", "июл", "авг", "сен", "окт", "ноя", "дек")
    private fun month(s: String) = MONTH_PREFIX.indexOfFirst { s.startsWith(it) } + 1

    /** После «в 5 …» это не время: «в 5 раз», «в 3 магазина», «к 5 января». */
    private const val NOT_HOUR = """(?!\s*(?:%|-?(?:й|я|е|го|м|му|ю)$Z|$MONTH$Z|раза?$Z|км$Z|м$Z|кг$Z|тг$Z|шт|руб|тенге|тыс|класс|школ|магазин""" +
        """|километр|метр|комнат|квартир|дом[аеу]?(?!\p{L})|кабинет|офис|этаж|этап|подход|человек|людей|лет(?!\p{L})|год|недел|месяц""" +
        """|дн(?:я|ей)(?!\p{L})|мест|част|минут|процент|страниц|палат|больниц|гимнази|город|стран|групп|\p{L}{2,}ам(?!\p{L})))"""

    /** Часть дня: обычное начало и конец в минутах. */
    private val PARTS = mapOf("утр" to (540 to 720), "ден" to (840 to 1080), "веч" to (1140 to 1380), "ноч" to (1380 to 1440))
    private const val PART_OF = "(утра|дня|вечера|ночи)"
    private const val EACH = "кажд(?:ый|ая|ое|ую|ые|ого)"
    private const val DEADLINE = """до|к|ко|не\s+позднее"""
    private val SPREAD = mapOf(2 to listOf(1, 3), 3 to listOf(0, 2, 4), 4 to listOf(0, 1, 3, 4), 5 to listOf(0, 1, 2, 3, 4), 6 to listOf(0, 1, 2, 3, 4, 5))

    private const val MASK = '\u0001'
    private val SPACES = Regex("\\s+")
    private val EDGE = Regex("^[\\s\\u0001.,;:!?()–—-]*$")
    private val SLASHES = Regex("(?:^|\\s)//(?:\\s|$)")
    private val PIPE = Regex(" \\|(?: |$)")
    private val PLACE = Regex("(?<=^|\\s)@(?:«([^»]+)»|\"([^\"]+)\"|([\\p{L}\\p{N}_-]+))")
    private val HASH = Regex("(?<=^|\\s)#([\\p{L}][\\p{L}\\p{N}_-]*)")
    private val PREFIX = Regex("^[^:\\u0001]{2,30}:(?=\\s)")
    private val LITERAL = Regex("«[^»]*»|\"[^\"]*\"|“[^”]*”|(?:https?://|www\\.)\\S+")
    private val COMMAND = Regex(
        "^\\s*(?:пожалуйста,?\\s+)?(?:напомни(?:\\s+мне)?|(?:добавь|создай|поставь|запиши|новая)\\s+задач[уа]|запланируй)(?=[\\s:,])[:,]?",
    )
    private val BANG = Regex("(?<=^|\\s|\\u0001)!{1,3}(?=$|\\s|\\u0001)|!{2,3}")
    private val ASKED = Regex("(?:что|чего|сколько|как|какие|какой|кому|куда|где|когда|зачем|кто)\\s*$")

    /** Нижний регистр и «е» вместо «ё» без изменения длины, чтобы позиции совпадали с исходной строкой. */
    private fun normalize(s: String) = String(CharArray(s.length) { i ->
        val c = s[i].lowercaseChar()
        if (c == 'ё') 'е' else if (c.isWhitespace()) ' ' else c
    })

    private class Found<T>(val start: Int, val end: Int, val value: T)
    private data class TimeValue(val min: Int, val loose: Boolean, val duration: Int? = null, val deadline: Boolean = false, val day: LocalDate? = null)
    private class RepeatValue(val rule: Repeat, val part: String? = null, val keep: Boolean = false)
    private class DateValue(
        val day: LocalDate, val horizon: Horizon = Horizon.DAY, val deadline: Boolean = false,
        val weak: Boolean = false, val keep: Boolean = false, val weekday: Boolean = false,
    )

    private fun MatchResult.g(i: Int): String? = groups[i]?.value

    private fun applyPart(h: Int, part: String?): Int = when {
        part == null -> h
        part.startsWith("веч") -> if (h < 12) h + 12 else h
        part.startsWith("ноч") -> if (h == 12) 0 else if (h in 9..11) h + 12 else h
        part.startsWith("дн") || part.startsWith("ден") -> if (h <= 6) h + 12 else h
        else -> if (h == 12) 0 else h
    }

    /** «в 3» — это почти всегда 15:00, а «в 7» — утро. */
    private fun usualHour(h: Int) = if (h in 1..6) h + 12 else h

    private fun readClock(h: Int, m: Int, part: String?, exact: Boolean): TimeValue? = when {
        h > 23 || m > 59 -> null
        part != null -> TimeValue(applyPart(h, part) * 60 + m, false)
        exact -> TimeValue(h * 60 + m, false)
        else -> TimeValue(usualHour(h) * 60 + m, h in 1..11)
    }

    private fun readRange(m: MatchResult): TimeValue? {
        val a = int(m.g(1)!!)
        val b = int(m.g(4)!!)
        val m1 = m.g(2)?.toInt() ?: 0
        val m2 = m.g(5)?.toInt() ?: 0
        val p1 = m.g(3)
        val p2 = m.g(6)
        if (a > 23 || b > 24 || m1 > 59 || m2 > 59) return null
        val exact = m.g(2) != null
        var end = applyPart(b, p2) * 60 + m2
        var start = applyPart(a, p1) * 60 + m1
        if (p1 == null) {
            // «с 7 до 9 вечера»: начало берём ближайшее к концу, «с 10 до 2 дня» остаётся с утра.
            if (p2 != null) { if (a <= 11 && start + 720 < end) start += 720 } else if (!exact) start = usualHour(a) * 60
        }
        if (p2 == null && end <= start && b <= 12 && end + 720 > start) end += 720
        if (end <= start) end += 1440
        return TimeValue(start, !exact && p1 == null && p2 == null && a in 7..11 && b <= 12, end - start)
    }

    private fun day(y: Int, m: Int, d: Int): LocalDate? =
        try { LocalDate.of(y, m, d).takeIf { y in 1900..2200 } } catch (_: DateTimeException) { null }

    private class Parsing(input: String, now: LocalDateTime, val areas: List<AreaRef>, ignore: Collection<String>, val openDay: LocalDate?) {
        val today: LocalDate = now.toLocalDate()
        val nowMin = now.hour * 60 + now.minute
        val ignored = ignore.map { normalize(it) }.toSet()
        var notes = ""
        val src: String
        var line: String
        val used = mutableListOf<QuickToken>()

        init {
            val s = input.trim()
            val slash = SLASHES.find(s)
            if (slash != null) notes = s.substring(slash.range.last + 1).trim()
            src = if (slash != null) s.substring(0, slash.range.first) else s
            line = normalize(src)
        }

        fun hide(start: Int, end: Int) {
            line = line.substring(0, start) + MASK.toString().repeat(end - start) + line.substring(end)
        }

        /** Находит все совпадения и закрывает их от следующих правил. `null` — не подошло. */
        inline fun <T : Any> find(re: Regex, read: (MatchResult) -> T?): List<Found<T>> {
            val out = mutableListOf<Found<T>>()
            for (m in re.findAll(line).toList()) {
                val value = read(m) ?: continue
                val start = m.range.first + (m.value.length - m.value.trimStart().length)
                val end = m.range.first + m.value.trimEnd().length
                hide(start, end)
                if (normalize(src.substring(start, end)) !in ignored) out += Found(start, end, value)
            }
            return out
        }

        fun use(kind: QuickToken.Kind, f: Found<*>) {
            used += QuickToken(kind, f.start, f.end, src.substring(f.start, f.end))
        }

        fun isFirst(start: Int) = EDGE.matches(line.substring(0, start).substringAfterLast('|'))
        fun isLast(end: Int) = EDGE.matches(line.substring(end).substringBefore('|'))

        // ---------- время ----------

        fun findTimes(): List<Found<TimeValue>> {
            val out = mutableListOf<Found<TimeValue>>()
            fun add(body: String, read: (MatchResult) -> TimeValue?) { out += find(rx(body), read) }

            add("""через\s+(?:($NUM|\d+[.,]\d+)\s+)?(полчаса|полтора\s+часа|минут[уы]?|мин|час(?:а|ов)?)""") { m ->
                val unit = m.g(2)!!
                val n = m.g(1)?.let { num(it) } ?: 1.0
                val delta = if (unit == "полчаса") 30.0 else if (unit.startsWith("полтора")) 90.0 else if (unit.startsWith("мин")) n else n * 60
                val at = nowMin + Math.round(delta).toInt()
                TimeValue(at % 1440, false, day = today.plusDays(at / 1440L))
            }
            val t = """($HOUR)(?::(\d{2}))?(?:\s*(?:ч|час(?:а|ов)?)$Z)?(?:\s+$PART_OF)?"""
            add("""(?:с|от)\s+$t\s*(?:до|по|-|–|—)\s*$t$NOT_HOUR""", ::readRange)
            add("""(?:в\s+)?$t\s*(?:-|–|—|до)\s*$t$NOT_HOUR""") { m -> if (m.g(2) != null || m.g(5) != null || m.g(6) != null) readRange(m) else null }

            val ordinals = ORDINALS.joinToString("|")
            fun before(name: String) = ORDINALS.indexOf(name).let { if (it == 0) 12 else it }
            add("""(?:(?:в|на|к|около)\s+)?пол(?:овин[ае]\s+|\s*)($ordinals)(?:\s+$PART_OF)?""") { m -> readClock(before(m.g(1)!!), 30, m.g(2), false) }
            add("""(?:в\s+)?четверть\s+($ordinals)(?:\s+$PART_OF)?""") { m -> readClock(before(m.g(1)!!), 15, m.g(2), false) }
            add("""(?:в\s+)?без\s+(четверти|двадцати\s+пяти|пяти|десяти|двадцати|\d{1,2})(?:\s+минут)?\s+($HOUR|час)(?:\s+$PART_OF)?""") { m ->
                val w = m.g(1)!!
                val less = if (w == "четверти") 15 else if (' ' in w) 25 else int(w)
                val h = if (m.g(2) == "час") 1 else int(m.g(2)!!)
                if (h !in 1..12 || less > 59) null
                else readClock(h, 0, m.g(3), false)?.let { it.copy(min = (it.min - less + 1440) % 1440) }
            }
            add("""(?:в|к)\s+(?:полдень|полудню)""") { TimeValue(720, false) }
            add("""(?:в|к)\s+(?:полночь|полуночи)""") { TimeValue(0, false) }
            add("""(?:в\s+обед|после\s+обеда)""") { m -> TimeValue(if (m.value.startsWith("в")) 780 else 840, false) }

            add("""(?:(ровно\s+в|в|во|к|ко|на|с|до|около|после|не\s+позднее)\s+)?(?<![:.])(\d{1,2})([:.])(\d{2})(?![:.]\d)(?:\s+$PART_OF)?""") { m ->
                val prep = m.g(1)
                val h = m.g(2)!!.toInt()
                val min = m.g(4)!!.toInt()
                val certain = prep == "в" || prep == "около" || prep?.startsWith("ровно") == true
                if (m.g(3) == "." && (prep == null || (!certain && day(2024, min, h) != null))) null
                else readClock(h, min, m.g(5), true)?.copy(deadline = prep == "до" || prep?.startsWith("не") == true)
            }
            add("""(ровно\s+в|в|во|к|ко|на|с|до|около|после)\s+(?:($HOUR)(\s*(?:ч|час(?:а|ов|ам)?)$Z)?(?:\s+(\d{1,2})\s*мин(?:ут[аы]?)?)?|(час))(?:\s+$PART_OF)?$NOT_HOUR(?!\s*пик)""") { m ->
                val prep = m.g(1)!!
                val part = m.g(6)
                val one = m.g(5) != null
                val at = prep in setOf("в", "во", "к", "ко", "около") || prep.startsWith("ровно")
                // «на 2 часа» и «на 3 дня» — длительность, а «на 7 вечера» и «до 7 утра» — время.
                if (!at && (part == null || (prep == "на" && part == "дня"))) null
                else if (one && part == null && prep != "в") null
                else if (m.g(4) != null && m.g(3) == null) null
                else readClock(if (one) 1 else int(m.g(2)!!), m.g(4)?.toInt() ?: 0, part, false)?.copy(deadline = prep == "до")
            }
            return out
        }

        fun findParts(): List<Found<String>> =
            find(rx("""утром|днем|вечером|ночью|на\s+(?:утро|вечер|ночь)|(?:по|под)\s+(?:утрам|вечерам|вечер|утро)""")) { m ->
                val w = m.value.substringAfterLast(' ')
                if (w.startsWith("утр")) "утр" else if (w.startsWith("дн")) "ден" else if (w.startsWith("веч")) "веч" else "ноч"
            }

        // ---------- повторы ----------

        fun findRepeats(): List<Found<RepeatValue>> {
            val out = mutableListOf<Found<RepeatValue>>()
            fun add(body: String, read: (MatchResult) -> RepeatValue?) { out += find(rx(body), read) }
            fun rule(f: Repeat.Freq, n: Int = 1, part: String? = null, keep: Boolean = false) = RepeatValue(Repeat(f, n), part, keep)
            fun weekly(days: List<Int>, n: Int = 1) = RepeatValue(Repeat(Repeat.Freq.WEEKLY, n, days))

            add("""(\d{1,2})(?:-?го)?\s+числа\s+каждого\s+месяца|$EACH\s+(\d{1,2})(?:-?[ое]?е)?\s+число(?:\s+месяца)?""") { m ->
                val d = (m.g(1) ?: m.g(2)!!).toInt()
                if (d in 1..31) RepeatValue(Repeat(Repeat.Freq.MONTHLY, byMonthDay = d)) else null
            }
            add("""$EACH\s+(\d{1,2})(?:-?[ое]?е)?\s+($MONTH)""") { m ->
                val d = m.g(1)!!.toInt()
                val mm = month(m.g(2)!!)
                if (day(2024, mm, d) != null) RepeatValue(Repeat(Repeat.Freq.YEARLY, byMonth = mm, byMonthDay = d)) else null
            }
            add("""$EACH\s+втор(?:ой|ую|ое)\s+($WD)""") { m -> weekly(listOf(wd(m.g(1)!!)), 2) }
            add("""(?:по\s+кажд(?:ый|ая|ое|ую|ые|ого|ым)\s+|$EACH\s+)(${list(WD)})""") { m -> weekly(wds(m.g(1)!!)) }
            add("""(?:по\s+(?:будням|будним\s+дням|рабочим\s+дням)|в\s+будни|$EACH\s+будний\s+день|пн\s*[-–—]\s*пт|с\s+понедельника\s+по\s+пятницу)""") {
                weekly(listOf(0, 1, 2, 3, 4))
            }
            add("""(?:по\s+выходным|$EACH\s+выходны[ехй])""") { weekly(listOf(5, 6)) }
            add("""($WD_SHORT)\s*[-–—]\s*($WD_SHORT)""") { m ->
                val a = wd(m.g(1)!!)
                val b = wd(m.g(2)!!)
                if (b > a) weekly((a..b).toList()) else null
            }
            add("""по\s+(${list(WD_MANY)})""") { m -> weekly(wds(m.g(1)!!)) }
            add("""(?:(?:в|во)\s+)?$WD(?:(?:\s*,\s*(?:и\s+)?|\s+и\s+(?:в\s+)?|\s+)$WD)+""") { m ->
                val days = wds(m.value)
                // «пятница субботы» словами — не список; короткие «пн ср пт» или перечисление через «и» — список.
                if (days.toSet().size > 1 && (Regex(""",|\sи\s""").containsMatchIn(m.value) || !Regex(WD_FULL).containsMatchIn(m.value))) weekly(days) else null
            }
            add("""$EACH\s+(утро|вечер)""") { m -> rule(Repeat.Freq.DAILY, part = m.g(1)!!.take(3)) }
            add("""по\s+(утрам|вечерам)""") { m -> rule(Repeat.Freq.DAILY, part = m.g(1)!!.take(3)) }
            add("""ежедневно|еженедельно|ежемесячно|ежегодно|через\s+день""") { m ->
                if (m.value.startsWith("через")) rule(Repeat.Freq.DAILY, 2) else rule(freqOf(m.value[3]))
            }
            val unit = "(день|дня|дней|недел[юиь]|месяц(?:а|ев)?|года?|лет)"
            add("""$EACH\s+(?:($NUM)\s+)?$unit""") { m ->
                val n = m.g(1)?.let { int(it) } ?: 1
                if (n >= 1) rule(freqOf(m.g(2)!![0]), n) else null
            }
            add("""(?:($NUM)\s+)?раза?\s+в\s+(?:($NUM)\s+)?$unit""") { m ->
                val times = m.g(1)?.let { int(it) } ?: 1
                val n = m.g(2)?.let { int(it) } ?: 1
                val freq = freqOf(m.g(3)!![0])
                when {
                    n < 1 || times < 1 -> null
                    times == 1 -> rule(freq, n)
                    // Несколько раз в день в правило не помещается: повтор ежедневный, слова остаются в названии.
                    freq == Repeat.Freq.DAILY && n == 1 -> rule(freq, keep = true)
                    freq != Repeat.Freq.WEEKLY || n > 1 -> null
                    times >= 7 -> rule(Repeat.Freq.DAILY)
                    else -> weekly(SPREAD.getValue(times))
                }
            }
            return out.sortedBy { it.start }
        }

        fun freqOf(c: Char) = when (c) { 'д' -> Repeat.Freq.DAILY; 'н' -> Repeat.Freq.WEEKLY; 'м' -> Repeat.Freq.MONTHLY; else -> Repeat.Freq.YEARLY }

        // ---------- даты и периоды ----------

        fun findDates(): List<Found<DateValue>> {
            val out = mutableListOf<Found<DateValue>>()
            fun add(body: String, read: (MatchResult) -> DateValue?) { out += find(rx(body), read) }
            val prep = """(?:($DEADLINE|на|с|со|от)\s+)?"""
            fun exact(d: LocalDate, p: String? = null, keep: Boolean = false, weekday: Boolean = false) = DateValue(
                d, deadline = p == "до" || p == "к" || p == "ко" || p?.startsWith("не") == true, weak = p == "на", keep = keep, weekday = weekday,
            )
            /** Без года — ближайшая такая дата впереди. */
            fun upcoming(d: Int, m: Int, y: String? = null): LocalDate? =
                if (y != null) day(if (y.length == 2) 2000 + y.toInt() else y.toInt(), m, d)
                else (today.year..today.year + 8).firstNotNullOfOrNull { year -> day(year, m, d)?.takeIf { it >= today } }
            val monday = Dates.periodStart(Horizon.WEEK, today)

            add("""$prep(\d{4})-(\d{2})-(\d{2})""") { m -> day(m.g(2)!!.toInt(), m.g(3)!!.toInt(), m.g(4)!!.toInt())?.let { exact(it, m.g(1)) } }
            add("""с\s+(\d{1,2})\s+по\s+\d{1,2}\s+($MONTH)""") { m -> upcoming(m.g(1)!!.toInt(), month(m.g(2)!!))?.let { exact(it, keep = true) } }
            add("""$prep(?<![.:/])(\d{1,2})([./])(\d{2})(?:\3(\d{4}|\d{2}))?(?![.:/]\d)""") { m ->
                val a = m.g(2)!!.toInt()
                val b = m.g(4)!!.toInt()
                // 12/28/2026 из таблиц с американским видом даты
                val american = m.g(3) == "/" && b > 12
                (if (american) upcoming(b, a, m.g(5)) else upcoming(a, b, m.g(5)))?.let { exact(it, m.g(1)) }
            }
            add("""$prep(\d{1,2})(?:\s*-?\s*(?:го|е|му))?\s+($MONTH)(?:\s+(\d{4})(?:\s*(?:года?|г))?)?""") { m ->
                upcoming(m.g(2)!!.toInt(), month(m.g(3)!!), m.g(4))?.let { exact(it, m.g(1)) }
            }
            add("""$prep(\d{1,2})(?:(?:-?(?:го|му))?\s+числ[аоу]|-?го)""") { m ->
                val d = m.g(2)!!.toInt()
                if (d !in 1..31) null
                else {
                    var month = YearMonth.from(today).plusMonths(if (d < today.dayOfMonth) 1 else 0)
                    while (d > month.lengthOfMonth()) month = month.plusMonths(1)
                    exact(month.atDay(d), m.g(1))
                }
            }

            val near = mapOf("позавчера" to -2L, "вчера" to -1L, "сегодня" to 0L, "завтра" to 1L, "завтрашний" to 1L, "сегодняшний" to 0L, "послезавтра" to 2L)
            add("""$prep(позавчера|вчера|сегодня|послезавтра|завтра|(?:сегодняшний|завтрашний)(?=\s+день))(?:\s+день)?""") { m ->
                exact(today.plusDays(near.getValue(m.g(2)!!)), m.g(1))
            }
            add("""через\s+(?:($NUM)\s+)?(дн(?:я|ей)|недел[юиь]|месяц(?:а|ев)?|полгода|года?|лет)""") { m ->
                val n = m.g(1)?.let { num(it).toLong() } ?: 1L
                val u = m.g(2)!!
                when {
                    u == "полгода" -> exact(today.plusMonths(6))
                    u[0] == 'д' -> if (m.g(1) != null) exact(today.plusDays(n)) else null
                    u[0] == 'н' -> exact(today.plusWeeks(n))
                    else -> exact(today.plusMonths(if (u[0] == 'м') n else 12 * n))
                }
            }

            add("""(?:($DEADLINE|на|с|со|в|во)\s+)?(?:(эт|следующ|ближайш|прошл)\p{L}*\s+)?($WD)(\s+через\s+неделю)?""") { m ->
                val end = m.range.last + 1
                val which = m.g(2)
                // «Среда обитания» — не день недели: полное название без предлога считаем датой только с краю и рядом с другой датой или временем.
                if (m.g(1) == null && which == null && m.g(3)!!.length > 2 && !isLast(end) &&
                    !(isFirst(m.range.first) && Regex("^\\s*[\\u0001,:–—-]").containsMatchIn(line.substring(end)))
                ) null
                else {
                    var d = monday.plusDays(wd(m.g(3)!!).toLong())
                    if (which == "прошл") d = d.minusWeeks(1)
                    else if (which == "следующ") d = d.plusWeeks(1)
                    else if (which != "эт" && d <= today) d = d.plusWeeks(1)
                    if (m.g(4) != null) d = d.plusWeeks(1)
                    exact(d, m.g(1), weekday = true)
                }
            }
            add("""(?:в|на)\s+(?:(эт|следующ|ближайш)\p{L}*\s+)?выходны[ехй]""") { m ->
                val saturday = monday.plusDays(5)
                exact(if (m.g(1) == "следующ") saturday.plusWeeks(1) else maxOf(saturday, today))
            }
            add("""(до|к|в)\s+кон(?:ца|цу|це)\s+(?:эт(?:ого|ой)\s+)?(дня|недели|месяца|года)""") { m ->
                exact(
                    when (m.g(2)!![0]) {
                        'д' -> today
                        'н' -> monday.plusDays(6)
                        'м' -> YearMonth.from(today).atEndOfMonth()
                        else -> LocalDate.of(today.year, 12, 31)
                    },
                    m.g(1),
                )
            }

            fun period(h: Horizon, d: LocalDate) = DateValue(Dates.periodStart(h, d), h)
            add("""(?:на|в|за|в\s+течение)\s+(?:(эт|следующ|текущ)\p{L}*\s+)(недел[юеи]|месяц[еа]?|год[уа]?)""") { m ->
                val n = if (m.g(1) == "следующ") 1L else 0L
                when (m.g(2)!![0]) {
                    'н' -> period(Horizon.WEEK, today.plusWeeks(n))
                    'м' -> period(Horizon.MONTH, today.plusMonths(n))
                    else -> period(Horizon.YEAR, today.plusYears(n))
                }
            }
            add("""(?:в|на)\s+($MONTH_IN|$MONTH_NAME)(?:\s+(\d{4})(?:\s*(?:году|год|года|г))?)?""") { m ->
                val mm = month(m.g(1)!!)
                period(Horizon.MONTH, LocalDate.of(m.g(2)?.toInt() ?: if (mm < today.monthValue) today.year + 1 else today.year, mm, 1))
            }
            add("""(?:в|на)\s+(20\d{2})\s*(?:году|год|г)""") { m -> period(Horizon.YEAR, LocalDate.of(m.g(1)!!.toInt(), 1, 1)) }
            // «на год» 28 декабря — это уже про следующий год: берём период, в котором ещё есть время.
            add("""(?:на|за|в\s+течение)\s+(день|недел[юи]|месяца?|года?)""") { m ->
                when (m.g(1)!![0]) {
                    'д' -> period(Horizon.DAY, today)
                    'н' -> period(Horizon.WEEK, today.plusDays(1))
                    'м' -> period(Horizon.MONTH, today.plusDays(3))
                    else -> period(Horizon.YEAR, today.plusMonths(1))
                }
            }
            return out
        }

        // ---------- длительность и важность ----------

        fun findDurations(): List<Found<Int>> {
            val out = mutableListOf<Found<Int>>()
            val pre = """(?:(?:на|за|по|в\s+течение|примерно|около|минимум)\s+)?"""
            fun ok(n: Double) = if (n in 1.0..1440.0) Math.round(n).toInt() else null
            // Просмотр назад должен быть ограниченной длины: этого требуют и Java, и Android.
            fun add(body: String, read: (MatchResult) -> Int?) { out += find(rx("""(?<!кажд\p{L}{2,3}\s{1,3})$body"""), read) }
            add("""$pre($NUM)\s*(?:часа?|часов|ч)\.?\s*(?:и\s+)?(\d{1,2})\s*(?:мин(?:ут[ауы]?)?|м)?""") { m -> ok(num(m.g(1)!!) * 60 + m.g(2)!!.toInt()) }
            add("""$pre(\d+[.,]\d+|$NUM)\s*(?:часа?|часов|ч)(?:\s+с\s+(половиной))?""") { m -> ok(num(m.g(1)!!) * 60 + if (m.g(2) != null) 30 else 0) }
            add("""$pre($NUM)\s*(?:минут[ауы]?|мин)""") { m -> ok(num(m.g(1)!!)) }
            add("""$pre(?:полчаса|получаса)""") { 30 }
            add("""$pre(?:полтора|полутора)\s+час(?:а|ов)""") { 90 }
            add("""(?:на\s+|за\s+|в\s+течение\s+)?(?:час(?:ик)?|часа)""") { m ->
                if (' ' in m.value || (m.value == "час" && isLast(m.range.last + 1))) 60 else null
            }
            return out.sortedBy { it.start }
        }

        fun findImportance(): Found<Importance>? {
            val out = find(BANG) { m -> if (m.value.length > 1) Importance.MUST else Importance.NEED }.toMutableList()
            fun add(body: String, value: Importance) {
                out += find(rx(body)) { m ->
                    // «Узнать, что нужно» — часть фразы, а не важность.
                    val asked = ASKED.containsMatchIn(line.substring(0, m.range.first))
                    if (isFirst(m.range.first) || (isLast(m.range.last + 1) && !asked)) value else null
                }
            }
            add("""не\s?срочно|не\s?важно|(?:мне\s+)?(?:очень\s+)?(?:хочется|хочу|хотелось\s+бы)|по\s+желанию|когда-нибудь|если\s+успею""", Importance.WANT)
            add("""(?:(?:очень|это|самое)\s+)?(?:необходимо|обязательно|срочно|важно|критично|главное)""", Importance.MUST)
            add("""(?<!не\s)(?:мне\s+)?(?:нужно|надо)""", Importance.NEED)
            return out.minByOrNull { it.start }
        }

        // ---------- сборка ----------

        /** Кусок строки без распознанных слов. */
        fun rest(from: Int, to: Int): String {
            val s = src.toCharArray()
            for (t in used) s.fill(MASK, t.start, t.end)
            return String(s, from, to - from)
                .replace(Regex("\\(\\s*\\u0001+\\s*\\)"), " ")
                .replace(Regex("\\u0001+"), " ")
                .replace(SPACES, " ")
                .replace(Regex("\\s+([,.;:!?)])"), "$1")
                .replace(Regex("([,;:])(?:\\s*[,;:])+"), "$1")
                .replace(Regex("^[\\s,.;:!?|–—-]+|[\\s,;:|–—-]+$"), "")
                .replace(Regex("(?<!\\.|\\p{L}\\.\\p{L})\\.$"), "")
        }

        fun run(): QuickTask {
            val pipe = PIPE.find(src)?.range?.first
            if (pipe != null) hide(0, pipe)

            val place = find(PLACE) { m ->
                src.substring(m.range.first + 1, m.range.last + 1).trim('«', '»', '"').replace('_', ' ')
            }.firstOrNull()
            if (place != null) use(QuickToken.Kind.PLACE, place)

            var areaId: String? = null
            var newArea: String? = null
            val tag = find(HASH) { m -> src.substring(m.range.first + 1, m.range.last + 1).replace('_', ' ') }.firstOrNull()
                ?: find(PREFIX) { m ->
                    src.substring(0, m.value.length - 1).trim().takeIf { name -> areas.any { normalize(it.name) == normalize(name) } }
                }.firstOrNull()
            if (tag != null) {
                use(QuickToken.Kind.AREA, tag)
                areaId = AreaHints.match(tag.value, areas)?.id
                if (areaId == null) newArea = tag.value.replaceFirstChar { it.uppercaseChar() }
            }

            // Кавычки и ссылки читаем дословно: «Посмотреть "Завтра"».
            find(LITERAL) { true }
            find(COMMAND) { true }.firstOrNull()?.let { use(QuickToken.Kind.COMMAND, it) }
            val important = findImportance()?.also { use(QuickToken.Kind.IMPORTANCE, it) }

            val repeats = findRepeats()
            val times = findTimes()
            val dates = findDates()
            val parts = findParts()
            val durations = findDurations()

            // --- повтор
            var rule: Repeat? = null
            var part: String? = null
            repeats.firstOrNull()?.let { first ->
                rule = first.value.rule
                part = first.value.part
                if (!first.value.keep) use(QuickToken.Kind.REPEAT, first)
                val extra = repeats.drop(1).find { it.value.rule.byDay != null && it.value.rule.interval == 1 }
                if (extra != null && rule.freq == Repeat.Freq.WEEKLY && rule.byDay == null) {
                    rule = rule.copy(byDay = extra.value.rule.byDay)
                    use(QuickToken.Kind.REPEAT, extra)
                }
            }

            // --- дата: «купить завтра билет на пятницу» — это завтра, а не пятница
            val ordered = dates.sortedWith(compareBy({ it.value.weak }, { it.value.horizon != Horizon.DAY }, { it.start }))
            val until = if (rule != null) ordered.find { it.value.deadline } else null
            // «каждое воскресенье план на неделю»: период уже идёт и началом повтора быть не может
            val usable = ordered.filter { it !== until && !(rule != null && it.value.horizon != Horizon.DAY && it.value.day <= today) }
            var picked = usable.firstOrNull()
            // «в пятницу 15 января»: число точнее дня недели
            val precise = usable.find { !it.value.weekday && it.value.horizon == Horizon.DAY && !it.value.weak }
            if (picked?.value?.weekday == true && precise != null && precise.value.day.dayOfWeek == picked.value.day.dayOfWeek) picked = precise
            if (picked != null) {
                if (!picked.value.keep) use(if (picked.value.horizon == Horizon.DAY) QuickToken.Kind.DATE else QuickToken.Kind.HORIZON, picked)
                for (d in dates) {
                    if (d !== picked && d !== until && d.value.weekday && !d.value.weak && picked.value.horizon == Horizon.DAY &&
                        d.value.day.dayOfWeek == picked.value.day.dayOfWeek
                    ) use(QuickToken.Kind.DATE, d)
                }
            }
            var date = picked?.value?.day
            var horizon = picked?.value?.horizon ?: Horizon.DAY
            var deadline = picked?.value?.deadline == true

            // --- время
            var start: Int? = null
            var duration: Int? = null
            parts.firstOrNull()?.let {
                part = it.value
                use(QuickToken.Kind.TIME, it)
            }
            val time = times.minByOrNull { it.start }
            if (time != null) {
                use(QuickToken.Kind.TIME, time)
                var t = time.value
                if (t.loose && part != null) {
                    val h = (t.min / 60 % 12).let { if (it == 0) 12 else it }
                    t = t.copy(min = applyPart(h, part) * 60 + t.min % 60, loose = false)
                }
                var at = t.min
                duration = t.duration
                deadline = deadline || t.deadline
                if (t.day != null) date = t.day
                // «в 8», когда утро уже прошло, — это сегодня вечером
                else if (t.loose && rule == null && (date == null || date == today) && at <= nowMin && at + 720 > nowMin && at < 720) at += 720
                start = at
            } else if (part != null) {
                val (from, to) = PARTS.getValue(part)
                start = from
                if (rule == null && (date == null || date == today) && nowMin >= from && nowMin < to) start = minOf(nowMin / 30 * 30 + 30, 1439)
            }
            // Время без дня ничего не значит для задачи на месяц: оставляем период.
            if (horizon != Horizon.DAY && rule == null) start = null
            if (date == null && start != null && rule == null) {
                date = openDay?.takeIf { it != today } ?: if (start >= nowMin) today else today.plusDays(1)
            }
            durations.firstOrNull()?.let {
                if (duration == null) duration = it.value
                use(QuickToken.Kind.DURATION, it)
            }

            // --- первая дата повтора
            rule?.let { r0 ->
                var from = date ?: openDay ?: today
                if (date == null && from == today && start != null && start < nowMin) from = today.plusDays(1)
                if (from < today && picked == null) from = today
                var r = r0
                if (r.freq == Repeat.Freq.WEEKLY && r.byDay == null) r = r.copy(byDay = listOf(from.dayOfWeek.value - 1))
                if (r.freq == Repeat.Freq.MONTHLY && r.byMonthDay == null) r = r.copy(byMonthDay = from.dayOfMonth)
                if (r.freq == Repeat.Freq.YEARLY) r = r.copy(byMonth = r.byMonth ?: from.monthValue, byMonthDay = r.byMonthDay ?: from.dayOfMonth)
                // Шаг «раз в 2 недели» отсчитываем от первого подходящего дня, а не от недели, где он уже прошёл.
                val once = (if (r.freq == Repeat.Freq.WEEKLY) r.copy(interval = 1) else r).first(from, from) ?: from
                if (until != null && until.value.day >= once) {
                    r = r.copy(until = until.value.day)
                    use(QuickToken.Kind.REPEAT, until)
                }
                rule = r
                date = once
                horizon = Horizon.DAY
                deadline = false
            }
            if (date == null) date = openDay

            var title = rest(0, pipe ?: src.length)
            if (Regex("^[а-яёәғқңөұүһі]").containsMatchIn(title)) title = title.replaceFirstChar { it.uppercaseChar() }
            // После черты непонятое не теряем: оно уходит в заметки.
            val unread = if (pipe != null) rest(pipe, src.length).replace(Regex("(?:\\s*\\|\\s*)+"), " · ").trim() else ""
            if (unread.isNotEmpty()) notes = if (notes.isEmpty()) unread else "$notes\n$unread"
            if (deadline && date != null) {
                val due = "Срок: до ${Dates.dayMonth(date)}" + (start?.let { ", ${clock(it)}" } ?: "")
                notes = if (notes.isEmpty()) due else "$due\n$notes"
            }
            val guessed = if (areaId == null && newArea == null) AreaHints.guess(title, areas)?.id else null

            return QuickTask(
                title, date, start?.let { clock(it) }, duration, important?.value ?: Importance.NEED, horizon, rule?.format(),
                areaId ?: guessed, newArea, guessed != null, notes, place?.value, deadline, used.sortedBy { it.start },
            )
        }

        private fun clock(min: Int) = LocalTime.of(min / 60, min % 60)
    }
}
