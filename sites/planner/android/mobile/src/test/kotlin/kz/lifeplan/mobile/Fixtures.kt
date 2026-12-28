package kz.lifeplan.mobile

import android.app.Application
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import kotlinx.serialization.json.JsonObject
import kz.lifeplan.mobile.data.PlannerDb
import kz.lifeplan.mobile.data.Store
import kz.lifeplan.mobile.data.fields
import kz.lifeplan.shared.Uuids
import java.time.Clock
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId

/** Часы, которые переводит тест. Понедельник, 28 декабря 2026. */
class TestClock(var at: LocalDateTime = LocalDateTime.of(2026, 12, 28, 10, 0), private val zone: ZoneId = ZONE) : Clock() {
    override fun getZone() = zone
    override fun withZone(zone: ZoneId) = TestClock(at, zone)
    override fun instant(): Instant = at.atZone(zone).toInstant()
}

val ZONE: ZoneId = ZoneId.of("Asia/Qyzylorda")
val TODAY = java.time.LocalDate.of(2026, 12, 28)!!

fun memoryDb(): PlannerDb =
    Room.inMemoryDatabaseBuilder(ApplicationProvider.getApplicationContext<Application>(), PlannerDb::class.java).allowMainThreadQueries().build()

fun testAreas(): List<JsonObject> = listOf(
    Triple("sport", "Спорт", "coral" to "dumbbell"), Triple("knowledge", "Знание", "blue" to "book-open"), Triple("skill", "Навык", "violet" to "wrench"),
    Triple("work", "Работа", "teal" to "briefcase"), Triple("people", "Люди", "pink" to "users"),
).mapIndexed { i, (key, name, look) ->
    JsonObject(fields("id" to Uuids.area(key), "name" to name, "color" to look.first, "icon" to look.second, "sort" to i, "deleted_at" to null))
}

fun testStore(clock: Clock = TestClock(), db: PlannerDb = memoryDb()) = Store(db, clock, ::testAreas)
