package kz.lifeplan.wear.data

import java.time.LocalDate
import java.time.ZoneId
import kotlinx.serialization.Serializable
import kz.lifeplan.shared.watch.WatchArea
import kz.lifeplan.shared.watch.WatchDay
import kz.lifeplan.shared.watch.WatchMerge
import kz.lifeplan.shared.watch.WatchOp
import kz.lifeplan.shared.watch.WatchSnapshot
import kz.lifeplan.shared.watch.WatchTask
import kz.lifeplan.wear.timer.TaskTimer

/** Всё, что часы хранят у себя. Лежит в одном файле, поэтому переживает перезапуск и работу без телефона. */
@Serializable
data class WatchState(
    val snapshot: WatchSnapshot? = null,
    /** Свои изменения, которые телефон ещё не подтвердил. */
    val pending: List<WatchOp> = emptyList(),
    val timer: TaskTimer? = null,
    /** Отложенные напоминания: id задачи → когда напомнить, мс. */
    val snoozed: Map<String, Long> = emptyMap(),
    /** Уже показанные напоминания: `id@дата время`. */
    val reminded: Set<String> = emptySet(),
    /** Последнее обработанное нажатие на плитке, чтобы не выполнить его дважды. */
    val lastTileClick: String? = null,
) {
    fun tasks(): List<WatchTask> = WatchMerge.tasks(snapshot, pending)

    val areas: List<WatchArea> get() = snapshot?.areas.orEmpty()

    fun task(id: String): WatchTask? = tasks().firstOrNull { it.id == id }

    fun day(today: LocalDate, zone: ZoneId): WatchDay = WatchDay.of(tasks(), today, zone)
}
