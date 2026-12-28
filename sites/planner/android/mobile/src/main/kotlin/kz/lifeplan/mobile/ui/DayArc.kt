package kz.lifeplan.mobile.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import java.time.LocalTime
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

data class ArcItem(val id: String, val start: LocalTime, val durationMin: Int?, val color: AreaColors, val done: Boolean)

/** Дуга дня: солнце — сейчас, цветные отрезки — задачи со временем. now = null для другого дня. */
@Composable
fun DayArc(
    items: List<ArcItem>, now: LocalTime?, sky: Sky, edge: Color, modifier: Modifier = Modifier, past: Boolean = false,
    dayStart: Int = 7 * 60, dayEnd: Int = 23 * 60, onOpen: (String) -> Unit, content: @Composable BoxScope.() -> Unit,
) {
    fun share(min: Int) = ((min - dayStart).toFloat() / (dayEnd - dayStart)).coerceIn(0f, 1f)
    fun minute(t: LocalTime) = t.toSecondOfDay() / 60
    fun range(i: ArcItem): Pair<Float, Float> {
        val a = share(minute(i.start)).coerceAtMost(1 - MIN)
        return a to maxOf(a + MIN, share(minute(i.start) + (i.durationMin ?: 0)))
    }
    Box(modifier.fillMaxWidth().height(170.dp)) {
        Canvas(
            Modifier.fillMaxSize().pointerInput(items) {
                detectTapGestures { at ->
                    val box = ArcBox(Size(size.width.toFloat(), size.height.toFloat()), this)
                    items.minByOrNull { i -> range(i).let { (a, b) -> (box.point((a + b) / 2) - at).let { hypot(it.x, it.y) } } }
                        ?.takeIf { i -> range(i).let { (a, b) -> (box.point((a + b) / 2) - at).let { hypot(it.x, it.y) } } < 36.dp.toPx() }
                        ?.let { onOpen(it.id) }
                }
            },
        ) {
            val box = ArcBox(size, this)
            fun arc(from: Float, to: Float, color: Color, width: Float) =
                drawArc(color, 180 + 180 * from, 180 * (to - from), false, box.topLeft, box.size, style = Stroke(width, cap = StrokeCap.Round))
            val sun = if (now == null) (if (past) 1f else 0f) else share(minute(now))
            arc(0f, 1f, sky.ink.copy(alpha = 0.28f), 3.dp.toPx())
            if (sun > 0) arc(0f, sun, sky.ink.copy(alpha = 0.75f), 3.dp.toPx())
            for (i in items) {
                val (a, b) = range(i)
                arc(a, b, edge, 15.dp.toPx())
                arc(a, b, if (i.done) i.color.soft else i.color.main, 10.dp.toPx())
            }
            if (now != null) {
                val at = box.point(sun)
                drawCircle(sky.sun.copy(alpha = 0.45f), 17.dp.toPx(), at)
                drawCircle(sky.sun, 10.dp.toPx(), at)
                drawCircle(sky.ink, 10.dp.toPx(), at, style = Stroke(2.5.dp.toPx()))
            }
        }
        content()
    }
}

private const val MIN = 0.022f

/** Полуэллипс, по которому слева направо идёт время. */
private class ArcBox(area: Size, density: Density) {
    private val pad = with(density) { 20.dp.toPx() }
    private val rx = area.width / 2 - pad
    private val ry = area.height - pad * 2
    val topLeft = Offset(pad, pad)
    val size = Size(rx * 2, ry * 2)
    fun point(share: Float): Offset {
        val angle = PI * (1 - share)
        return Offset(pad + rx + rx * cos(angle).toFloat(), pad + ry - ry * sin(angle).toFloat())
    }
}
