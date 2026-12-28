package kz.lifeplan.shared

import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDate

class RepeatTest {
    @Test fun `общие примеры с сайтом`() {
        for (case in ContractCases.load("repeat-cases.json")) {
            fun s(k: String) = case.getValue(k).jsonPrimitive.contentOrNull
            val next = Repeat.parse(s("rule"))?.next(LocalDate.parse(s("date")), LocalDate.parse(s("after")))
            assertEquals(case.toString(), s("next"), next?.toString())
        }
    }

    @Test fun `правило словами и обратно`() {
        fun words(r: String) = Repeat.parse(r)!!.describe()
        assertEquals("по вт и чт", words("FREQ=WEEKLY;BYDAY=TH,TU"))
        assertEquals("по будням", words("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR"))
        assertEquals("раз в 2 недели, сб", words("FREQ=WEEKLY;INTERVAL=2;BYDAY=SA"))
        assertEquals("каждый год, 5 мая", words("FREQ=YEARLY;BYMONTH=5;BYMONTHDAY=5"))
        assertEquals("FREQ=WEEKLY;BYDAY=TU;UNTIL=20270301", Repeat.parse("FREQ=WEEKLY;BYDAY=TU;UNTIL=20270301")!!.format())
    }

    @Test fun `uuid v5 совпадает с эталоном RFC`() {
        assertEquals("2ed6657d-e927-568b-95e1-2665a8aea6a2", Uuids.v5("www.example.com", "6ba7b810-9dad-11d1-80b4-00c04fd430c8"))
    }
}
