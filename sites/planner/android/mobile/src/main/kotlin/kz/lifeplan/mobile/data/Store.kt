package kz.lifeplan.mobile.data

import androidx.room.withTransaction
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import kz.lifeplan.shared.AreaRef
import kz.lifeplan.shared.Dates
import kz.lifeplan.shared.Repeat
import kz.lifeplan.shared.TaskStatus
import kz.lifeplan.shared.Uuids
import java.time.Clock
import java.time.Duration
import java.time.Instant
import java.time.LocalDate

/** Правка одной записи: только изменённые поля. [derived] — вычисленные, а не заданные человеком: у новой записи они уступают настоящей правке. */
data class Op(val table: Table, val id: String, val patch: Map<String, JsonElement>, val derived: Set<String> = emptySet())

/** Слабое время: значения по умолчанию не должны стирать то, что человек задал на другом устройстве. */
const val WEAK_TIME = "1970-01-01T00:00:00.000Z"

/** Правила таймера общие с сайтом: `web/src/features/focus/timer.ts`. */
private const val MIN_SEC = 5
private const val MAX_SEC = 604_800L

private val SERVICE = setOf("id", "updated_at", "number")
private val COPIED = listOf("title", "importance", "area_id", "parent_id", "start_time", "duration_min", "remind_min", "repeat_rule", "notes", "place_id")

fun fields(vararg pairs: Pair<String, Any?>): Map<String, JsonElement> = pairs.associate { (k, v) -> k to jsonOf(v) }

private fun jsonOf(v: Any?): JsonElement = when (v) {
    null -> JsonNull
    is JsonElement -> v
    is Boolean -> JsonPrimitive(v)
    is Number -> JsonPrimitive(v)
    else -> JsonPrimitive(v.toString())
}

/** Возвращает всё, как было до правки. */
typealias Undo = suspend () -> Unit

/**
 * Данные телефона. Работает без сети: правка сразу видна на экране и в базе, а в очередь на отправку
 * попадают только изменённые поля со временем правки. Правила те же, что у сайта (`web/src/core/store.ts`).
 */
class Store(private val db: PlannerDb, private val clock: Clock, private val defaultAreas: () -> List<JsonObject> = { emptyList() }) {
    private val dao = db.dao()
    private val mutex = Mutex()
    private val _state = MutableStateFlow<Snapshot?>(null)
    val state: StateFlow<Snapshot?> = _state.asStateFlow()

    private val afterChange = mutableListOf<suspend (local: Boolean) -> Unit>()

    /** Напоминания, виджет, часы и синхронизация узнают о правках здесь. */
    fun onChange(fn: suspend (local: Boolean) -> Unit) { afterChange += fn }

    fun today(): LocalDate = LocalDate.now(clock)
    fun now(): Instant = clock.instant()

    suspend fun load(): Snapshot {
        _state.value?.let { return it }
        return mutex.withLock { loaded() }
    }

    private suspend fun loaded(): Snapshot = _state.value ?: withContext(Dispatchers.IO) {
        val rows = dao.records().mapNotNull { r -> Table.of(r.tbl)?.let { it to PlannerJson.parseToJsonElement(r.json).jsonObject } }
        var snap = Snapshot().with(rows)
        if (rows.isEmpty()) {
            // Типы по умолчанию не ставим в очередь: у них общие с сервером id, и правки сайта важнее.
            val areas = defaultAreas().map { Table.AREAS to it }
            dao.putRecords(areas.map { (t, j) -> row(t, j) })
            snap = snap.with(areas)
        }
        snap.also { _state.value = it }
    }

    private fun row(t: Table, j: JsonObject) = RecordRow("${t.key}:${j.str("id")}", t.key, j.str("id")!!, j.toString())

    private var lastStamp = 0L

    /** На сколько часы сервера впереди часов телефона, мс. Узнаёт синхронизация. */
    @Volatile var clockOffset = 0L

    /** Время правки, строго растущее: порядок полей не путается внутри одной миллисекунды. */
    private fun stamp(): String {
        lastStamp = maxOf(clock.millis() + clockOffset, lastStamp + 1)
        return Dates.stamp(Instant.ofEpochMilli(lastStamp))
    }

    suspend fun commit(ops: List<Op>): Undo {
        val undo = mutex.withLock { write(ops) }
        if (undo.isNotEmpty()) afterChange.forEach { it(true) }
        return { commit(undo) }
    }

    private suspend fun write(ops: List<Op>): List<Op> = withContext(Dispatchers.IO) {
        var snap = loaded()
        val at = stamp()
        val undo = ArrayDeque<Op>()
        val touched = linkedMapOf<Pair<Table, String>, MutableMap<String, String>>()
        for (op in ops) {
            val old = snap.raw(op.table, op.id)?.json
            val patch = op.patch.filterKeys { it != "id" && it != "number" }
            val next: JsonObject
            val times = touched[op.table to op.id] ?: mutableMapOf()
            if (old != null) {
                val changed = patch.filter { (k, v) -> (old[k] ?: JsonNull) != v }
                if (changed.isEmpty()) continue
                // Время правки всегда позже того, что она заменяет, даже если часы отстают.
                val time = old.str("updated_at")?.takeIf { it >= at && times.isEmpty() }?.let(::later) ?: at
                next = JsonObject(old + changed + ("updated_at" to JsonPrimitive(time)))
                changed.keys.forEach { times[it] = time }
                undo.addFirst(Op(op.table, op.id, changed.keys.associateWith { old[it] ?: JsonNull }))
            } else {
                val common = fields("deleted_at" to null, "is_test" to false, "created_at" to at, "updated_at" to at, "id" to op.id)
                next = JsonObject(common + defaults(op.table) + patch + fields("id" to op.id, "updated_at" to at))
                (next.keys - SERVICE).forEach { times[it] = if (it in patch && it !in op.derived) at else WEAK_TIME }
                undo.addFirst(Op(op.table, op.id, fields("deleted_at" to at)))
            }
            snap = snap.with(listOf(op.table to next))
            touched[op.table to op.id] = times
        }
        if (touched.isNotEmpty()) {
            db.withTransaction {
                dao.putDirty(touched.map { (k, times) ->
                    val (t, id) = k
                    val key = "${t.key}:$id"
                    val was = dao.dirty(key)?.times().orEmpty()
                    // Правка снимает отказ сервера: запись отправится снова.
                    DirtyRow(key, t.key, id, timesJson(was + times))
                })
                dao.putRecords(touched.keys.map { (t, id) -> row(t, snap.raw(t, id)!!.json) })
            }
            _state.value = snap
        }
        undo.toList()
    }

    private fun defaults(t: Table): Map<String, JsonElement> = when (t) {
        Table.TASKS -> fields(
            "title" to "", "importance" to "need", "area_id" to null, "horizon" to "day", "parent_id" to null, "date" to null, "start_time" to null,
            "duration_min" to null, "remind_min" to null, "repeat_rule" to null, "series_id" to null, "status" to "open", "done_at" to null,
            "moved_count" to 0, "notes" to "", "place_id" to null, "sort" to 0,
        )
        Table.COMMENTS -> fields("body" to "", "rating" to null)
        Table.TIME_LOGS -> fields("duration_sec" to null, "source" to "phone")
        Table.AREAS -> fields("color" to "blue", "icon" to "circle", "sort" to 0)
        else -> emptyMap()
    }

    // ---------- действия с задачами ----------

    suspend fun createTask(patch: Map<String, JsonElement>, id: String = Uuids.random()): Pair<String, Undo> =
        id to commit(listOf(Op(Table.TASKS, id, patch)))

    suspend fun updateTask(id: String, patch: Map<String, JsonElement>): Undo {
        val old = load().task(id)
        val date = (patch["date"] as? JsonPrimitive)?.takeIf { it != JsonNull }?.content?.let(Dates::parseDay)
        val later = old != null && old.isOpen && old.date != null && date != null && date > old.date
        val extra = if (later && "moved_count" !in patch) fields("moved_count" to old.movedCount + 1) else emptyMap()
        val ops = mutableListOf(Op(Table.TASKS, id, patch + extra))
        // Задачу вернули в работу и поправили: убранная следующая запись повторяет те же правки, если её саму не меняли.
        val mine = load().raw(Table.TASKS, id)
        val next = if (old?.repeatRule != null) load().raw(Table.TASKS, Uuids.nextOccurrence(id)) else null
        if (mine != null && next?.deleted == true) {
            val same = COPIED.filter { it in patch && (next.json[it] ?: JsonNull) == (mine.json[it] ?: JsonNull) }
            if (same.isNotEmpty()) ops += Op(Table.TASKS, Uuids.nextOccurrence(id), patch.filterKeys { it in same })
        }
        return commit(ops)
    }

    suspend fun moveTask(id: String, to: LocalDate) = updateTask(id, fields("date" to to))

    /** Отметить сделанной или пропущенной; повторяющаяся задача сразу получает следующую запись. */
    suspend fun finishTask(id: String, status: TaskStatus = TaskStatus.DONE, at: Instant = now()): Undo {
        val snap = load()
        val task = snap.task(id) ?: return {}
        if (task.status == status) return {}
        val ops = mutableListOf(
            Op(Table.TASKS, id, fields("status" to status.name.lowercase(), "done_at" to if (status == TaskStatus.DONE) Dates.stamp(at) else null)),
        )
        ops += stopOps(snap) { it.taskId == id }
        if (task.isOpen) nextOccurrence(snap, task)?.let { ops += it }
        return commit(ops)
    }

    private fun nextOccurrence(snap: Snapshot, task: Task): Op? {
        val date = task.date ?: return null
        val next = Repeat.parse(task.repeatRule)?.next(date, maxOf(date, today())) ?: return null
        val id = Uuids.nextOccurrence(task.id)
        val existing = snap.raw(Table.TASKS, id)
        // Возвращаем убранную запись, а не создаём заново: в ней могли быть правки с другого устройства.
        if (existing != null) return if (existing.deleted) Op(Table.TASKS, id, fields("deleted_at" to null, "status" to "open", "done_at" to null, "date" to next)) else null
        val copy = snap.raw(Table.TASKS, task.id)!!.json - setOf("id", "created_at", "updated_at", "number")
        return Op(
            Table.TASKS, id,
            copy + fields("date" to next, "status" to "open", "done_at" to null, "moved_count" to 0, "deleted_at" to null, "series_id" to (task.seriesId ?: task.id)),
            // Настоящее время только у deleted_at: иначе повтор, который отменили на другом устройстве, оборвался бы.
            derived = copy.keys + "series_id" - "deleted_at",
        )
    }

    /** Вернуть в работу; нетронутая следующая запись повтора убирается, изменённая остаётся. */
    suspend fun reopenTask(id: String): Undo {
        val snap = load()
        val ops = mutableListOf(Op(Table.TASKS, id, fields("status" to "open", "done_at" to null)))
        val mine = snap.raw(Table.TASKS, id)?.json.orEmpty()
        fun untouched(next: Task) = next.movedCount == 0 && snap.raw(Table.TASKS, next.id)!!.json.let { n -> COPIED.all { (n[it] ?: JsonNull) == (mine[it] ?: JsonNull) } }
        snap.task(Uuids.nextOccurrence(id))?.takeIf { it.isOpen && untouched(it) }?.let { ops += Op(Table.TASKS, it.id, fields("deleted_at" to Dates.stamp(now()))) }
        return commit(ops)
    }

    suspend fun toggleTask(id: String): Undo = if (load().task(id)?.isOpen == true) finishTask(id) else reopenTask(id)

    suspend fun removeTask(id: String): Undo = commit(listOf(Op(Table.TASKS, id, fields("deleted_at" to Dates.stamp(now())))))

    suspend fun addComment(taskId: String, body: String, rating: Int? = null): Undo {
        val test = load().task(taskId)?.isTest ?: false
        return commit(listOf(Op(Table.COMMENTS, Uuids.random(), fields("task_id" to taskId, "body" to body.trim(), "rating" to rating, "is_test" to test))))
    }

    /** Заметки дописываем в конец, чтобы не стереть набранное на сайте. */
    suspend fun appendNote(taskId: String, text: String): Undo {
        val notes = load().task(taskId)?.notes?.trimEnd().orEmpty()
        return updateTask(taskId, fields("notes" to if (notes.isEmpty()) text else "$notes\n$text"))
    }

    // ---------- таймер ----------

    /** Забытый таймер (больше 12 часов) сами не закрываем: сколько заняло на самом деле, знает только человек. */
    private fun stopOps(snap: Snapshot, match: (TimeLog) -> Boolean = { true }): List<Op> = snap.timeLogs.filter { it.durationSec == null && match(it) }.mapNotNull { log ->
        val sec = Dates.parseStamp(log.startedAt)?.let { between(it, now()) } ?: 0
        when {
            sec > Snapshot.FORGOTTEN_SEC -> null
            // Случайное касание в учёт не идёт.
            sec < MIN_SEC -> Op(Table.TIME_LOGS, log.id, fields("deleted_at" to Dates.stamp(now())))
            else -> Op(Table.TIME_LOGS, log.id, fields("duration_sec" to sec))
        }
    }

    private fun between(from: Instant, to: Instant) = Duration.between(from, to).seconds.coerceIn(0, MAX_SEC)

    /**
     * Что закрыть после обмена. Два таймера сразу бывают, если оба устройства были без сети: остаётся запущенный последним,
     * прежний кончается там, где начался следующий. Задачу закончили в другом месте — таймер кончается вместе с ней.
     * Итог одинаков на любом устройстве.
     */
    suspend fun settleTimers() {
        val snap = load()
        val open = snap.timeLogs.filter { it.durationSec == null }.mapNotNull { l -> Dates.parseStamp(l.startedAt)?.let { l to it } }
            .sortedWith(compareBy({ it.second }, { it.first.id }))
        val ops = open.mapIndexedNotNull { i, (log, from) ->
            val task = snap.raw(Table.TASKS, log.taskId)?.json
            val end = when {
                task == null -> null
                task.str("deleted_at") != null -> task.str("deleted_at")
                task.str("status") != "open" -> task.str("done_at") ?: task.str("updated_at")
                else -> null
            }
            val sec = listOfNotNull(open.getOrNull(i + 1)?.second, Dates.parseStamp(end)).minOfOrNull { between(from, it) }
            if (sec == null || sec > Snapshot.FORGOTTEN_SEC) null else Op(Table.TIME_LOGS, log.id, fields("duration_sec" to sec))
        }
        if (ops.isNotEmpty()) commit(ops)
    }

    /** Одновременно идёт один таймер: запуск нового закрывает прежний. */
    suspend fun startTimer(taskId: String): Undo {
        val snap = load()
        val ops = stopOps(snap)
        val start = Op(
            Table.TIME_LOGS, Uuids.random(),
            fields("task_id" to taskId, "started_at" to Dates.stamp(now()), "duration_sec" to null, "source" to "phone", "is_test" to (snap.task(taskId)?.isTest ?: false)),
        )
        return commit(ops + start)
    }

    suspend fun stopTimer(): Undo = commit(stopOps(load()))

    // ---------- синхронизация ----------

    class Outgoing(val sent: List<DirtyRow>, val changes: JsonObject)
    data class Rejected(val table: String, val id: String, val code: String, val message: String)

    /** Группирует неотправленные поля по времени правки: у каждого поля остаётся своё время. */
    suspend fun outgoing(limit: Int = 200): Outgoing = mutex.withLock {
        val snap = loaded()
        val server = clock.millis() + clockOffset
        // Правка «из будущего» при каждом повторе получала бы новое время сервера и затирала чужие более свежие.
        val ahead = Dates.stamp(Instant.ofEpochMilli(server + 1000))
        val dirty = dao.dirty(limit).map { d ->
            val times = d.times()
            if (times.values.none { it > ahead }) return@map d
            d.copy(fields = timesJson(times.mapValues { (_, at) -> if (at > ahead) Dates.stamp(Instant.ofEpochMilli(server)) else at })).also { dao.putDirty(listOf(it)) }
        }
        val changes = linkedMapOf<String, MutableList<JsonObject>>()
        for (d in dirty) {
            val value = Table.of(d.tbl)?.let { snap.raw(it, d.id) }?.json ?: continue
            d.times().entries.groupBy({ it.value }, { it.key }).toSortedMap().forEach { (at, names) ->
                changes.getOrPut(d.tbl) { mutableListOf() } += JsonObject(fields("id" to d.id, "updated_at" to at) + names.associateWith { value[it] ?: JsonNull })
            }
        }
        Outgoing(dirty, JsonObject(changes.mapValues { JsonArray(it.value) }))
    }

    private fun DirtyRow.times(): Map<String, String> = PlannerJson.parseToJsonElement(fields).jsonObject.mapValues { (it.value as JsonPrimitive).content }
    private fun timesJson(times: Map<String, String>) = JsonObject(times.mapValues { JsonPrimitive(it.value) }).toString()
    private fun allFields(json: JsonObject, at: String) = (json.keys - SERVICE).associateWith { at }
    private fun later(at: String) = Dates.stamp((Dates.parseStamp(at) ?: now()).plusMillis(1))

    /** Очередь, записи из ответа и новый курсор сохраняются одной транзакцией. Поля, изменённые во время запроса, не трогаем. */
    suspend fun applyRemote(sent: List<DirtyRow>, changes: JsonObject, cursor: Long, rejected: List<Rejected> = emptyList()) {
        val changed = mutex.withLock {
            withContext(Dispatchers.IO) {
                val snap = loaded()
                val merged = mutableListOf<Pair<Table, JsonObject>>()
                db.withTransaction {
                    clearSent(snap, sent, rejected.associateBy { "${it.table}:${it.id}" })
                    // Сервер восстановили из старой копии: отправляем ему всё, что есть здесь.
                    if (cursor < (dao.meta("cursor")?.toLongOrNull() ?: 0)) queueEverything()
                    for ((key, rows) in changes) {
                        val table = Table.of(key) ?: continue
                        for (r in rows as? JsonArray ?: continue) {
                            val remote = r.jsonObject
                            val id = remote.str("id") ?: continue
                            merged += table to merge(snap.raw(table, id)?.json, remote, dao.dirty("${table.key}:$id")?.times().orEmpty())
                        }
                    }
                    dao.putRecords(merged.map { (t, j) -> row(t, j) })
                    dao.putMeta(MetaRow("cursor", cursor.toString()))
                }
                if (merged.isNotEmpty()) _state.value = snap.with(merged)
                merged.isNotEmpty()
            }
        }
        if (changed) afterChange.forEach { it(false) }
    }

    private fun merge(mine: JsonObject?, remote: JsonObject, pending: Map<String, String>): JsonObject {
        if (mine == null) return remote
        // Время создания у записи одно на всех, его хранит сервер.
        val kept = pending.filterKeys { it != "created_at" }
        val at = (kept.values + listOfNotNull(remote.str("updated_at"))).maxOrNull()
        return JsonObject(mine + remote + kept.keys.associateWith { mine[it] ?: JsonNull } + if (at != null) mapOf("updated_at" to JsonPrimitive(at)) else emptyMap())
    }

    private suspend fun clearSent(snap: Snapshot, sent: List<DirtyRow>, refused: Map<String, Rejected>) {
        for (row in sent) {
            val now = dao.dirty(row.key) ?: continue
            val was = row.times()
            val left = now.times().filter { (f, at) -> was[f] != at }
            val no = refused[row.key]
            val json = Table.of(row.tbl)?.let { snap.raw(it, row.id) }?.json
            when {
                // Записи на сервере нет: отправим целиком. Остальное человек сейчас не менял, поэтому время у него слабое.
                no?.code == "missing" && !row.full && json != null -> dao.putDirty(listOf(now.copy(fields = timesJson(allFields(json, WEAK_TIME) + now.times()), full = true)))
                no != null -> if (left.isEmpty()) dao.putDirty(listOf(now.copy(held = no.message.ifBlank { no.code })))
                left.isEmpty() -> dao.deleteDirty(row.key)
                else -> dao.putDirty(listOf(now.copy(fields = timesJson(left), full = false)))
            }
        }
    }

    private suspend fun queueEverything() {
        val queued = dao.allDirty().associateBy { it.key }
        dao.putDirty(dao.records().map { r ->
            val json = PlannerJson.parseToJsonElement(r.json).jsonObject
            val d = queued[r.key] ?: DirtyRow(r.key, r.tbl, r.id, "{}")
            d.copy(fields = timesJson(allFields(json, json.str("updated_at") ?: WEAK_TIME) + d.times()))
        })
    }

    suspend fun cursor(): Long = dao.meta("cursor")?.toLongOrNull() ?: 0
    suspend fun pending(): Int = dao.dirtyCount()
    /** Записи, которые сервер не принял: ждут, пока их поправят. */
    suspend fun held(): Int = dao.heldCount()

    /** Стирает всё на телефоне: при входе под другим пользователем. */
    suspend fun clear() {
        mutex.withLock {
            db.withTransaction { dao.clearRecords(); dao.clearDirty(); dao.clearMeta() }
            _state.value = null
            loaded()
        }
        afterChange.forEach { it(false) }
    }

    suspend fun areaRefs(): List<AreaRef> = load().areas.map { AreaRef(it.id, it.name) }
    suspend fun awaitLoaded(): Snapshot = state.filterNotNull().first()
}
