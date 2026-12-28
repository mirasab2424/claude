package kz.lifeplan.shared

import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime

class QuickParserTest {
    private val now = LocalDateTime.of(2026, 12, 28, 10, 0)
    private val areas = listOf(AreaRef("s", "Спорт"), AreaRef("k", "Знание"), AreaRef("n", "Навык"))

    @Test fun `общие примеры с сайтом`() {
        val cases = ContractCases.load("quick-entry.json")
        assertTrue(cases.size > 100)
        check(cases.map { it to LocalDateTime.parse(it.getValue("now").jsonPrimitive.content) })
    }

    @Test fun `как люди пишут и диктуют`() {
        val live = ContractCases.read("quick-entry-live.json").jsonObject
        val at = LocalDateTime.parse(live.getValue("now").jsonPrimitive.content)
        val cases = live.getValue("cases").jsonArray.map { it.jsonObject }
        assertTrue(cases.size > 600)
        check(cases.map { it to at })
    }

    private fun check(cases: List<Pair<JsonObject, LocalDateTime>>) {
        val wrong = mutableListOf<String>()
        for ((case, at) in cases) {
            val text = case.getValue("text").jsonPrimitive.content
            val got = QuickParser.parse(text, at, areas)
            for ((key, want) in case.getValue("expect").jsonObject) {
                val actual: Any? = when (key) {
                    "title" -> got.title
                    "date" -> got.date?.toString()
                    "start_time" -> got.startTime?.let(Dates::time)
                    "duration_min" -> got.durationMin?.toString()
                    "importance" -> got.importance.name.lowercase()
                    "horizon" -> got.horizon.name.lowercase()
                    "area" -> got.newArea ?: areas.find { it.id == got.areaId }?.name
                    "repeat_rule" -> got.repeatRule
                    "notes" -> got.notes
                    "place" -> got.place
                    "deadline" -> got.deadline
                    else -> error("Неизвестное поле $key")
                }
                val expected: Any? = want.jsonPrimitive.booleanOrNull ?: want.jsonPrimitive.contentOrNull
                if (actual != expected) wrong += "«$text» $key: ждали $expected, получили $actual"
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    @Test fun `снятая подсказка возвращается в название`() {
        assertEquals("Фильм завтра", QuickParser.parse("фильм завтра", now, ignore = listOf("завтра")).title)
        assertEquals(listOf("завтра", "в 18"), QuickParser.parse("завтра в 18 зал", now).tokens.map { it.text })
    }

    @Test fun `черновое чтение строки`() {
        assertEquals("завтра в 18 30", Canon.of("Завтар в восемнадцать тридцать").text)
        assertEquals("25° января", Canon.of("двадцать пятого янвря").text)
        assertEquals("послезавтра в 9", Canon.of("после завтра в9").text)
        val real = "завтрак четверо четверть марка марту субботник после завтрака пятно"
        assertEquals(real, Canon.of(real).text)
        val src = "Созвон в восемнадцать тридцать"
        val canon = Canon.of(src)
        val at = canon.text.indexOf("18 30")
        val (start, end) = canon.raw(at, at + 5)
        assertEquals("восемнадцать тридцать", src.substring(start, end))
        assertEquals("Кино завтро", QuickParser.parse("кино завтро", now, ignore = listOf("завтро")).title)
    }

    @Test fun `открытый на экране день`() {
        val friday = LocalDate.of(2027, 1, 1)
        assertEquals(friday, QuickParser.parse("кино", now, day = friday).date)
        assertEquals(friday, QuickParser.parse("кино в 19:00", now, day = friday).date)
        assertEquals(LocalTime.of(19, 0), QuickParser.parse("кино в 19:00", now, day = friday).startTime)
    }

    @Test fun `любой мусор не роняет разбор`() {
        val pieces = listOf("завтра", "в", "31", "25:99", "!!", "|", "//", "#", "@", "каждый", "до", "пн", "", "«", "\"", "0", "через", "99.99", "число", "час", "😀", "\n")
        val random = java.util.Random(7)
        repeat(3000) {
            val text = List(random.nextInt(8)) { pieces[random.nextInt(pieces.size)] }.joinToString(if (random.nextBoolean()) " " else "")
            QuickParser.parse(text, now, areas)
        }
    }
}
