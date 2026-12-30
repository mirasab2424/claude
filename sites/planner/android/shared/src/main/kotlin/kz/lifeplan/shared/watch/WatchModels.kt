package kz.lifeplan.shared.watch

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
enum class WatchImportance {
    @SerialName("must") MUST,
    @SerialName("need") NEED,
    @SerialName("want") WANT,
}

@Serializable
enum class WatchStatus {
    @SerialName("open") OPEN,
    @SerialName("done") DONE,
    @SerialName("skipped") SKIPPED,
}

@Serializable
data class WatchArea(
    val id: String,
    val name: String,
    /** Ключ палитры из контракта, не hex. */
    val color: String? = null,
)

/** Задача в том объёме, который нужен часам. Дата `2026-12-28`, время `18:00`: местные, без пояса. */
@Serializable
data class WatchTask(
    val id: String,
    val title: String,
    val importance: WatchImportance = WatchImportance.NEED,
    val areaId: String? = null,
    val date: String? = null,
    val startTime: String? = null,
    val durationMin: Int? = null,
    val status: WatchStatus = WatchStatus.OPEN,
    val doneAt: Long? = null,
    val notes: String? = null,
    val sort: Int = 0,
    /** Сколько секунд уже записано таймером на всех устройствах (только закрытые отрезки). */
    val loggedSec: Int = 0,
    /** За сколько минут до startTime напомнить; null — не напоминать. */
    val remindMin: Int? = null,
    /** Тестовая запись: по контракту её обязательно помечаем на экране. */
    val isTest: Boolean = false,
)

/**
 * Всё, что телефон отдаёт часам. В tasks входят задачи с горизонтом «день»:
 * открытые просроченные, на сегодня и на 7 дней вперёд, а также сделанные сегодня (по done_at).
 */
@Serializable
data class WatchSnapshot(
    val version: Int = WatchProtocol.VERSION,
    /** Время снимка на телефоне, мс. Более старый снимок не заменяет новый. */
    val generatedAt: Long,
    val areas: List<WatchArea> = emptyList(),
    val tasks: List<WatchTask> = emptyList(),
    val appliedOps: List<String> = emptyList(),
    /** Идущий таймер, где бы его ни запустили: единственная открытая строка time_logs. */
    val running: WatchRunning? = null,
    /**
     * Напоминание для задач, которые добавят на часах; null — без напоминания.
     * Телефон шлёт всегда: null при передаче опускается, поэтому и по умолчанию здесь null.
     */
    val defaultRemindMin: Int? = null,
)

@Serializable
data class WatchRunning(val logId: String, val taskId: String, val startedAt: Long)

/** Изменение, сделанное на часах. [at] — время на часах, мс. */
@Serializable
sealed interface WatchOp {
    val id: String
    val at: Long
}

@Serializable
@SerialName("set_status")
data class SetStatusOp(
    override val id: String,
    override val at: Long,
    val taskId: String,
    val status: WatchStatus,
) : WatchOp

/** Новая задача; [taskId] придумали часы, поэтому её сразу можно отмечать и переносить. */
@Serializable
@SerialName("add_task")
data class AddTaskOp(
    override val id: String,
    override val at: Long,
    val taskId: String,
    val title: String,
    val date: String,
    val startTime: String? = null,
    val durationMin: Int? = null,
    val importance: WatchImportance = WatchImportance.NEED,
    /**
     * Сказанное целиком. Если есть, телефон разбирает фразу сам (он знает все типы и места),
     * а остальные поля — то, что часы показывают до следующего снимка.
     */
    val phrase: String? = null,
) : WatchOp

/** Отмена только что добавленной голосом задачи; обычные задачи часы не удаляют. */
@Serializable
@SerialName("delete_task")
data class DeleteTaskOp(
    override val id: String,
    override val at: Long,
    val taskId: String,
) : WatchOp

/** Дописать строку к заметкам. Именно дописать: текст с телефона или сайта затирать нельзя. */
@Serializable
@SerialName("add_note")
data class AddNoteOp(
    override val id: String,
    override val at: Long,
    val taskId: String,
    val text: String,
) : WatchOp

/** Вывод после выполнения: строка в task_comments. */
@Serializable
@SerialName("add_comment")
data class AddCommentOp(
    override val id: String,
    override val at: Long,
    val taskId: String,
    val text: String,
    val rating: Int? = null,
) : WatchOp

@Serializable
@SerialName("move_task")
data class MoveTaskOp(
    override val id: String,
    override val at: Long,
    val taskId: String,
    val date: String,
) : WatchOp

/**
 * Строка time_logs с id [logId]: телефон создаёт её или обновляет.
 * [seconds]: null — таймер идёт с [startedAt]; число — отрезок закрыт; 0 — случайное нажатие, строку удалить.
 * Пауза закрывает отрезок, продолжение открывает новый.
 */
@Serializable
@SerialName("log_time")
data class LogTimeOp(
    override val id: String,
    override val at: Long,
    val taskId: String,
    val logId: String,
    val startedAt: Long,
    val seconds: Int? = null,
) : WatchOp
