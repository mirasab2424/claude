package kz.lifeplan.shared.watch

/** Чистая логика часов: снимок телефона плюс собственные ещё не подтверждённые изменения. */
object WatchMerge {

    /** Операции, которых ещё нет в снимке. Подтверждённые выбрасываются. */
    fun stillPending(snapshot: WatchSnapshot?, pending: List<WatchOp>): List<WatchOp> {
        val applied = snapshot?.appliedOps?.toSet() ?: return pending
        return pending.filter { it.id !in applied }
    }

    /** Старый снимок (пришёл не по порядку) не должен откатывать новый. */
    fun newer(current: WatchSnapshot?, incoming: WatchSnapshot): WatchSnapshot =
        if (current != null && current.generatedAt > incoming.generatedAt) current else incoming

    /** Задачи, какими их видит человек на часах. */
    fun tasks(snapshot: WatchSnapshot?, pending: List<WatchOp>): List<WatchTask> {
        val byId = LinkedHashMap<String, WatchTask>()
        snapshot?.tasks?.forEach { byId[it.id] = it }
        for (op in stillPending(snapshot, pending)) apply(byId, op, snapshot?.defaultRemindMin ?: if (snapshot == null) 10 else null)
        return byId.values.toList()
    }

    private fun apply(tasks: MutableMap<String, WatchTask>, op: WatchOp, defaultRemindMin: Int?) {
        fun change(id: String, f: (WatchTask) -> WatchTask) {
            tasks[id]?.let { tasks[id] = f(it) }
        }
        when (op) {
            is AddTaskOp -> if (op.taskId !in tasks) {
                tasks[op.taskId] = WatchTask(
                    id = op.taskId,
                    title = op.title,
                    importance = op.importance,
                    date = op.date,
                    startTime = op.startTime,
                    durationMin = op.durationMin,
                    sort = Int.MAX_VALUE,
                    remindMin = defaultRemindMin,
                )
            }
            is SetStatusOp -> change(op.taskId) {
                it.copy(
                    status = op.status,
                    doneAt = if (op.status == WatchStatus.DONE) op.at else null,
                )
            }
            is DeleteTaskOp -> tasks.remove(op.taskId)
            is MoveTaskOp -> change(op.taskId) { it.copy(date = op.date) }
            is AddNoteOp -> change(op.taskId) { it.copy(notes = appendNote(it.notes, op.text)) }
            is LogTimeOp -> change(op.taskId) { it.copy(loggedSec = it.loggedSec + (op.seconds ?: 0)) }
            is AddCommentOp -> Unit
        }
    }

    /** То же правило телефон применяет к настоящей записи. */
    fun appendNote(notes: String?, text: String): String =
        if (notes.isNullOrBlank()) text.trim() else notes.trimEnd() + "\n" + text.trim()
}
