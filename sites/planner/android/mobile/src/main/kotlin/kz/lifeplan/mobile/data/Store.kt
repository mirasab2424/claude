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

/** Правка одной записи: только изменённые поля. */
data class Op(val table: Table, val id: String, val patch: Map<String, JsonElement>)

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

    /** Время правки, строго растущее: порядок полей не путается внутри одной миллисекунды. */
    private fun stamp(): String {
        lastStamp = maxOf(clock.millis(), lastStamp + 1)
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
        val touched = linkedMapOf<Pair<Table, String>, MutableSet<String>>()
        for (op in ops) {
            val old = snap.raw(op.table, op.id)?.json
            val patch = op.patch.filterKeys { it != "id" && it != "number" }
            val next: JsonObject
            val names: Set<String>
            if (old != null) {
                val changed = patch.filter { (k, v) -> (old[k] ?: JsonNull) != v }
                if (changed.isEmpty()) continue
                next = JsonObject(old + changed + ("updated_at" to JsonPrimitive(at)))
                names = changed.keys
                undo.addFirst(Op(op.table, op.id, changed.keys.associateWith { old[it] ?: JsonNull }))
            } else {
                val common = fields("deleted_at" to null, "is_test" to false, "created_at" to at, "updated_at" to at, "id" to op.id)
                next = JsonObject(common + defaults(op.table) + patch + fields("id" to op.id, "updated_at" to at))
                names = next.keys - setOf("id", "updated_at", "number")
                undo.addFirst(Op(op.table, op.id, fields("deleted_at" to at)))
            }
            snap = snap.with(listOf(op.table to next))
            touched.getOrPut(op.table to op.id) { mutableSetOf() } += names
        }
        if (touched.isNotEmpty()) {
            db.withTransaction {
                dao.putDirty(touched.map { (k, names) ->
                    val (t, id) = k
                    val key = "${t.key}:$id"
                    val was = dao.dirty(key)?.let { PlannerJson.parseToJsonElement(it.fields).jsonObject }.orEmpty()
                    DirtyRow(key, t.key, id, JsonObject(was + names.associateWith { JsonPrimitive(at) }).toString())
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
        return commit(listOf(Op(Table.TASKS, id, patch + extra)))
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
        snap.timeLogs.filter { it.taskId == id && it.durationSec == null }.forEach { ops += stopOp(it) }
        if (task.isOpen) nextOccurrence(snap, task)?.let { ops += it }
        return commit(ops)
    }

    private fun nextOccurrence(snap: Snapshot, task: Task): Op? {
        val date = task.date ?: return null
        val next = Repeat.parse(task.repeatRule)?.next(date, maxOf(date, today())) ?: return null
        val id = Uuids.nextOccurrence(task.id)
        val existing = snap.raw(Table.TASKS, id)
        if (existing != null && !existing.deleted) return null
        val copy = snap.raw(Table.TASKS, task.id)!!.json - setOf("id", "created_at", "updated_at", "number")
        return Op(
            Table.TASKS, id,
            copy + fields("date" to next, "status" to "open", "done_at" to null, "moved_count" to 0, "deleted_at" to null, "series_id" to (task.seriesId ?: task.id)),
        )
    }

    /** Вернуть в работу; нетронутая следующая запись повтора убирается. */
    suspend fun reopenTask(id: String): Undo {
        val snap = load()
        val ops = mutableListOf(Op(Table.TASKS, id, fields("status" to "open", "done_at" to null)))
        snap.task(Uuids.nextOccurrence(id))?.takeIf { it.isOpen }?.let { ops += Op(Table.TASKS, it.id, fields("deleted_at" to Dates.stamp(now()))) }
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

    private fun stopOp(log: TimeLog): Op {
        val sec = Dates.parseStamp(log.startedAt)?.let { Duration.between(it, now()).seconds } ?: 0
        return Op(Table.TIME_LOGS, log.id, fields("duration_sec" to sec.coerceIn(0, 604_800)))
    }

    /** Одновременно идёт один таймер: запуск нового закрывает прежний. */
    suspend fun startTimer(taskId: String): Undo {
        val snap = load()
        val ops = snap.timeLogs.filter { it.durationSec == null }.map { stopOp(it) }
        val start = Op(
            Table.TIME_LOGS, Uuids.random(),
            fields("task_id" to taskId, "started_at" to Dates.stamp(now()), "duration_sec" to null, "source" to "phone", "is_test" to (snap.task(taskId)?.isTest ?: false)),
        )
        return commit(ops + start)
    }

    suspend fun stopTimer(): Undo = commit(load().timeLogs.filter { it.durationSec == null }.map { stopOp(it) })

    // ---------- синхронизация ----------

    class Outgoing(val sent: List<DirtyRow>, val changes: JsonObject)

    /** Группирует неотправленные поля по времени правки: у каждого поля остаётся своё время. */
    suspend fun outgoing(limit: Int = 200): Outgoing = mutex.withLock {
        val snap = loaded()
        val dirty = dao.dirty(limit)
        val changes = linkedMapOf<String, MutableList<JsonObject>>()
        for (d in dirty) {
            val value = Table.of(d.tbl)?.let { snap.raw(it, d.id) }?.json ?: continue
            PlannerJson.parseToJsonElement(d.fields).jsonObject.entries
                .groupBy({ (it.value as JsonPrimitive).content }, { it.key }).toSortedMap()
                .forEach { (at, names) ->
                    changes.getOrPut(d.tbl) { mutableListOf() } +=
                        JsonObject(fields("id" to d.id, "updated_at" to at) + names.associateWith { value[it] ?: JsonNull })
                }
        }
        Outgoing(dirty, JsonObject(changes.mapValues { JsonArray(it.value) }))
    }

    /** Снимает отправленное с очереди и кладёт ответ, не трогая поля, изменённые во время запроса. */
    suspend fun applyRemote(sent: List<DirtyRow>, changes: JsonObject, cursor: Long) {
        val changed = mutex.withLock {
            withContext(Dispatchers.IO) {
                val snap = loaded()
                val merged = mutableListOf<Pair<Table, JsonObject>>()
                db.withTransaction {
                    for (row in sent) {
                        val now = dao.dirty(row.key) ?: continue
                        val was = PlannerJson.parseToJsonElement(row.fields).jsonObject
                        val left = PlannerJson.parseToJsonElement(now.fields).jsonObject.filter { (f, at) -> was[f] != at }
                        if (left.isEmpty()) dao.deleteDirty(row.key) else dao.putDirty(listOf(now.copy(fields = JsonObject(left).toString())))
                    }
                    for ((key, rows) in changes) {
                        val table = Table.of(key) ?: continue
                        for (r in rows as? JsonArray ?: continue) {
                            val remote = r.jsonObject
                            val id = remote.str("id") ?: continue
                            val mine = snap.raw(table, id)?.json
                            val pending = dao.dirty("${table.key}:$id")?.let { PlannerJson.parseToJsonElement(it.fields).jsonObject.keys }.orEmpty()
                            merged += table to JsonObject(mine.orEmpty() + remote + pending.mapNotNull { f -> mine?.get(f)?.let { f to it } })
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

    suspend fun cursor(): Long = dao.meta("cursor")?.toLongOrNull() ?: 0
    suspend fun pending(): Int = dao.dirtyCount()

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
