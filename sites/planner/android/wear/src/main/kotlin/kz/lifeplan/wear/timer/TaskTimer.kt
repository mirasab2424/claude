package kz.lifeplan.wear.timer

import kotlinx.serialization.Serializable

/**
 * Таймер хранит только моменты времени, поэтому не требует работающей службы и переживает
 * закрытие приложения и перезагрузку часов.
 */
@Serializable
data class TaskTimer(
    val taskId: String,
    val title: String,
    val plannedMin: Int? = null,
    /** Накоплено до текущего отрезка, секунд. */
    val accumulatedSec: Int = 0,
    /** Начало текущего отрезка, мс; null — пауза. */
    val runningSince: Long? = null,
    /** Сигнал о конце планового времени уже был. */
    val signalled: Boolean = false,
) {
    val running: Boolean get() = runningSince != null

    fun elapsedSec(now: Long): Int = accumulatedSec + segmentSec(now)

    fun segmentSec(now: Long): Int =
        runningSince?.let { ((now - it) / 1000).coerceIn(0, MAX_SEGMENT_SEC.toLong()).toInt() } ?: 0

    fun limitSec(): Int = (plannedMin?.takeIf { it > 0 } ?: DEFAULT_LIMIT_MIN) * 60

    /** Когда подать сигнал; null — уже был или пауза. */
    fun signalAt(): Long? =
        if (signalled) null else runningSince?.let { it + (limitSec() - accumulatedSec).coerceAtLeast(0) * 1000L }

    companion object {
        /** Без плана напоминаем о забытом таймере через час. */
        const val DEFAULT_LIMIT_MIN = 60

        /** Случайное нажатие не попадает в учёт времени. */
        const val MIN_LOGGED_SEC = 5

        private const val MAX_SEGMENT_SEC = 24 * 60 * 60
    }
}
