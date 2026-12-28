package kz.lifeplan.wear.data

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.util.UUID
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kz.lifeplan.shared.watch.AddCommentOp
import kz.lifeplan.shared.watch.AddNoteOp
import kz.lifeplan.shared.watch.AddTaskOp
import kz.lifeplan.shared.watch.DeleteTaskOp
import kz.lifeplan.shared.watch.LogTimeOp
import kz.lifeplan.shared.watch.MoveTaskOp
import kz.lifeplan.shared.watch.SetStatusOp
import kz.lifeplan.shared.watch.WatchMerge
import kz.lifeplan.shared.watch.WatchOp
import kz.lifeplan.shared.watch.WatchSnapshot
import kz.lifeplan.shared.watch.WatchStatus
import kz.lifeplan.wear.reminders.Reminder
import kz.lifeplan.wear.reminders.ReminderPlanner
import kz.lifeplan.wear.timer.TaskTimer
import kz.lifeplan.wear.voice.ParsedPhrase

/** Что меняется снаружи вслед за данными: связь, будильник, плитка, уведомления. */
interface Effects {
    /** Отправить телефону. Повторная отправка той же операции безопасна. */
    suspend fun send(ops: List<WatchOp>)

    /** Состояние сохранено: обновить плитку, циферблат, будильник и уведомление таймера. */
    fun stateChanged(old: WatchState, new: WatchState)

    fun showReminder(reminder: Reminder, now: Long)

    fun showTimerSignal(timer: TaskTimer)
}

/** Единственное место, где меняются данные часов. */
class Repo(
    private val file: StateFile,
    private val effects: Effects,
    private val scope: CoroutineScope,
    private val clock: () -> Long = System::currentTimeMillis,
    /** Пояс спрашиваем каждый раз: в поездке он меняется, а процесс живёт дальше. */
    val zone: () -> ZoneId = ZoneId::systemDefault,
) {
    private val lock = Mutex()
    private val flow = MutableStateFlow(file.read())
    val state: StateFlow<WatchState> = flow.asStateFlow()

    fun now(): Long = clock()

    fun today(): LocalDate = Instant.ofEpochMilli(now()).atZone(zone()).toLocalDate()

    // --- Задачи ---

    fun toggleDone(taskId: String) = launch {
        val task = it.task(taskId) ?: return@launch it to emptyList()
        setStatus(it, taskId, if (task.status == WatchStatus.DONE) WatchStatus.OPEN else WatchStatus.DONE)
    }

    suspend fun markDone(taskId: String) = change {
        if (it.task(taskId)?.status == WatchStatus.OPEN) setStatus(it, taskId, WatchStatus.DONE) else it to emptyList()
    }

    /** Нажатие «готово» на плитке; один и тот же [clickId] система может прислать повторно. */
    suspend fun markDoneFromTile(taskId: String, clickId: String) = change {
        if (it.lastTileClick == clickId) return@change it to emptyList()
        val seen = it.copy(lastTileClick = clickId)
        if (seen.task(taskId)?.status == WatchStatus.OPEN) setStatus(seen, taskId, WatchStatus.DONE) else seen to emptyList()
    }

    private fun setStatus(state: WatchState, taskId: String, status: WatchStatus): Change {
        // Сделал — значит, и таймер этой задачи больше не нужен, время засчитываем.
        val (stopped, log) =
            if (status == WatchStatus.DONE && state.timer?.taskId == taskId) closeTimer(state) else state to emptyList()
        return stopped.copy(snoozed = stopped.snoozed - taskId) to log + SetStatusOp(newId(), now(), taskId, status)
    }

    /** Возвращает id новой задачи, чтобы сразу показать её и дать отменить. */
    fun addTask(phrase: ParsedPhrase): String {
        val taskId = newId()
        launch {
            it to listOf(
                AddTaskOp(
                    id = newId(), at = now(), taskId = taskId, title = phrase.title,
                    date = phrase.date.toString(), startTime = phrase.startTime?.toString(),
                    durationMin = phrase.durationMin, importance = phrase.importance, phrase = phrase.phrase,
                ),
            )
        }
        return taskId
    }

    fun undoAdd(taskId: String) = launch { it to listOf(DeleteTaskOp(newId(), now(), taskId)) }

    fun moveTo(taskId: String, date: LocalDate) = launch {
        it.copy(snoozed = it.snoozed - taskId) to listOf(MoveTaskOp(newId(), now(), taskId, date.toString()))
    }

    fun addNote(taskId: String, text: String) = launch {
        it to if (text.isBlank()) emptyList() else listOf(AddNoteOp(newId(), now(), taskId, text.trim()))
    }

    fun addComment(taskId: String, text: String) = launch {
        it to if (text.isBlank()) emptyList() else listOf(AddCommentOp(newId(), now(), taskId, text.trim()))
    }

    // --- Таймер ---

    fun startTimer(taskId: String) = launch { startTimer(it, taskId) }

    suspend fun startTimerNow(taskId: String) = change { startTimer(it, taskId) }

    private fun startTimer(state: WatchState, taskId: String): Change {
        val current = state.timer
        if (current?.taskId == taskId) {
            return if (current.running) state to emptyList() else openSegment(state, current)
        }
        val task = state.task(taskId) ?: return state to emptyList()
        val (stopped, log) = closeTimer(state)
        val (started, open) = openSegment(
            stopped.copy(snoozed = stopped.snoozed - taskId), TaskTimer(taskId, task.title, task.durationMin),
        )
        return started to log + open
    }

    private fun openSegment(state: WatchState, timer: TaskTimer): Change {
        val logId = newId()
        return state.copy(timer = timer.copy(runningSince = now(), logId = logId)) to
            listOf(LogTimeOp(newId(), now(), timer.taskId, logId, now()))
    }

    fun pauseTimer() = launch { s ->
        val timer = s.timer?.takeIf { it.running } ?: return@launch s to emptyList()
        s.copy(timer = timer.copy(accumulatedSec = timer.elapsedSec(now()), runningSince = null, logId = null)) to logSegment(timer)
    }

    fun stopTimer() = launch { closeTimer(it) }

    private fun closeTimer(state: WatchState): Change {
        val timer = state.timer ?: return state to emptyList()
        return state.copy(timer = null) to logSegment(timer)
    }

    private fun logSegment(timer: TaskTimer): List<WatchOp> {
        val since = timer.runningSince ?: return emptyList()
        val seconds = timer.segmentSec(now())
        if (seconds >= TaskTimer.FORGOTTEN_SEC) return emptyList()
        val counted = if (seconds < TaskTimer.MIN_LOGGED_SEC) 0 else seconds
        return listOf(LogTimeOp(newId(), now(), timer.taskId, timer.logId ?: newId(), since, counted))
    }

    // --- Напоминания ---

    suspend fun snooze(taskId: String, minutes: Int) = change {
        it.copy(snoozed = it.snoozed + (taskId to now() + minutes * 60_000L)) to emptyList()
    }

    /** Сработал будильник, часы включились или сменилось время: показать всё, чему пора. */
    suspend fun onWake() {
        val now = now()
        val due = mutableListOf<Reminder>()
        var signal: TaskTimer? = null
        change { s ->
            due += ReminderPlanner.plan(s, now, zone()).filter { it.at <= now }
            signal = s.timer?.takeIf { t -> t.signalAt()?.let { it <= now } == true }
            val yesterday = today().minusDays(1).toString()
            s.copy(
                snoozed = s.snoozed - due.map { it.task.id }.toSet(),
                reminded = (s.reminded + due.map { it.key }).filter { it.substringAfter('@') >= yesterday }.toSet(),
                timer = if (signal != null) s.timer?.copy(signalled = true) else s.timer,
            ) to emptyList()
        }
        due.forEach { effects.showReminder(it, now) }
        signal?.let(effects::showTimerSignal)
    }

    /** Ближайший момент, когда часам нужно проснуться самим. */
    fun nextWakeAt(state: WatchState = flow.value): Long {
        val now = now()
        val midnight = today().plusDays(1).atStartOfDay(zone()).toInstant().toEpochMilli()
        val reminder = ReminderPlanner.plan(state, now, zone()).firstOrNull()?.at
        return listOfNotNull(midnight, reminder, state.timer?.signalAt()).min().coerceAtLeast(now + 1000)
    }

    // --- Связь с телефоном ---

    suspend fun onSnapshot(incoming: WatchSnapshot) {
        change { s ->
            val snapshot = WatchMerge.newer(s.snapshot, incoming)
            val pending = WatchMerge.stillPending(snapshot, s.pending)
            val merged = s.copy(snapshot = snapshot, pending = pending)
            merged.copy(timer = timerAfter(merged)) to emptyList()
        }
        resend()
    }

    /**
     * Таймер один на все устройства. Пока телефон не подтвердил наши нажатия, верим часам,
     * потом — снимку: таймер могли запустить или остановить на сайте.
     */
    private fun timerAfter(state: WatchState): TaskTimer? {
        val own = state.timer
        if (state.pending.any { it is LogTimeOp }) return own
        val remote = state.snapshot?.running?.takeIf { now() - it.startedAt < TaskTimer.FORGOTTEN_SEC * 1000L }
        return when {
            remote == null -> own?.takeIf { !it.running }
            remote.logId == own?.logId -> own
            else -> {
                val task = state.task(remote.taskId)
                TaskTimer(
                    remote.taskId, task?.title.orEmpty(), task?.durationMin,
                    // Продолжили на сайте то, что поставили на паузу здесь: счёт не обнуляем.
                    accumulatedSec = own?.takeIf { it.taskId == remote.taskId && !it.running }?.accumulatedSec ?: 0,
                    runningSince = remote.startedAt, logId = remote.logId,
                )
            }
        }
    }

    /** Повторяем неподтверждённое: очередь системы могла пропасть, если приложение переустановили. */
    suspend fun resend() {
        flow.value.pending.takeIf { it.isNotEmpty() }?.let { effects.send(it) }
    }

    // --- Внутреннее ---

    private fun launch(block: suspend (WatchState) -> Change) {
        scope.launch { change(block) }
    }

    private suspend fun change(block: suspend (WatchState) -> Change) {
        val ops = lock.withLock {
            val old = flow.value
            val (changed, ops) = block(old)
            val new = if (ops.isEmpty()) changed else changed.copy(pending = changed.pending + ops)
            if (new != old) {
                file.write(new)
                flow.value = new
                effects.stateChanged(old, new)
            }
            ops
        }
        if (ops.isNotEmpty()) effects.send(ops)
    }

    private fun newId(): String = UUID.randomUUID().toString()
}

/** Новое состояние и операции для телефона. */
private typealias Change = Pair<WatchState, List<WatchOp>>
