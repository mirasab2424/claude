package kz.lifeplan.mobile.watch

import kz.lifeplan.mobile.data.Capture
import kz.lifeplan.mobile.data.Op
import kz.lifeplan.mobile.data.Picks
import kz.lifeplan.mobile.data.Snapshot
import kz.lifeplan.mobile.data.Store
import kz.lifeplan.mobile.data.Table
import kz.lifeplan.mobile.data.capture
import kz.lifeplan.mobile.data.fields
import kz.lifeplan.shared.Dates
import kz.lifeplan.shared.Horizon
import kz.lifeplan.shared.TaskStatus
import kz.lifeplan.shared.watch.AddCommentOp
import kz.lifeplan.shared.watch.AddNoteOp
import kz.lifeplan.shared.watch.AddTaskOp
import kz.lifeplan.shared.watch.DeleteTaskOp
import kz.lifeplan.shared.watch.LogTimeOp
import kz.lifeplan.shared.watch.MoveTaskOp
import kz.lifeplan.shared.watch.SetStatusOp
import kz.lifeplan.shared.watch.WatchArea
import kz.lifeplan.shared.watch.WatchImportance
import kz.lifeplan.shared.watch.WatchOp
import kz.lifeplan.shared.watch.WatchProtocol
import kz.lifeplan.shared.watch.WatchRunning
import kz.lifeplan.shared.watch.WatchSnapshot
import kz.lifeplan.shared.watch.WatchStatus
import kz.lifeplan.shared.watch.WatchTask
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

/** Перевод между записями телефона и языком часов. Без Google Play services, поэтому проверяется обычными тестами. */
object WatchSync {
    fun snapshot(snap: Snapshot, today: LocalDate, zone: ZoneId, at: Long, applied: List<String>, remindMin: Int?): WatchSnapshot {
        val logged = snap.timeLogs.groupBy { it.taskId }.mapValues { (_, l) -> l.sumOf { it.durationSec ?: 0 } }
        val tasks = snap.tasks.filter { t ->
            t.horizon == Horizon.DAY && when (t.status) {
                TaskStatus.OPEN -> t.date?.let { it <= today.plusDays(7) } == true
                TaskStatus.DONE -> Dates.localDay(t.doneAt, zone) == today
                TaskStatus.SKIPPED -> false
            }
        }.sortedWith(compareBy({ it.date != today }, { it.date?.isAfter(today) }, { it.date }))
        fun build(list: List<kz.lifeplan.mobile.data.Task>, noteLimit: Int) = WatchSnapshot(
            generatedAt = at,
            areas = snap.areas.map { WatchArea(it.id, it.name, it.color) },
            tasks = list.map { t ->
                WatchTask(
                    id = t.id, title = t.title, importance = WatchImportance.valueOf(t.importance.name), areaId = t.areaId,
                    date = t.dateText, startTime = t.startTime?.let(Dates::time), durationMin = t.durationMin,
                    status = WatchStatus.valueOf(t.status.name), doneAt = Dates.parseStamp(t.doneAt)?.toEpochMilli(),
                    notes = t.notes.take(noteLimit).ifBlank { null }, sort = t.sort.toInt(), loggedSec = logged[t.id] ?: 0,
                    remindMin = t.remindMin, isTest = t.isTest,
                )
            },
            appliedOps = applied, defaultRemindMin = remindMin,
            running = snap.runningTimer?.let { r -> Dates.parseStamp(r.startedAt)?.let { WatchRunning(r.id, r.taskId, it.toEpochMilli()) } },
        )
        // Снимок ограничен по размеру: сначала укорачиваем заметки, потом отбрасываем самые далёкие дни.
        var list = tasks
        var notes = 4000
        while (true) {
            val s = build(list, notes)
            if (WatchProtocol.encodeSnapshot(s).size < WatchProtocol.MAX_ITEM_BYTES * 9 / 10 || list.isEmpty()) return s
            if (notes > 200) notes /= 4 else list = list.dropLast(maxOf(1, list.size / 10))
        }
    }

    /** Применяет изменение с часов. Задачи, которой уже нет, правка не воскрешает. */
    suspend fun apply(store: Store, op: WatchOp, remindMin: Int?, zone: ZoneId) {
        val at = Instant.ofEpochMilli(op.at)
        when (op) {
            is SetStatusOp -> when (op.status) {
                WatchStatus.OPEN -> if (store.load().task(op.taskId)?.isOpen == false) store.reopenTask(op.taskId)
                WatchStatus.DONE -> store.finishTask(op.taskId, TaskStatus.DONE, at)
                WatchStatus.SKIPPED -> store.finishTask(op.taskId, TaskStatus.SKIPPED, at)
            }
            is AddTaskOp -> {
                val snap = store.load()
                if (snap.raw(Table.TASKS, op.taskId) != null) return
                val said = LocalDateTime.ofInstant(at, zone)
                val phrase = op.phrase
                if (!phrase.isNullOrBlank()) {
                    val draft = Capture.draft(phrase, Picks(), snap, said)
                    // «Завтра в 8» без дела: лучше сказанное целиком, чем пустое название.
                    val title = draft.task.title.ifBlank { op.title }
                    store.capture(draft.copy(task = draft.task.copy(title = title)), said, remindMin, op.taskId)
                } else {
                    store.createTask(
                        fields(
                            "title" to op.title, "date" to op.date, "start_time" to op.startTime, "duration_min" to op.durationMin,
                            "importance" to op.importance.name.lowercase(), "remind_min" to if (op.startTime != null) remindMin else null,
                        ),
                        op.taskId,
                    )
                }
            }
            is DeleteTaskOp -> if (store.load().task(op.taskId) != null) store.removeTask(op.taskId)
            is AddNoteOp -> if (store.load().task(op.taskId) != null) store.appendNote(op.taskId, op.text.trim())
            is AddCommentOp -> if (store.load().task(op.taskId) != null) store.addComment(op.taskId, op.text, op.rating)
            is MoveTaskOp -> Dates.parseDay(op.date)?.let { if (store.load().task(op.taskId) != null) store.moveTask(op.taskId, it) }
            is LogTimeOp -> logTime(store, op)
        }
    }

    /** Строка времени создаётся или обновляется по её id: повторная доставка ничего не удвоит. */
    private suspend fun logTime(store: Store, op: LogTimeOp) {
        val snap = store.load()
        val task = snap.task(op.taskId) ?: return
        val known = snap.raw(Table.TIME_LOGS, op.logId)
        val started = Instant.ofEpochMilli(op.startedAt)
        val ops = mutableListOf<Op>()
        when (val seconds = op.seconds) {
            // Случайное нажатие.
            0 -> if (known != null) ops += Op(Table.TIME_LOGS, op.logId, fields("deleted_at" to Dates.stamp(store.now())))
            null -> if (known == null) {
                // Одновременно идёт один таймер: более ранний закрывается началом более позднего.
                val others = snap.timeLogs.filter { it.durationSec == null }.associateWith { Dates.parseStamp(it.startedAt) ?: started }
                for ((log, from) in others) if (from <= started) ops += Op(Table.TIME_LOGS, log.id, fields("duration_sec" to seconds(from, started)))
                val later = others.values.filter { it > started }.minOrNull()
                ops += log(op, started, later?.let { seconds(started, it) }, task.isTest)
            }
            else -> ops += log(op, started, seconds.toLong().coerceIn(0, MAX_SEC), task.isTest)
        }
        store.commit(ops)
    }

    private fun seconds(from: Instant, to: Instant) = java.time.Duration.between(from, to).seconds.coerceIn(0, MAX_SEC)

    private fun log(op: LogTimeOp, started: Instant, seconds: Long?, test: Boolean) = Op(
        Table.TIME_LOGS, op.logId,
        fields("task_id" to op.taskId, "started_at" to Dates.stamp(started), "duration_sec" to seconds, "source" to "watch", "is_test" to test),
    )

    private const val MAX_SEC = 604_800L
}
