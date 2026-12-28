package kz.lifeplan.wear.complication

import android.app.PendingIntent
import android.graphics.drawable.Icon
import androidx.wear.watchface.complications.data.ComplicationData
import androidx.wear.watchface.complications.data.ComplicationText
import androidx.wear.watchface.complications.data.ComplicationType
import androidx.wear.watchface.complications.data.LongTextComplicationData
import androidx.wear.watchface.complications.data.MonochromaticImage
import androidx.wear.watchface.complications.data.PlainComplicationText
import androidx.wear.watchface.complications.data.RangedValueComplicationData
import androidx.wear.watchface.complications.data.ShortTextComplicationData
import androidx.wear.watchface.complications.data.MonochromaticImageComplicationData
import androidx.wear.watchface.complications.datasource.ComplicationRequest
import androidx.wear.watchface.complications.datasource.SuspendingComplicationDataSourceService
import java.time.Instant
import kz.lifeplan.shared.watch.WatchTask
import kz.lifeplan.wear.MainActivity
import kz.lifeplan.wear.R
import kz.lifeplan.wear.planner

/** Сколько сделано сегодня, а в длинном поле — что дальше. Нажатие открывает список. */
class ProgressComplicationService : SuspendingComplicationDataSourceService() {

    override suspend fun onComplicationRequest(request: ComplicationRequest): ComplicationData? {
        val repo = planner.repo
        val day = repo.state.value.day(repo.today(), repo.zone())
        val now = Instant.ofEpochMilli(repo.now()).atZone(repo.zone()).toLocalTime()
        return build(request.complicationType, day.doneCount, day.total, day.next(now))
    }

    override fun getPreviewData(type: ComplicationType): ComplicationData? =
        build(type, 3, 5, WatchTask("preview", getString(R.string.preview_task), startTime = "18:00"))

    internal fun build(type: ComplicationType, done: Int, total: Int, next: WatchTask?): ComplicationData? {
        val tap = PendingIntent.getActivity(
            this, 0, MainActivity.today(this), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val short = text(if (total == 0) "–" else "$done/$total")
        val spoken = text(if (total == 0) getString(R.string.no_tasks) else getString(R.string.progress_spoken, done, total))
        val icon = MonochromaticImage.Builder(Icon.createWithResource(this, R.drawable.ic_check)).build()
        return when (type) {
            ComplicationType.SHORT_TEXT ->
                ShortTextComplicationData.Builder(short, spoken).setMonochromaticImage(icon).setTapAction(tap).build()
            ComplicationType.RANGED_VALUE ->
                RangedValueComplicationData.Builder(done.toFloat(), 0f, total.coerceAtLeast(1).toFloat(), spoken)
                    .setText(short).setMonochromaticImage(icon).setTapAction(tap).build()
            ComplicationType.LONG_TEXT -> {
                val line = next?.let { listOfNotNull(it.startTime, it.title).joinToString(" ") }
                    ?: getString(if (total > 0) R.string.all_done else R.string.no_tasks)
                LongTextComplicationData.Builder(text(line), text(line)).setMonochromaticImage(icon).setTapAction(tap).build()
            }
            else -> null
        }
    }

    private fun text(value: String): ComplicationText = PlainComplicationText.Builder(value).build()
}

/** Микрофон на циферблате: одно касание — и можно диктовать задачу. */
class VoiceComplicationService : SuspendingComplicationDataSourceService() {
    override suspend fun onComplicationRequest(request: ComplicationRequest) = getPreviewData(request.complicationType)

    override fun getPreviewData(type: ComplicationType): ComplicationData? {
        if (type != ComplicationType.MONOCHROMATIC_IMAGE) return null
        return MonochromaticImageComplicationData.Builder(
            MonochromaticImage.Builder(Icon.createWithResource(this, R.drawable.ic_mic)).build(),
            PlainComplicationText.Builder(getString(R.string.add_by_voice)).build(),
        ).setTapAction(
            PendingIntent.getActivity(
                this, 0, MainActivity.voice(this), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
            ),
        ).build()
    }
}
