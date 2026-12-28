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
 * обе версии проверяются на `contract/quick-entry.json` и `quick-entry-live.json`. Просмотр назад в выражениях
 * ограничен по длине: этого требуют и Java, и Android.
 */
object QuickParser {
    /** [day] — день, открытый на экране: подставляется, если во фразе дня нет. */
    fun parse(
        text: String, now: LocalDateTime, areas: List<AreaRef> = emptyList(), ignore: Collection<String> = emptyList(), day: LocalDate? = null,
    ): QuickTask = Parsing(text, now, areas, ignore, day).run()

    // ---------- словари ----------

    private const val A = """(?<![\p{L}\p{N}])"""
    private const val Z = """(?![\p{L}\p{N}°])"""
    private val cache = java.util.concurrent.ConcurrentHashMap<String, Regex>()
    private fun rx(body: String) = cache.getOrPut(body) { Regex("$A(?:$body)$Z") }

    // Числа словами к этому месту уже цифры, порядковые — цифры со знаком ° (см. Canon.kt)
    private const val NUM = """\d{1,3}"""
    private const val HOUR = """\d{1,2}"""
    private const val ORD = """(\d{1,2})(?:°|-?го)"""
    private fun num(s: String): Double = s.replace(',', '.').toDouble()
    private fun int(s: String): Int = num(s).toInt()
    private val GLUED = listOf(
        "первого", "второго", "третьего", "четвертого", "пятого", "шестого", "седьмого", "восьмого", "девятого", "десятого", "одиннадцатого", "двенадцатого",
    )

    private const val WD_FULL = "понедельник(?:а|у|и|ам)?|вторник(?:а|у|и|ам)?|сред(?:а|у|ы|е|ам)|четверг(?:а|у|и|ам)?|пятниц(?:а|у|ы|е|ам)" +
        "|суббот(?:а|у|ы|е|ам)|воскресень(?:е|я|ю|ям)"
    private const val WD_SHORT = "(?:пн|вт|ср|чт|пт|сб|вс)"
    private const val WD = "(?:$WD_FULL|пн|вт|ср|чт|пт|сб|вс)"
    private const val WD_MANY = "(?:понедельникам|вторникам|средам|четвергам|пятницам|субботам|воскресеньям|пн|вт|ср|чт|пт|сб|вс)"
    private fun list(d: String) = """$d(?:(?:\s*[,/]\s*(?:и\s+)?|\s+и\s+|\s+)$d)*"""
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
        """|дн(?:я|ей)(?!\p{L})|мест|част|минут|процент|страниц|палат|больниц|гимнази|город|стран|групп|подъезд|континент|аудитори|поликлиник|вагон|автобус|маршрут|лице[йея]|корпус|микрорайон|мкр|отдел|секци|верси|строк|пункт|экземпляр|штук|пакет|литр|\p{L}{2,}ам(?!\p{L})))"""

    /** Часть дня: обычное начало и конец в минутах. */
    private val PARTS = mapOf("утр" to (540 to 720), "ден" to (840 to 1080), "веч" to (1140 to 1380), "ноч" to (1380 to 1440), "рано" to (420 to 540), "поздно" to (1320 to 1440))

    /** Утренние дела: «встать в 6» — это не вечер. */
    private val WAKE = Regex("(?<!\\p{L})(?:встать|вставать|проснуться|просыпаться|подъем|завтрак|разбудить|будильник|рассвет)")
    /** «примерно в 6», «часов в 8», «где-то в 7» */
    private const val ABOUT = """(?:(?:примерно|приблизительно|где-?то|часов|часа|ближе|прямо|ровно|строго|ориентировочно)\s+)?"""
    private val PART_WORDS = listOf(
        """с\s+утра\s+пораньше|рано\s+утром|(?:утром\s+)?пораньше""" to "рано", """поздно\s+(?:вечером|ночью)|(?:вечером\s+)?попозже""" to "поздно",
        """(?:к|до)\s+(?:утру|утра)""" to "срок утр", """ближе\s+к\s+(?:вечеру|ночи)|под\s+вечер""" to "веч", """(?:к|до)\s+(?:вечеру|вечера)""" to "срок веч",
        """(?<=\x01\s{0,3})утро""" to "утр", """(?<=\x01\s{0,3})вечер""" to "веч",
        """утром|утречком|(?:с|под)\s+(?:самого\s+)?утр[ао]|на\s+утро|по\s+утрам""" to "утр", """днем(?!\s+рождени)""" to "ден",
        """вечером|вечерком|на\s+вечер|по\s+вечерам""" to "веч", """ночью|на\s+ночь""" to "ноч",
    )
    private val AFTER_DAY = listOf(
        """(?<=\x01,?\s{1,3})(\d{1,2})\s(15|30|45)(?=$|[\s,;])|(?<=^|\s)(\d{1,2})\s(00|15|30|45)(?=,?\s+\x01)""",
        """(?<=\x01,?\s{1,3})(\d{1,2})(?:\s(00)|\.(00|1[3-9]|[2-5]\d))(?=$|[\s,;])""",
        """(?<=\x01,?\s{1,3})до\s+(\d{1,2})(?=\s*(?:$|[,.;\x01]))""",
        """(?<=\x01,?\s{1,3})(\d{1,2})\s?[-–—]\s?(\d{1,2})(?=$|[\s,.;])""",
    ).map { Regex(it) }
    private val PER_HOUR = Regex("(?:км|раза?|тенге|тг|руб\\p{L}*|метров)\\s*$")
    private val NOT_CLOCK = Regex("(?:на|за|через|до|с|в|к|каждые)\\s+$")
    private const val PART_OF = "(утра|дня|вечера|ночи)"
    private const val EACH = "кажд(?:ый|ая|ое|ую|ые|ого)"
    private const val DEADLINE = """до|к|ко|не\s+поздн?ее|не\s+позже"""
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
    private const val COMMAND = """(?:пожалуйста,?\s+)?(?:напомни(?:\s+мне)?|не\s+забыть|не\s+забудь(?:те)?|(?:добавь|создай|поставь|запиши|новая)\s+(?:задач[уа]|напоминание)|запланируй|запиши|добавь)[:,]?"""
    private val INCLUSIVE = Regex("(?<=\\u0001\\s{1,3})включительно(?=\\s|$)")
    private val AWAY = Regex("(?:еха|езди|лете|отпуск|аренд|снять|абонемент|подписк|уйти|купить|взять)")
    private val BANG = Regex("(?<=^|\\s|\\u0001)!{1,3}(?=$|\\s|\\u0001)|!{2,3}")
    private val ASKED = Regex("(?:что|чего|сколько|как|какие|какой|кому|куда|где|когда|зачем|кто)\\s*$")

    private val NEAR_BEFORE = Regex("\\x01[\\s,]*$")
    private val NEAR_AFTER = Regex("^[\\s,(–—-]*\\x01")
    private val NUMBER_AFTER = Regex("^\\s+\\d")
    private val NUMBER_BEFORE = Regex("\\d\\s*$")
    private val NOT_DAY = Regex("^\\s+(?:обитани|разработк|программир|выполнени)")
    private val LONE_IN = Regex("(?<!\\p{L})в\\s*$")
    private val LEADING_NUMBER = Regex("^[а-я]+ (?:минут|часа)")

    private fun fold(s: String) = Canon.of(s).text

    private class Found<T>(val start: Int, val end: Int, val value: T)
    private data class TimeValue(
        val min: Int,
        /** Половина дня не названа: «в 8» может быть и утром, и вечером. */
        val loose: Boolean,
        val duration: Int? = null, val deadline: Boolean = false, val day: LocalDate? = null,
        /** «в 5» прочитано как 17:00 только по привычке. */
        val guessed: Boolean = false,
        /** «в 24:00»: полночь уже следующего дня. */
        val nextDay: Boolean = false,
        /** «с 15:00 на 16:00»: новое время важнее старого. */
        val strong: Boolean = false,
    )
    private class RepeatValue(val rule: Repeat, val part: String? = null, val keep: Boolean = false, val except: Boolean = false)
    private class DateValue(
        val day: LocalDate, val horizon: Horizon = Horizon.DAY, val deadline: Boolean = false,
        val weak: Boolean = false, val keep: Boolean = false, val weekday: Boolean = false,
        val bare: Boolean = false, val strong: Boolean = false,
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
        else -> TimeValue(usualHour(h) * 60 + m, h in 1..11, guessed = h in 4..6)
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
        val ignored = ignore.map { fold(it) }.toSet()
        var notes = ""
        val src: String
        /** Приведённый текст: в нём ищут правила. Место в исходной строке знает canon. */
        var line: String
        val canon: Canon
        val used = mutableListOf<QuickToken>()

        init {
            val s = input.trim()
            val slash = SLASHES.find(s)
            if (slash != null) notes = s.substring(slash.range.last + 1).trim()
            src = if (slash != null) s.substring(0, slash.range.first) else s
            canon = Canon.of(src)
            line = canon.text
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
                val (a, b) = canon.raw(start, end)
                if (fold(src.substring(a, b)) !in ignored) out += Found(a, b, value)
            }
            return out
        }

        fun slice(start: Int, end: Int) = canon.raw(start, end).let { (a, b) -> src.substring(a, b) }

        /** Слова попали в поле задачи и уходят из названия. */
        fun use(kind: QuickToken.Kind, f: Found<*>) {
            used += QuickToken(kind, f.start, f.end, src.substring(f.start, f.end))
        }

        fun isFirst(start: Int) = EDGE.matches(line.substring(0, start).substringAfterLast('|'))
        fun isLast(end: Int) = EDGE.matches(line.substring(end).substringBefore('|'))

        // ---------- время ----------

        fun findTimes(): List<Found<TimeValue>> {
            val out = mutableListOf<Found<TimeValue>>()
            fun add(body: String, read: (MatchResult) -> TimeValue?) { out += find(rx(body), read) }

            fun later(minutes: Double): TimeValue {
                val at = nowMin + Math.round(minutes).toInt()
                return TimeValue(at % 1440, false, day = today.plusDays(at / 1440L))
            }
            add("""через\s+(\d{1,2})\s+с\s+половиной\s+час(?:а|ов)""") { m -> later(int(m.g(1)!!) * 60 + 30.0) }
            add("""(минут|часа|часов)\s+через\s+($NUM)""") { m -> later(num(m.g(2)!!) * if (m.g(1) == "минут") 1 else 60) }
            add("""через\s+(?:($NUM|\d+[.,]\d+)\s+)?(полчаса|полтора\s+часа|минут[уы]?|мин|час(?:а|ов)?)""") { m ->
                val unit = m.g(2)!!
                val n = m.g(1)?.let { num(it) } ?: 1.0
                later(if (unit == "полчаса") 30.0 else if (unit.startsWith("полтора")) 90.0 else if (unit.startsWith("мин")) n else n * 60)
            }
            // «перенести с 15:00 на 16:00»
            add("""(?<=с\s{1,3}\d{1,2}(?::\d{2})?\s{1,3})на\s+(\d{1,2})(?::(\d{2}))?""") { m ->
                readClock(int(m.g(1)!!), m.g(2)?.toInt() ?: 0, null, m.g(2) != null)?.copy(strong = true)
            }

            val t = """($HOUR)(?:(?::|\s(?=00|15|30|45)|\.(?=00|1[3-9]|[2-5]\d))(\d{2}))?(?:\s*(?:ч|час(?:а|ов)?)$Z)?(?:\s+$PART_OF)?"""
            add("""(?:с|от)\s+$t\s*(?:до|по|-|–|—)\s*$t$NOT_HOUR""", ::readRange)
            add("""$ABOUT(?:в\s+)?$t\s*(?:-|–|—|до)\s*$t$NOT_HOUR""") { m -> if (m.g(2) != null || m.g(5) != null || m.g(6) != null) readRange(m) else null }

            val to = """(?:(?:в|на|к|около)\s+)?"""
            fun before(h: Int) = if (h == 1) 12 else h - 1
            fun nth(m: MatchResult, minutes: Int) = int(m.g(1)!!).takeIf { it in 1..12 }?.let { readClock(before(it), minutes, m.g(2), false) }
            add("""$ABOUT${to}пол(?:овин[аеу]\s+|\s*)$ORD(?:\s+$PART_OF)?""") { m -> nth(m, 30) }
            add("""$ABOUT(?:в|на|к)\s+пол\s+(\d{1,2})(?:\s+$PART_OF)?""") { m -> nth(m, 30) }
            add("""$ABOUT${to}пол(${GLUED.joinToString("|")})(?:\s+$PART_OF)?""") { m -> readClock(before(GLUED.indexOf(m.g(1)!!) + 1), 30, m.g(2), false) }
            add("""$ABOUT(?:в\s+)?четверть\s+$ORD(?:\s+$PART_OF)?""") { m -> nth(m, 15) }
            add("""$ABOUT(?:в\s+)?(\d{1,2})\s+минут\s+$ORD(?:\s+$PART_OF)?""") { m ->
                int(m.g(2)!!).takeIf { it in 1..12 }?.let { readClock(before(it), int(m.g(1)!!), m.g(3), false) }
            }
            add("""$ABOUT(?:в\s+)?без\s+(четверти|\d{1,2})(?:\s+минут)?\s+($HOUR|час)(?:\s+$PART_OF)?""") { m ->
                val less = if (m.g(1) == "четверти") 15 else int(m.g(1)!!)
                val h = if (m.g(2) == "час") 1 else int(m.g(2)!!)
                if (h !in 1..12 || less > 59) null
                else readClock(h, 0, m.g(3), false)?.let { it.copy(min = (it.min - less + 1440) % 1440) }
            }
            add("""(?:в|к)\s+(?:полдень|полудню)""") { TimeValue(720, false) }
            add("""(?:в|к)\s+(?:полночь|полуночи)""") { TimeValue(0, false) }
            add("""в\s+обед(?:енный\s+перерыв)?|после\s+(?:обеда|работы|учебы)""") { m ->
                TimeValue(if (m.value.startsWith("в")) 780 else if (m.value.endsWith("обеда")) 840 else 1140, false)
            }
            add("""(?:до|к)\s+обед[ау]""") { TimeValue(780, false, deadline = true) }
            add("""(?:(?:в|к|до)\s+)?24[:.]?00""") { m -> if (':' in m.value || '.' in m.value) TimeValue(0, false, nextDay = true) else null }

            add("""$ABOUT(?:(ровно\s+в|в|во|к|ко|на|с|до|около|после|не\s+позднее|не\s+позже)\s+)?(?<![:.])(\d{1,2})([:.])(\d{2})(?![:.]\d)(?:\s+$PART_OF)?""") { m ->
                val prep = m.g(1)
                val h = m.g(2)!!.toInt()
                val min = m.g(4)!!.toInt()
                val certain = prep == "в" || prep == "около" || prep?.startsWith("ровно") == true
                if (m.g(3) == "." && (prep == null || (!certain && day(2024, min, h) != null))) null
                else readClock(h, min, m.g(5), true)?.copy(deadline = prep == "до" || prep?.startsWith("не") == true)
            }
            // «в 18 30», «в 18-30»: так пишут без двоеточия и так записывает голос
            add("""$ABOUT(в|к|до|с|на)\s+(\d{1,2})\s*(?:ч\s*|[\s-])([0-5]\d)(?:\s+$PART_OF)?(?!\s*(?:мин|час|%|\d{3}|-|$MONTH$Z))""") { m ->
                val prep = m.g(1)!!
                // «на 20 15 человек», «до 10 20» без нулей слишком похожи на обычные числа
                if (prep in setOf("на", "до", "с") && m.g(4) == null && m.g(3) != "00" && m.g(3) != "30") null
                else readClock(int(m.g(2)!!), int(m.g(3)!!), m.g(4), true)?.copy(deadline = prep == "до")
            }
            add("""$ABOUT(ровно\s+в|в|во|к|ко|на|с|до|около|после)\s+(?:($HOUR)(?:(\s*(?:ч|час(?:а|ов|ам)?)$Z)(?:\s+(\d{1,2})\s*мин(?:ут[аы]?)?)?)?|(час))(?:\s+$PART_OF)?$NOT_HOUR(?!\s*пик)""") { m ->
                val prep = m.g(1)!!
                val part = m.g(6)
                val one = m.g(5) != null
                val at = prep in setOf("в", "во", "к", "ко", "около") || prep.startsWith("ровно")
                // «на 2 часа» и «на 3 дня» — длительность, а «на 7 вечера» и «до 7 утра» — время.
                if (!at && (part == null || (prep == "на" && part == "дня"))) null
                else if (one && part == null && (prep != "в" || PER_HOUR.containsMatchIn(line.substring(0, m.range.first)))) null
                else readClock(if (one) 1 else int(m.g(2)!!), m.g(4)?.toInt() ?: 0, part, false)?.copy(deadline = prep == "до")
            }
            // «зал 7 вечера», «встреча 19 часов»
            fun named(m: MatchResult) = int(m.g(1)!!).takeIf { it in 1..12 }?.let { readClock(it, 0, m.g(2), false) }
            add("""$ABOUT(\d{1,2})(?:\s*(?:ч|час(?:а|ов)?))?\s+(утра|вечера)""", ::named)
            add("""$ABOUT(\d{1,2})\s*(?:ч|час(?:а|ов)?)\s+(дня|ночи)""", ::named)
            add("""(1[3-9]|2[0-3])\s*(?:ч|часов|часа|час)""") { m ->
                if (NOT_CLOCK.containsMatchIn(line.substring(0, m.range.first))) null else readClock(int(m.g(1)!!), 0, null, true)
            }
            return out
        }

        /** Короткая запись сразу после дня: «завтра до 15», «завтра 18-20», «сб 11». */
        fun findTimesAfterDay(): List<Found<TimeValue>> =
            find(AFTER_DAY[0]) { m -> readClock(int(m.g(1) ?: m.g(3)!!), int(m.g(2) ?: m.g(4)!!), null, true) } +
                find(AFTER_DAY[1]) { m -> readClock(int(m.g(1)!!), int(m.g(2) ?: m.g(3)!!), null, true) } +
                find(AFTER_DAY[2]) { m -> readClock(int(m.g(1)!!), 0, null, false)?.copy(deadline = true) } +
                find(AFTER_DAY[3]) { m ->
                    val a = int(m.g(1)!!)
                    val b = int(m.g(2)!!)
                    if (a >= 6 && b <= 23 && b > a) TimeValue(a * 60, false, (b - a) * 60) else null
                }

        fun findParts(): List<Found<String>> = PART_WORDS.flatMap { (body, value) -> find(rx(body)) { value } }

        // ---------- повторы ----------

        fun findRepeats(): List<Found<RepeatValue>> {
            val out = mutableListOf<Found<RepeatValue>>()
            fun add(body: String, read: (MatchResult) -> RepeatValue?) { out += find(rx(body), read) }
            fun rule(f: Repeat.Freq, n: Int = 1, part: String? = null, keep: Boolean = false) = RepeatValue(Repeat(f, n), part, keep)
            fun weekly(days: List<Int>, n: Int = 1) = RepeatValue(Repeat(Repeat.Freq.WEEKLY, n, days))

            add("""(?:до\s+)?(\d{1,2})(?:°|-?го)?\s+числа\s+каждого\s+месяца|$EACH\s+(\d{1,2})(?:°|-?[ое]?е)?\s+числ[оа](?:\s+месяца)?""") { m ->
                val d = (m.g(1) ?: m.g(2)!!).toInt()
                if (d in 1..31) RepeatValue(Repeat(Repeat.Freq.MONTHLY, byMonthDay = d)) else null
            }
            add("""в\s+конце\s+каждого\s+месяца|$EACH\s+последний\s+день\s+месяца|(?:в\s+)?последний\s+день\s+каждого\s+месяца""") {
                RepeatValue(Repeat(Repeat.Freq.MONTHLY, byMonthDay = 31))
            }
            add("""$EACH\s+(\d{1,2})(?:°|-?[ое]?е)?\s+($MONTH)""") { m ->
                val d = m.g(1)!!.toInt()
                val mm = month(m.g(2)!!)
                if (day(2024, mm, d) != null) RepeatValue(Repeat(Repeat.Freq.YEARLY, byMonth = mm, byMonthDay = d)) else null
            }
            add("""кроме\s+(${list(WD)}|выходных)""") { m ->
                RepeatValue(Repeat(Repeat.Freq.WEEKLY, byDay = if (m.g(1) == "выходных") listOf(5, 6) else wds(m.g(1)!!)), except = true)
            }
            add("""$EACH\s+(?:втор(?:ой|ую|ое)|2°)\s+($WD)""") { m -> weekly(listOf(wd(m.g(1)!!)), 2) }
            add("""(?:по\s+кажд(?:ый|ая|ое|ую|ые|ого|ым)\s+|$EACH\s+)(${list(WD)})""") { m -> weekly(wds(m.g(1)!!)) }
            add("""(?:по\s+(?:будням|будним\s+дням|рабочим\s+дням)|в\s+будни(?:е\s+дни)?|$EACH\s+будний\s+день|пн\s*[-–—]\s*пт|с\s+понедельника\s+по\s+пятницу)""") {
                weekly(listOf(0, 1, 2, 3, 4))
            }
            add("""(?:по\s+выходным|$EACH\s+выходны[ехй])""") { weekly(listOf(5, 6)) }
            add("""($WD_SHORT)\s*[-–—]\s*($WD_SHORT)""") { m ->
                val a = wd(m.g(1)!!)
                val b = wd(m.g(2)!!)
                if (b > a) weekly((a..b).toList()) else null
            }
            add("""по\s+(${list(WD_MANY)})""") { m -> weekly(wds(m.g(1)!!)) }
            add("""(?:(?:в|во)\s+)?$WD(?:(?:\s*[,/]\s*(?:и\s+)?|\s+и\s+(?:в\s+)?|\s+)$WD)+""") { m ->
                val days = wds(m.value)
                val n = days.toSet().size
                // «пятница субботы» словами — не список; короткие «пн ср пт» или перечисление через «и» — список.
                if (n > 1 && (n > 2 || Regex("""[,/]|\sи\s""").containsMatchIn(m.value) || !Regex(WD_FULL).containsMatchIn(m.value))) weekly(days) else null
            }
            add("""$EACH\s+(утро|вечер)""") { m -> rule(Repeat.Freq.DAILY, part = m.g(1)!!.take(3)) }
            add("""по\s+(утрам|вечерам)""") { m -> rule(Repeat.Freq.DAILY, part = m.g(1)!!.take(3)) }
            add("""ежедневно|еженедельно|ежемесячно|ежегодно|ежеквартально|через\s+день|раз\s+в\s+(?:полгода|квартал)|каждые\s+полгода|каждый\s+квартал""") { m ->
                val w = m.value
                if ("квартал" in w) rule(Repeat.Freq.MONTHLY, 3)
                else if (w.endsWith("полгода")) rule(Repeat.Freq.MONTHLY, 6)
                else if (w.startsWith("через")) rule(Repeat.Freq.DAILY, 2)
                else rule(freqOf(w[3]))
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
            fun exact(d: LocalDate, p: String? = null, keep: Boolean = false, weekday: Boolean = false, strong: Boolean = false) = DateValue(
                d, deadline = p == "до" || p == "к" || p == "ко" || p?.startsWith("не") == true, weak = p == "на", keep = keep, weekday = weekday, strong = strong,
            )
            /** Без года — ближайшая такая дата впереди. */
            fun upcoming(d: Int, m: Int, y: String? = null): LocalDate? =
                if (y != null) day(if (y.length == 2) 2000 + y.toInt() else y.toInt(), m, d)
                else (today.year..today.year + 8).firstNotNullOfOrNull { year -> day(year, m, d)?.takeIf { it >= today } }
            val monday = Dates.periodStart(Horizon.WEEK, today)

            add("""$prep(\d{4})-(\d{2})-(\d{2})""") { m -> day(m.g(2)!!.toInt(), m.g(3)!!.toInt(), m.g(4)!!.toInt())?.let { exact(it, m.g(1)) } }
            add("""с\s+(\d{1,2})\s+по\s+\d{1,2}\s+($MONTH)""") { m -> upcoming(m.g(1)!!.toInt(), month(m.g(2)!!))?.let { exact(it, keep = true) } }
            add("""(?:с\s+)?(\d{1,2})\s*(?:($MONTH)\s*)?(?:-|–|—|по|до)\s*\d{1,2}\s+($MONTH)""") { m ->
                upcoming(m.g(1)!!.toInt(), month(m.g(2) ?: m.g(3)!!))?.let { exact(it, keep = true) }
            }
            add("""с\s+(завтрашнего|сегодняшнего)\s+дня""") { m -> exact(today.plusDays(if (m.g(1)!![0] == 'з') 1 else 0)) }
            add("""$prep(?<![.:/])(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})(?![.:/]?\d)""") { m ->
                upcoming(m.g(2)!!.toInt(), m.g(3)!!.toInt(), m.g(4))?.let { exact(it, m.g(1)) }
            }
            add("""$prep(?<![.:/])(\d{1,2})([./])(\d{2})(?:\3(\d{4}|\d{2}))?(?![.:/]\d)""") { m ->
                val a = m.g(2)!!.toInt()
                val b = m.g(4)!!.toInt()
                // 12/28/2026 из таблиц с американским видом даты
                val american = m.g(3) == "/" && b > 12
                (if (american) upcoming(b, a, m.g(5)) else upcoming(a, b, m.g(5)))?.let { exact(it, m.g(1)) }
            }
            add("""$prep(\d{1,2})(?:°|\s*-?\s*(?:го|е|му))?\s+($MONTH)(?:\s+(\d{4})(?:\s*(?:года?|г))?)?""") { m ->
                upcoming(m.g(2)!!.toInt(), month(m.g(3)!!), m.g(4))?.let { exact(it, m.g(1)) }
            }
            add("""$prep(\d{1,2})(?:(?:°|-?(?:го|му))?\s+числ[аоу]|-?го)""") { m ->
                val d = m.g(2)!!.toInt()
                if (d !in 1..31) null
                else {
                    var month = YearMonth.from(today).plusMonths(if (d < today.dayOfMonth) 1 else 0)
                    while (d > month.lengthOfMonth()) month = month.plusMonths(1)
                    exact(month.atDay(d), m.g(1))
                }
            }

            val near = mapOf(
                "позавчера" to -2L, "вчера" to -1L, "сегодня" to 0L, "сейчас" to 0L, "завтра" to 1L, "завтрашний" to 1L, "сегодняшний" to 0L, "послезавтра" to 2L,
            )
            add("""$prep(позавчера|вчера|сегодня|сейчас|послезавтра|завтра|(?:сегодняшний|завтрашний)\s+день)""") { m ->
                exact(today.plusDays(near.getValue(m.g(2)!!.substringBefore(' '))), m.g(1))
            }
            // «на следующей неделе в среду», «в среду на этой неделе», «через неделю в среду»
            val week = """(?:(?:на|в)\s+(эт|следующ|ближайш|текущ)\p{L}*\s+недел[юе]|(через\s+неделю))"""
            fun inWeek(name: String, which: String?, later: String?) = exact(monday.plusDays(wd(name) + if (later != null || which == "следующ") 7L else 0L))
            add("""$week\s*,?\s*(?:(?:в|во)\s+)?($WD)""") { m -> inWeek(m.g(3)!!, m.g(1), m.g(2)) }
            add("""(?:(?:в|во)\s+)?($WD)\s*,?\s*$week""") { m -> inWeek(m.g(1)!!, m.g(2), m.g(3)) }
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

            // «перенести с пятницы на понедельник»: важен новый день
            add("""(?<=с\s{1,3}$WD\s{1,3})на\s+($WD)""") { m ->
                val d = monday.plusDays(wd(m.g(1)!!).toLong())
                exact(if (d <= today) d.plusWeeks(1) else d, strong = true)
            }
            add("""(?:($DEADLINE|на|с|со|в|во)\s+)?(?:(эт|следующ|ближайш|прошл)\p{L}*\s+)?($WD)(\s+через\s+неделю)?""") { m ->
                val end = m.range.last + 1
                val which = m.g(2)
                if (m.g(1) == null && which == null && !isDay(m.range.first, end)) null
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
            fun endOf(unit: Char): LocalDate = when (unit) {
                'д' -> today
                'н' -> monday.plusDays(6)
                'м' -> YearMonth.from(today).atEndOfMonth()
                else -> LocalDate.of(today.year, 12, 31)
            }
            add("""(до|к|в)\s+кон(?:ца|цу|це)\s+(?:(эт|следующ)(?:его|ого|ей|ой)\s+)?(дня|недели|месяца|года)""") { m ->
                val unit = m.g(3)!![0]
                when {
                    m.g(2) != "следующ" -> exact(endOf(unit), m.g(1))
                    unit == 'н' -> exact(endOf(unit).plusWeeks(1), m.g(1))
                    unit == 'м' -> exact(YearMonth.from(today).plusMonths(1).atEndOfMonth(), m.g(1))
                    unit == 'г' -> exact(LocalDate.of(today.year + 1, 12, 31), m.g(1))
                    else -> null
                }
            }
            fun monthOf(name: String, y: String? = null): YearMonth =
                month(name).let { mm -> YearMonth.of(y?.toInt() ?: if (mm < today.monthValue) today.year + 1 else today.year, mm) }
            add("""(до|к|в)\s+кон(?:ца|цу|це)\s+($MONTH)(?:\s+(\d{4}))?""") { m -> exact(monthOf(m.g(2)!!, m.g(3)).atEndOfMonth(), m.g(1)) }
            add("""в\s+последний\s+день\s+(?:этого\s+)?(недели|месяца|года)""") { m -> exact(endOf(m.g(1)!![0])) }
            add("""(?:в\s+|под\s+)новый\s+год""") { exact(LocalDate.of(today.year, 12, 31)) }

            fun period(h: Horizon, d: LocalDate, bare: Boolean = false) = DateValue(Dates.periodStart(h, d), h, bare = bare)
            fun shifted(unit: Char, n: Long) = when (unit) {
                'н' -> period(Horizon.WEEK, today.plusWeeks(n))
                'м' -> period(Horizon.MONTH, today.plusMonths(n))
                else -> period(Horizon.YEAR, today.plusYears(n))
            }
            add("""(?:на|в|за|в\s+течение)\s+(?:(эт|следующ|текущ)\p{L}*\s+)(недел[юеи]|месяц[еа]?|год[уа]?)""") { m ->
                shifted(m.g(2)!![0], if (m.g(1) == "следующ") 1 else 0)
            }
            // «до февраля» — последний день января
            add("""до\s+($MONTH)""") { m ->
                if (isFirst(m.range.first) || isLast(m.range.last + 1)) exact(monthOf(m.g(1)!!).atDay(1).minusDays(1), "до") else null
            }
            add("""в\s+(?:начале|середине)\s+($MONTH)(?:\s+(\d{4}))?""") { m -> period(Horizon.MONTH, monthOf(m.g(1)!!, m.g(2)).atDay(1)) }
            add("""в\s+(?:начале|середине)\s+(?:(эт|следующ)(?:его|ого|ей|ой)\s+)?(недели|месяца|года)""") { m ->
                // Начало текущего периода обычно уже прошло, значит речь о следующем
                shifted(m.g(2)!![0], if (m.g(1) == "эт" || (m.g(1) == null && "середине" in m.value)) 0 else 1)
            }
            add("""на\s+неделе""") { period(Horizon.WEEK, today.plusDays(1)) }
            add("""со\s+следующ\p{L}*\s+(недели|месяца|года)""") { m -> shifted(m.g(1)!![0], 1) }
            add("""в\s+течение\s+($MONTH)""") { m -> period(Horizon.MONTH, monthOf(m.g(1)!!).atDay(1)) }
            add("""(?:в|на|за)\s+($MONTH_IN|$MONTH_NAME)(?:\s+(\d{4})(?:\s*(?:году|год|года|г))?)?""") { m ->
                period(Horizon.MONTH, monthOf(m.g(1)!!, m.g(2)).atDay(1))
            }
            add("""(?:в|на)\s+(20\d{2})(\s*(?:году|год|г))?""") { m ->
                val y = m.g(1)!!.toInt()
                if (m.g(2) != null || y in today.year..today.year + 15) period(Horizon.YEAR, LocalDate.of(y, 1, 1)) else null
            }
            // «на год» 28 декабря — это уже про следующий год: берём период, в котором ещё есть время.
            add("""(?:на|за|в\s+течение)\s+(день|дня|недел[юи]|месяца?|года?)""") { m ->
                val end = m.range.last + 1
                // «обсудить план на год с Ерланом», «поехать на неделю в Алматы» — это не срок задачи
                if (!isFirst(m.range.first) && !isLast(end) && !line.substring(end).trimStart().startsWith(":")) null
                else if (AWAY.containsMatchIn(line.substring(0, m.range.first))) null
                else when (m.g(1)!![0]) {
                    'д' -> period(Horizon.DAY, today, true)
                    'н' -> period(Horizon.WEEK, today.plusDays(1), true)
                    'м' -> period(Horizon.MONTH, today.plusDays(3), true)
                    else -> period(Horizon.YEAR, today.plusMonths(1), true)
                }
            }
            return out
        }

        /** Без предлога день недели стоит с краю или рядом с другой датой: «суббота баня», «баня сб 11:00», но не «купить вс для машины». */
        fun isDay(start: Int, end: Int): Boolean {
            val before = line.substring(0, start)
            val after = line.substring(end)
            val near = NEAR_BEFORE.containsMatchIn(before) || NEAR_AFTER.containsMatchIn(after)
            if (!isFirst(start) && !isLast(end) && !near && !NUMBER_AFTER.containsMatchIn(after)) return false
            return !NUMBER_BEFORE.containsMatchIn(before) && !NOT_DAY.containsMatchIn(after)
        }

        // ---------- длительность и важность ----------

        fun findDurations(): List<Found<Int>> {
            val out = mutableListOf<Found<Int>>()
            val pre = """(?:(?:на|за|по|в\s+течение|примерно|около|минимум)\s+)?"""
            fun ok(n: Double) = if (n in 1.0..1440.0) Math.round(n).toInt() else null
            fun add(body: String, read: (MatchResult) -> Int?) { out += find(rx("""(?<!кажд\p{L}{2,3}\s{1,3})$body"""), read) }
            fun size(m: MatchResult) = ok(num(m.g(2)!!) * if (m.g(1) == "минут") 1 else 60)
            add("""$pre(минут|часа|часов)\s+(\d{1,3})""") { m -> if (isLast(m.range.last + 1) || LEADING_NUMBER.containsMatchIn(m.value)) size(m) else null }
            add("""(минут|часа|часов)\s+на\s+(\d{1,3})""", ::size)
            add("""$pre(\d{1,2})\s+с\s+половиной\s+час(?:а|ов)""") { m -> ok(num(m.g(1)!!) * 60 + 30) }
            add("""$pre(?:(3)\s+)?четверт[ьи]\s+часа""") { m -> if (m.g(1) != null) 45 else 15 }
            add("""(?<!\d\s{0,3})${pre}час\s+(?:и\s+)?(\d{1,2})(\s+минут[ауы]?|\s+мин)?""") { m ->
                m.g(1)!!.toInt().takeIf { it in 5..59 && (m.g(2) != null || isLast(m.range.last + 1)) }?.plus(60)
            }
            add("""$pre($NUM)\s*(?:часа?|часов|ч)\.?\s*(?:и\s+)?(\d{1,2})\s*(?:мин(?:ут[ауы]?)?|м)?""") { m -> ok(num(m.g(1)!!) * 60 + m.g(2)!!.toInt()) }
            add("""$pre(\d+[.,]\d+|$NUM)\s*(?:часа?|часов|ч)(?:\s+с\s+(половиной))?""") { m -> ok(num(m.g(1)!!) * 60 + if (m.g(2) != null) 30 else 0) }
            add("""$pre($NUM)\s*(?:минут[ауы]?|мин)""") { m -> ok(num(m.g(1)!!)) }
            add("""$pre(?:полчаса|получаса)""") { 30 }
            add("""$pre(?:полтора|полутора)\s+час(?:а|ов)""") { 90 }
            add("""по\s+часу""") { 60 }
            add("""(?:на\s+|за\s+|в\s+течение\s+)?(?:час(?:ик)?|часа)""") { m ->
                if (' ' in m.value || (m.value == "час" && !LONE_IN.containsMatchIn(line.substring(0, m.range.first)) && isLast(m.range.last + 1))) 60 else null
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
            add("""не\s?срочно|не\s?важно|(?:было\s+бы\s+|хорошо\s+бы\s+)?неплохо(?:\s+бы)?|(?:было\s+бы\s+хорошо|хорошо\s+бы)|(?:если|когда)\s+будет\s+(?:время|желание)|если\s+получится|как-нибудь|(?:мне\s+)?(?:очень\s+)?(?:хочется|хочу|хотелось\s+бы)|по\s+желанию|когда-нибудь|если\s+успею""", Importance.WANT)
            add("""(?:(?:это|очень|самое|мне)\s+){0,2}(?:необходимо|обязательно|срочно|важно|критично|главное(?=\s*[:,–—]))""", Importance.MUST)
            add("""(?<!не\s)(?:мне\s+)?(?:нужно|надо)(?:\s+(?:бы|будет))?""", Importance.NEED)
            return out.minByOrNull { it.start }
        }

        // ---------- сборка ----------

        /** Кусок строки без распознанных слов. */
        fun rest(from: Int, to: Int): String {
            val s = src.toCharArray()
            for (t in used) s.fill(MASK, t.start, t.end)
            return String(s, from, to - from)
                .replace(Regex("\\([\\s\\u0001,;]*\\u0001[\\s\\u0001,;]*\\)"), " ")
                .replace(Regex("\\u0001+"), " ")
                .replace(SPACES, " ")
                .replace(Regex("\\s+([,.;:!?)])"), "$1")
                .replace(Regex("([,;:])(?:\\s*[,;:])+"), "$1")
                .replace(Regex("^[\\s,.;:!?|–—-]+|[\\s,;:|–—-]+$"), "")
                .replace(Regex("(?<!\\.|\\p{L}\\.\\p{L})\\.$"), "")
        }

        fun run(): QuickTask {
            val pipe = PIPE.find(src)?.range?.first
            if (pipe != null) hide(0, PIPE.find(line)!!.range.first)

            val place = find(PLACE) { m ->
                slice(m.range.first, m.range.last + 1).drop(1).trim('«', '»', '"').replace('_', ' ')
            }.firstOrNull()
            if (place != null) use(QuickToken.Kind.PLACE, place)

            var areaId: String? = null
            var newArea: String? = null
            val tag = find(HASH) { m -> slice(m.range.first, m.range.last + 1).drop(1).replace('_', ' ') }.firstOrNull()
                ?: find(PREFIX) { m ->
                    slice(0, m.value.length - 1).trim().takeIf { name -> areas.any { fold(it.name) == fold(name) } }
                }.firstOrNull()
            if (tag != null) {
                use(QuickToken.Kind.AREA, tag)
                areaId = AreaHints.match(tag.value, areas)?.id
                if (areaId == null) newArea = tag.value.replaceFirstChar { it.uppercaseChar() }
            }

            // Кавычки и ссылки читаем дословно: «Посмотреть "Завтра"».
            find(LITERAL) { true }

            val repeats = findRepeats()
            var times = findTimes()
            val dates = findDates()
            times = times + findTimesAfterDay()
            val parts = findParts()
            val durations = findDurations()

            // Просьбы и важность ищем последними: «завтра обязательно купить», «завтра напомни купить»
            find(rx(COMMAND)) { m -> if (isFirst(m.range.first)) true else null }.firstOrNull()?.let { use(QuickToken.Kind.COMMAND, it) }
            find(INCLUSIVE) { true }.firstOrNull()?.let { use(QuickToken.Kind.COMMAND, it) }
            val important = findImportance()?.also { use(QuickToken.Kind.IMPORTANCE, it) }

            // --- повтор
            var rule: Repeat? = null
            var part: String? = null
            val except = repeats.find { it.value.except }
            repeats.find { it !== except }?.let { first ->
                rule = first.value.rule
                part = first.value.part
                if (!first.value.keep) use(QuickToken.Kind.REPEAT, first)
                val extra = repeats.find { it !== first && it !== except && it.value.rule.byDay != null && it.value.rule.interval == 1 }
                if (extra != null && rule.freq == Repeat.Freq.WEEKLY && rule.byDay == null) {
                    rule = rule.copy(byDay = extra.value.rule.byDay)
                    use(QuickToken.Kind.REPEAT, extra)
                }
                // «каждый день кроме воскресенья»
                if (except != null && rule.interval == 1 && (rule.freq == Repeat.Freq.DAILY || rule.byDay != null)) {
                    rule = Repeat(Repeat.Freq.WEEKLY, byDay = (rule.byDay ?: (0..6).toList()) - except.value.rule.byDay!!.toSet())
                    use(QuickToken.Kind.REPEAT, except)
                }
            }

            // --- дата: «купить завтра билет на пятницу» — это завтра, а не пятница
            val ordered = dates.sortedWith(compareBy({ !it.value.strong }, { it.value.bare }, { it.value.weak }, { it.value.horizon != Horizon.DAY }, { it.start }))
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
            // «на день | 05.01»: в таблице срок и дата стоят рядом, и дата точнее
            for (d in dates) if (d !== picked && d.value.bare && (pipe != null || d.value.horizon == Horizon.DAY)) use(QuickToken.Kind.HORIZON, d)
            var date = picked?.value?.day
            var horizon = picked?.value?.horizon ?: Horizon.DAY
            var deadline = picked?.value?.deadline == true

            // --- время
            var start: Int? = null
            var duration: Int? = null
            var partDue = false
            parts.firstOrNull()?.let {
                part = it.value.removePrefix("срок ")
                partDue = part != it.value
                deadline = deadline || partDue
                use(QuickToken.Kind.TIME, it)
            }
            val time = times.minWithOrNull(compareBy({ !it.value.strong }, { it.start }))
            if (time != null) {
                use(QuickToken.Kind.TIME, time)
                var t = time.value
                if (t.loose && part != null) {
                    val h = (t.min / 60 % 12).let { if (it == 0) 12 else it }
                    t = t.copy(min = applyPart(h, part) * 60 + t.min % 60, loose = false)
                }
                if (t.guessed && WAKE.containsMatchIn(line)) t = t.copy(min = t.min - 720, loose = false)
                var at = t.min
                duration = t.duration
                deadline = deadline || t.deadline
                if (t.day != null) date = t.day
                else if (t.nextDay) date = (date ?: today).plusDays(1)
                // «в 8», когда утро уже прошло, — это сегодня вечером
                else if (t.loose && rule == null && (date ?: openDay ?: today) == today && at <= nowMin && at + 720 > nowMin && at < 720) at += 720
                start = at
            } else if (part != null) {
                val (from, to) = PARTS.getValue(part)
                start = from
                if (rule == null && !partDue && (date ?: openDay ?: today) == today && nowMin >= from && nowMin < to) start = minOf(nowMin / 30 * 30 + 30, 1439)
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
