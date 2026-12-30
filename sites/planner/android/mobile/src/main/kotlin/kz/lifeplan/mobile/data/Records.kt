package kz.lifeplan.mobile.data

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.jsonPrimitive
import kz.lifeplan.shared.Dates
import kz.lifeplan.shared.Horizon
import kz.lifeplan.shared.Importance
import kz.lifeplan.shared.TaskStatus
import java.time.Duration
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId

/** Незнакомые поля и значения не ломают приложение: сервер и сайт могут обновиться раньше телефона. */
val PlannerJson = Json {
    ignoreUnknownKeys = true
    coerceInputValues = true
    explicitNulls = true
}

/** Таблицы контракта. Имена совпадают с полем `changes` в `/sync`. */
enum class Table(val key: String) {
    AREAS("areas"), TASKS("tasks"), COMMENTS("task_comments"), TIME_LOGS("time_logs"), PLACES("places"),
    VISITS("visits"), REVIEWS("reviews"), TEMPLATES("templates"), SETTINGS("settings"),
    ;

    companion object {
        fun of(key: String) = entries.find { it.key == key }
    }
}

@Serializable
data class Task(
    val id: String,
    val number: Int? = null,
    val title: String = "",
    val importance: Importance = Importance.NEED,
    @SerialName("area_id") val areaId: String? = null,
    val horizon: Horizon = Horizon.DAY,
    @SerialName("parent_id") val parentId: String? = null,
    @SerialName("date") val dateText: String? = null,
    @SerialName("start_time") val startText: String? = null,
    @SerialName("duration_min") val durationMin: Int? = null,
    @SerialName("remind_min") val remindMin: Int? = null,
    @SerialName("repeat_rule") val repeatRule: String? = null,
    @SerialName("series_id") val seriesId: String? = null,
    val status: TaskStatus = TaskStatus.OPEN,
    @SerialName("done_at") val doneAt: String? = null,
    @SerialName("moved_count") val movedCount: Int = 0,
    val notes: String = "",
    @SerialName("place_id") val placeId: String? = null,
    val sort: Double = 0.0,
    @SerialName("created_at") val createdAt: String = "",
    @SerialName("is_test") val isTest: Boolean = false,
) {
    val date by lazy(LazyThreadSafetyMode.PUBLICATION) { Dates.parseDay(dateText) }
    val startTime by lazy(LazyThreadSafetyMode.PUBLICATION) { Dates.parseTime(startText) }
    val isOpen get() = status == TaskStatus.OPEN
}

@Serializable
data class Area(val id: String, val name: String = "", val color: String = "blue", val icon: String = "circle", val sort: Double = 0.0)

@Serializable
data class Place(val id: String, val name: String = "")

@Serializable
data class Comment(
    val id: String,
    @SerialName("task_id") val taskId: String = "",
    val body: String = "",
    val rating: Int? = null,
    @SerialName("created_at") val createdAt: String = "",
)

@Serializable
data class TimeLog(
    val id: String,
    @SerialName("task_id") val taskId: String = "",
    @SerialName("started_at") val startedAt: String = "",
    @SerialName("duration_sec") val durationSec: Int? = null,
)

@Serializable
data class Template(val id: String, val name: String = "", val payload: JsonElement = JsonNull, @SerialName("use_count") val useCount: Int = 0)

@Serializable
data class Setting(val id: String, val key: String = "", val value: JsonElement = JsonNull)

private val AWAKE = 7 * 60 to 23 * 60

/** Запись целиком, вместе с полями, которых телефон не знает. Типизированный вид строится один раз по требованию. */
class Rec(val json: JsonObject) {
    val deleted = (json["deleted_at"] ?: JsonNull) != JsonNull
    private var typed: Any? = null

    @Suppress("UNCHECKED_CAST")
    fun <T : Any> read(decode: (JsonObject) -> T): T = (typed as T?) ?: decode(json).also { typed = it }
}

fun JsonObject.str(key: String): String? = this[key]?.jsonPrimitive?.contentOrNull

/** Неизменяемый снимок всех записей. */
class Snapshot(private val tables: Map<Table, Map<String, Rec>> = emptyMap()) {
    private inline fun <reified T : Any> live(t: Table): List<T> =
        tables[t].orEmpty().values.filter { !it.deleted }.map { r -> r.read { PlannerJson.decodeFromJsonElement<T>(it) } }

    val tasks: List<Task> by lazy { live(Table.TASKS) }
    val areas: List<Area> by lazy { live<Area>(Table.AREAS).sortedBy { it.sort } }
    val places: List<Place> by lazy { live(Table.PLACES) }
    val comments: List<Comment> by lazy { live(Table.COMMENTS) }
    val timeLogs: List<TimeLog> by lazy { live(Table.TIME_LOGS) }
    val templates: List<Template> by lazy { live(Table.TEMPLATES) }
    val settings: List<Setting> by lazy { live(Table.SETTINGS) }

    /** Часы бодрствования из общей настройки: по ним рисуется дуга дня. Минуты от полуночи. */
    val awake: Pair<Int, Int> by lazy {
        val hours = (settings.find { it.key == "day_hours" }?.value as? JsonObject)?.get("awake") as? JsonObject
        fun minute(key: String) = runCatching { LocalTime.parse((hours!![key] as JsonPrimitive).content).toSecondOfDay() / 60 }.getOrNull()
        val start = minute("start") ?: AWAKE.first
        // Отбой после полуночи: дуга кончается вместе с сутками.
        val end = (minute("end") ?: AWAKE.second).let { if (it <= start) 24 * 60 else it }
        start to end
    }

    private val areaById by lazy { areas.associateBy { it.id } }
    private val taskById by lazy { tasks.associateBy { it.id } }
    private val placeById by lazy { places.associateBy { it.id } }

    fun raw(t: Table, id: String): Rec? = tables[t]?.get(id)
    fun area(id: String?): Area? = id?.let { areaById[it] }
    fun task(id: String?): Task? = id?.let { taskById[it] }
    fun place(id: String?): Place? = id?.let { placeById[it] }
    /** Запущенный последним: рядом может лежать забытый. */
    val runningTimer: TimeLog? by lazy { timeLogs.filter { it.durationSec == null }.maxByOrNull { it.startedAt } }

    /** Таймер, который и правда идёт: открытый больше 12 часов забыли выключить, о нём спросит сайт. */
    fun running(now: LocalDateTime, zone: ZoneId = ZoneId.systemDefault()): TimeLog? =
        runningTimer?.takeIf { l -> Dates.parseStamp(l.startedAt)?.let { Duration.between(it, now.atZone(zone).toInstant()).seconds <= FORGOTTEN_SEC } == true }

    /** Минуты по time_logs; null — время не записано, приравнивать к плану нельзя. */
    fun spentMin(taskId: String): Int? =
        timeLogs.filter { it.taskId == taskId && it.durationSec != null }.ifEmpty { null }?.let { l -> Math.round(l.sumOf { it.durationSec!! } / 60f) }

    fun with(changes: List<Pair<Table, JsonObject>>): Snapshot {
        val next = tables.toMutableMap()
        for ((t, rows) in changes.groupBy({ it.first }, { it.second })) {
            next[t] = next[t].orEmpty() + rows.associate { it.str("id")!! to Rec(it) }
        }
        return Snapshot(next)
    }

    companion object { const val FORGOTTEN_SEC = 12 * 3600L }
}
