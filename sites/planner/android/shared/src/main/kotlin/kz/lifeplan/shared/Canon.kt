package kz.lifeplan.shared

import kotlin.math.abs

/**
 * Черновое чтение строки перед разбором: опечатки, числа словами и сокращения приводятся к одному виду.
 * «в восемнадцать тридцать» → «в 18 30», «в суботу» → «в субботу», «пятого января» → «5° января».
 * Для каждого знака помним место в исходной строке, поэтому название всегда берётся из того, что написал человек.
 * Зеркало `web/src/features/capture/canon.ts`.
 */
internal class Canon(val text: String, private val from: IntArray, private val to: IntArray, private val length: Int) {
    /** Место куска приведённой строки в исходной: начало и конец. */
    fun raw(start: Int, end: Int): Pair<Int, Int> {
        val at = from.getOrElse(start) { length }
        return at to if (end > start) to[end - 1] else at
    }

    companion object {
        private val UNITS = mapOf(
            "два" to 2, "две" to 2, "двух" to 2, "двум" to 2, "три" to 3, "трех" to 3, "трем" to 3, "четыре" to 4, "четырех" to 4, "четырем" to 4,
            "пять" to 5, "пяти" to 5, "шесть" to 6, "шести" to 6, "семь" to 7, "семи" to 7, "восемь" to 8, "восьми" to 8, "девять" to 9, "девяти" to 9,
        )
        private val ONE = setOf("один", "одна", "одну", "одного", "одной", "одно")
        private val TEENS = mapOf(
            "десят" to 10, "одиннадцат" to 11, "двенадцат" to 12, "тринадцат" to 13, "четырнадцат" to 14, "пятнадцат" to 15, "шестнадцат" to 16,
            "семнадцат" to 17, "восемнадцат" to 18, "девятнадцат" to 19,
        ).flatMap { (w, n) -> listOf("${w}ь" to n, "${w}и" to n) }.toMap()
        private val TENS = mapOf(
            "двадцать" to 20, "двадцати" to 20, "тридцать" to 30, "тридцати" to 30, "сорок" to 40, "сорока" to 40, "пятьдесят" to 50, "пятидесяти" to 50,
            "шестьдесят" to 60, "семьдесят" to 70, "восемьдесят" to 80, "девяносто" to 90,
        )

        /** Порядковые: «пятого», «пятое». Число получает знак °, чтобы не спутать с количеством. */
        private val ORDINAL_STEMS = listOf(
            "перв", "втор", "трет", "четверт", "пят", "шест", "седьм", "восьм", "девят", "десят", "одиннадцат", "двенадцат",
            "тринадцат", "четырнадцат", "пятнадцат", "шестнадцат", "семнадцат", "восемнадцат", "девятнадцат", "двадцат",
        )
        private val ORDINAL = Regex("^(.+?)(?:ого|его|ое|ье|ому|ьего|ьему)$")
        private fun ordinal(w: String): Int? {
            val stem = ORDINAL.find(w)?.groupValues?.get(1) ?: return null
            if (stem == "тридцат") return 30
            return ORDINAL_STEMS.indexOf(stem.removeSuffix("ь")).takeIf { it >= 0 }?.plus(1)
        }
        private val UNIT_WORD = Regex("^(?:час|мин|дн|ден|недел|месяц|раз|год|лет)")

        /** Точные замены: разговорное и сокращения. */
        private val SLANG = mapOf(
            "седня" to "сегодня", "сення" to "сегодня", "сегодна" to "сегодня", "щас" to "сейчас", "срду" to "среду", "часик" to "час", "часок" to "час",
            "часика" to "часа", "часиков" to "часов", "минутка" to "минута", "минутку" to "минуту", "минутки" to "минуты", "минуток" to "минут",
            "полчасика" to "полчаса", "получасик" to "полчаса", "понед" to "пн", "вторн" to "вт", "четв" to "чт", "пятн" to "пт", "субб" to "сб",
            "суб" to "сб", "воскр" to "вс", "вовторник" to "во вторник", "всреду" to "в среду", "впятницу" to "в пятницу", "всубботу" to "в субботу",
            "вчетверг" to "в четверг", "впонедельник" to "в понедельник", "ввоскресенье" to "в воскресенье", "обязат" to "обязательно",
        )
        private val WORDS = listOf(
            "сегодня", "завтра", "послезавтра", "понедельник", "понедельника", "понедельнику", "понедельникам", "вторник", "вторника",
            "вторнику", "вторникам", "четверг", "четверга", "четвергу", "четвергам", "пятница", "пятницу", "пятницы", "пятнице", "пятницам",
            "суббота", "субботу", "субботы", "субботе", "субботам", "воскресенье", "воскресенья", "воскресенью", "воскресеньям",
            "каждый", "каждую", "каждое", "ежедневно", "обязательно",
        )
        private val MONTHS = listOf("января", "февраля", "марта", "апреля", "августа", "сентября", "октября", "ноября", "декабря")

        /** Настоящие слова, которые от словарных отличаются одной буквой. */
        private val REAL = setOf(
            "завтрак", "четверо", "четверка", "четверги", "вторники", "пятницей", "субботой", "каждой", "каждым", "каждые", "каждого", "обязательна",
            "обязательны", "марка", "марту", "марте", "марты", "август", "августе", "августу",
        )

        /** Одна ошибка: лишняя, пропущенная, другая буква или две переставленные. */
        private fun oneSlip(a: String, b: String): Boolean {
            if (a == b || abs(a.length - b.length) > 1) return false
            val i = a.commonPrefixWith(b).length
            val x = a.substring(i)
            val y = b.substring(i)
            return x.drop(1) == y || y.drop(1) == x || x.drop(1) == y.drop(1) ||
                (x.length > 1 && y.length > 1 && x[0] == y[1] && x[1] == y[0] && x.drop(2) == y.drop(2))
        }
        private fun mend(w: String, vocabulary: List<String>): String? =
            if (w.length < 5 || w in REAL || w in vocabulary) null else vocabulary.find { it[0] == w[0] && oneSlip(w, it) }

        private val PARTS = Regex("\\p{L}+|\\d+|[^\\p{L}\\d]+")
        private val DIGITS = Regex("^\\d+$")
        private val TWO_DIGITS = Regex("^\\d\\d$")
        private val CLOCK_WORD = Regex("^(?:час|мин)")
        private val DOT = Regex("^\\.?\\s+$")
        private val PREPOSITION = setOf("в", "к", "до", "с", "на", "ч")

        fun of(src: String): Canon {
            val low = String(CharArray(src.length) { i ->
                val c = src[i].lowercaseChar()
                if (c == 'ё') 'е' else if (c.isWhitespace() || c == '\u00a0') ' ' else c
            })
            val parts = PARTS.findAll(low).toList()
            val words = parts.map { it.value }.toMutableList()
            val text = StringBuilder()
            val from = ArrayList<Int>()
            val to = ArrayList<Int>()
            fun emit(value: String, s: Int, e: Int, exact: Boolean = false) {
                for (i in value.indices) {
                    text.append(value[i])
                    from += if (exact) s + i else s
                    to += if (exact) s + i + 1 else e
                }
            }
            fun isWord(w: String?) = w != null && w[0].isLetter()
            fun digit(w: String?) = w != null && w[0] in '0'..'9'
            /** Слово через один пробел; через запятую числа не складываем. */
            fun next(i: Int): String? = if (words.getOrNull(i + 1)?.isBlank() == true && isWord(words.getOrNull(i + 2))) words[i + 2] else null

            var i = -1
            while (++i < parts.size) {
                val w = words[i]
                val s = parts[i].range.first
                val e = parts[i].range.last + 1
                val prev = words.getOrNull(i - 1).orEmpty()
                // «14;30» — промах мимо двоеточия
                if (w == ";" && DIGITS.matches(prev) && TWO_DIGITS.matches(words.getOrNull(i + 1).orEmpty())) { emit(":", s, e); continue }
                if (!isWord(w)) { emit(w, s, e, true); continue }
                // «в9», «9:00планерка», «5января»
                if (digit(prev.ifEmpty { null }) && w.length >= 4 && !CLOCK_WORD.containsMatchIn(w)) emit(" ", s, s)
                val after = next(i)
                fun join(value: String) {
                    emit(value, s, parts[i + 2].range.last + 1)
                    i += 2
                }

                if (w == "после" && after != null && (after == "завтра" || mend(after, listOf("завтра")) != null)) { join("послезавтра"); continue }
                if (w == "ноль" && (after == "ноль" || after in UNITS)) { join("0${UNITS[after] ?: 0}"); continue }
                if (w == "ноль") { emit("0", s, e); continue }
                val tens = TENS[w] ?: if (w == "сто") 100 else null
                if (tens != null) {
                    val unit = after?.let { UNITS[it] ?: (if (it in ONE) 1 else null) ?: if (tens == 100) TENS[it] ?: TEENS[it] else null }
                    val ord = if (after != null && tens < 40) ordinal(after) else null
                    if (unit != null) join("${tens + unit}") else if (ord != null && ord < 10) join("${tens + ord}°") else emit("$tens", s, e)
                    continue
                }
                val value = UNITS[w] ?: TEENS[w]
                    // «с десяти до часу»
                    ?: (if ((w == "часу" || w == "часа") && words.getOrNull(i - 2) == "до") 1 else null)
                    ?: (if (w in ONE && after != null && UNIT_WORD.containsMatchIn(after)) 1 else null)
                    ?: if ((w == "пару" || w == "пара") && after != null && UNIT_WORD.containsMatchIn(after)) 2 else null
                if (value != null) { emit("$value", s, e); continue }
                val nth = ordinal(w)
                if (nth != null) { emit("$nth°", s, e); continue }
                if (w == "след" && DOT.matches(words.getOrNull(i + 1).orEmpty())) {
                    emit("следующ", s, e)
                    // точка сокращения не должна мешать
                    words[i + 1] = words[i + 1].replace('.', ' ')
                    continue
                }
                val before = words.getOrNull(i - 2) ?: prev
                val fixed = SLANG[w] ?: mend(w, WORDS)
                    ?: if (digit(before.ifEmpty { null }) || before.startsWith("°") || text.getOrNull(text.length - 2) == '°') mend(w, MONTHS) else null
                if (fixed != null) emit(fixed, s, e) else emit(w, s, e, true)
                if (w in PREPOSITION && digit(words.getOrNull(i + 1))) emit(" ", e, e)
            }
            return Canon(text.toString(), from.toIntArray(), to.toIntArray(), src.length)
        }
    }
}
