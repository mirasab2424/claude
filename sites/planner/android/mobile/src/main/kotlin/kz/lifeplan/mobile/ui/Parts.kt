package kz.lifeplan.mobile.ui

import androidx.annotation.DrawableRes
import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch
import kz.lifeplan.mobile.R
import kz.lifeplan.mobile.data.Area
import kz.lifeplan.mobile.data.Task
import kz.lifeplan.shared.Dates
import kz.lifeplan.shared.Importance
import kz.lifeplan.shared.TaskStatus
import java.time.LocalDate
import kotlin.math.roundToInt

@Composable
fun Glyph(@DrawableRes res: Int, label: String?, size: Dp = 22.dp, tint: Color = LocalPalette.current.ink) =
    Icon(painterResource(res), label, Modifier.size(size), tint)

@Composable
fun GlyphButton(@DrawableRes res: Int, label: String, modifier: Modifier = Modifier, tint: Color = LocalPalette.current.ink, size: Dp = 22.dp, onClick: () -> Unit) =
    Box(modifier.size(48.dp).clip(CircleShape).clickable(role = Role.Button, onClick = onClick), Alignment.Center) { Glyph(res, label, size, tint) }

@Composable
fun MainButton(text: String, modifier: Modifier = Modifier, @DrawableRes icon: Int? = null, quiet: Boolean = false, enabled: Boolean = true, onClick: () -> Unit) {
    val p = LocalPalette.current
    val alpha = if (enabled) 1f else 0.45f
    val ink = (if (quiet) p.ink else p.onAction).copy(alpha = alpha)
    Row(
        modifier.heightIn(min = 48.dp).clip(RoundedCornerShape(14.dp)).background((if (quiet) p.surface2 else p.action).copy(alpha = alpha))
            .clickable(enabled, role = Role.Button, onClick = onClick).padding(horizontal = 18.dp),
        Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally), Alignment.CenterVertically,
    ) {
        if (icon != null) Glyph(icon, null, 18.dp, ink)
        Text(text, style = Type.strong, color = ink, maxLines = 1)
    }
}

/** Выбор касанием. Выбранное — чернилами, как на сайте. */
@Composable
fun Chip(text: String, selected: Boolean, modifier: Modifier = Modifier, @DrawableRes icon: Int? = null, color: AreaColors? = null, onClick: () -> Unit) {
    val p = LocalPalette.current
    val back = if (selected) color?.main ?: p.action else color?.soft ?: p.surface2
    val ink = if (selected) (if (p.dark) p.onAction else Color.White) else color?.main ?: p.ink
    Row(
        modifier.heightIn(min = 44.dp).clip(RoundedCornerShape(12.dp)).background(back).clickable(role = Role.RadioButton, onClick = onClick)
            .semantics { this.stateDescription = if (selected) "Выбрано" else "" }.padding(horizontal = 14.dp),
        Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally), Alignment.CenterVertically,
    ) {
        if (icon != null) Glyph(icon, null, 16.dp, ink)
        Text(text, style = Type.small, fontWeight = FontWeight(550), color = ink, maxLines = 1)
    }
}

/** Чипы с переносом: на экранах с прокруткой выбранное всегда на виду. */
@Composable
fun ChipFlow(padding: Dp = 20.dp, content: @Composable RowScope.() -> Unit) = androidx.compose.foundation.layout.FlowRow(
    Modifier.fillMaxWidth().padding(horizontal = padding), Arrangement.spacedBy(8.dp), Arrangement.spacedBy(8.dp),
) { content() }

/** Чипы в одну строку с прокруткой: для быстрого ввода над клавиатурой. */
@Composable
fun ChipRow(padding: Dp = 20.dp, content: @Composable RowScope.() -> Unit) =
    Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = padding), Arrangement.spacedBy(8.dp), Alignment.CenterVertically, content)

/** Кольцо отметки: толстое — необходимо, тонкое — нужно, пунктир — хочется. Цвет — тип задачи. */
@Composable
fun TaskCheck(importance: Importance, status: TaskStatus, color: Color, title: String, modifier: Modifier = Modifier, onToggle: () -> Unit) {
    val p = LocalPalette.current
    val haptic = LocalHapticFeedback.current
    Box(
        modifier.size(48.dp).clip(CircleShape).clickable {
            haptic.performHapticFeedback(HapticFeedbackType.Confirm)
            onToggle()
        }.semantics {
            role = Role.Checkbox
            contentDescription = "${if (status == TaskStatus.DONE) "Вернуть в работу" else "Выполнить"}: $title (${importance.title})"
            stateDescription = if (status == TaskStatus.DONE) "Сделано" else "Не сделано"
        },
        Alignment.Center,
    ) { CheckMark(importance, status, color, p.surface, 28.dp) }
}

@Composable
fun CheckMark(importance: Importance, status: TaskStatus, color: Color, tick: Color, size: Dp) = Canvas(Modifier.size(size)) {
    val u = this.size.width / 28
    if (status == TaskStatus.DONE) {
        drawCircle(color, 12 * u)
        val path = Path().apply { moveTo(8.5f * u, 14.5f * u); lineTo(12.3f * u, 18.3f * u); lineTo(19.7f * u, 10.3f * u) }
        drawPath(path, tick, style = Stroke(2.6f * u, cap = StrokeCap.Round, join = StrokeJoin.Round))
    } else {
        val w = if (importance == Importance.MUST) 5f else 2f
        val dash = if (importance == Importance.WANT) PathEffect.dashPathEffect(floatArrayOf(3.2f * u, 3.6f * u)) else null
        drawCircle(color, (13 - w / 2) * u, style = Stroke(w * u, pathEffect = dash))
        if (status == TaskStatus.SKIPPED) drawLine(color, center.copy(x = 9 * u), center.copy(x = 19 * u), 2.6f * u, StrokeCap.Round)
    }
}

@Composable
fun AreaTag(area: Area) {
    val c = LocalPalette.current.area(area.color)
    Row(
        Modifier.clip(RoundedCornerShape(7.dp)).background(c.soft).padding(horizontal = 7.dp, vertical = 2.dp),
        Arrangement.spacedBy(4.dp), Alignment.CenterVertically,
    ) {
        Glyph(areaIcon(area.icon), null, 13.dp, c.main)
        Text(area.name, style = Type.tiny, fontWeight = FontWeight(550), color = c.main, maxLines = 1)
    }
}

/** Строка задачи: кружок — выполнить, касание — открыть, смахнуть влево — на завтра. */
@Composable
fun TaskRow(
    task: Task, area: Area?, place: String?, today: LocalDate, late: Boolean = false, showDate: Boolean = false, running: Boolean = false,
    onToggle: () -> Unit, onOpen: () -> Unit, onMove: (() -> Unit)? = null,
) {
    val p = LocalPalette.current
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    val dx = remember(task.id, task.dateText) { Animatable(0f) }
    val limit = with(LocalDensity.current) { 88.dp.toPx() }
    val done = task.status != TaskStatus.OPEN
    Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp))) {
        if (dx.value < 0) {
            val ready = dx.value < -limit
            Row(
                Modifier.matchParentSize().background(if (ready) p.action else p.surface2).padding(end = 16.dp),
                Arrangement.spacedBy(6.dp, Alignment.End), Alignment.CenterVertically,
            ) {
                val ink = if (ready) p.onAction else p.ink2
                Text("Завтра", style = Type.strong, color = ink)
                Glyph(R.drawable.ic_arrow_right, null, 18.dp, ink)
            }
        }
        val drag = if (onMove != null && !done) Modifier.draggable(
            rememberDraggableState { d ->
                val next = (dx.value + d).coerceIn(-limit * 1.6f, 0f)
                if (dx.value >= -limit && next < -limit) haptic.performHapticFeedback(HapticFeedbackType.GestureThresholdActivate)
                scope.launch { dx.snapTo(next) }
            },
            Orientation.Horizontal,
            onDragStopped = { if (dx.value < -limit) onMove(); dx.animateTo(0f) },
        ).semantics { customActions = listOf(CustomAccessibilityAction("Перенести на завтра") { onMove(); true }) } else Modifier
        Row(
            Modifier.offset { IntOffset(dx.value.roundToInt(), 0) }.then(drag).fillMaxWidth().background(p.surface).clickable(onClick = onOpen)
                .heightIn(min = 64.dp).padding(start = 6.dp, end = 14.dp, top = 6.dp, bottom = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            TaskCheck(task.importance, task.status, p.area(area?.color).main, task.title, onToggle = onToggle)
            Column(Modifier.weight(1f).padding(horizontal = 4.dp), Arrangement.spacedBy(4.dp)) {
                Text(
                    task.title, style = Type.body.copy(lineHeight = 21.sp), color = if (done) p.ink3 else p.ink, maxLines = 3, overflow = TextOverflow.Ellipsis,
                    fontWeight = FontWeight(if (task.importance == Importance.MUST) 650 else 500), textDecoration = if (done) TextDecoration.LineThrough else null,
                )
                Meta(task, area, place, today, showDate, late, running)
            }
            task.startTime?.let { start ->
                Column(Modifier.padding(start = 8.dp), horizontalAlignment = Alignment.End) {
                    Text(Dates.time(start), style = Type.time, color = if (done) p.ink3 else if (late) p.accent else p.ink)
                    timeRange(start, task.durationMin)?.let { Text(it, style = Type.time.copy(fontSize = 16.sp, lineHeight = 17.sp, fontWeight = FontWeight(500)), color = p.ink3) }
                }
            }
        }
    }
}

@Composable
private fun Meta(task: Task, area: Area?, place: String?, today: LocalDate, showDate: Boolean, late: Boolean, running: Boolean) {
    val p = LocalPalette.current
    val texts = buildList {
        if (running) add(Triple(R.drawable.ic_timer, "идёт", p.accent))
        else if (late) add(Triple(null, "время прошло", p.accent))
        if (showDate) task.date?.let { add(Triple(R.drawable.ic_calendar_days, Dates.relative(it, today), p.ink2)) }
        if (task.startTime == null) task.durationMin?.let { add(Triple(null, Dates.duration(it), p.ink2)) }
        place?.let { add(Triple(R.drawable.ic_map_pin, it, p.ink2)) }
    }
    if (area == null && texts.isEmpty() && task.repeatRule == null && task.notes.isBlank()) return
    androidx.compose.foundation.layout.FlowRow(
        horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp), itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        if (area != null) AreaTag(area)
        for ((icon, text, color) in texts) Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
            if (icon != null) Glyph(icon, null, 14.dp, color)
            Text(text, style = Type.tiny, color = color, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        if (task.repeatRule != null) Glyph(R.drawable.ic_repeat, "Повторяется", 14.dp, p.ink2)
        if (task.notes.isNotBlank()) Glyph(R.drawable.ic_message_square_text, "Есть заметки", 14.dp, p.ink2)
    }
}

val RATINGS = listOf("Плохо", "Так себе", "Нормально", "Хорошо", "Отлично")

/** Оценка от 1 до 5 лицами: одно касание сразу после выполнения. */
@Composable
fun RatingRow(value: Int?, modifier: Modifier = Modifier, onPick: (Int) -> Unit) {
    val p = LocalPalette.current
    Row(modifier, Arrangement.SpaceBetween) {
        RATINGS.forEachIndexed { i, label ->
            val on = value == i + 1
            Box(
                Modifier.size(48.dp).clip(CircleShape).background(if (on) p.accentSoft else Color.Transparent).clickable(role = Role.RadioButton) { onPick(i + 1) }
                    .semantics { contentDescription = label },
                Alignment.Center,
            ) { Face(i + 1, if (on) p.accent else p.ink2) }
        }
    }
}

@Composable
private fun Face(n: Int, color: Color) = Canvas(Modifier.size(30.dp)) {
    val u = size.width / 24
    val s = Stroke(1.9f * u, cap = StrokeCap.Round)
    drawCircle(color, 10 * u, style = s)
    drawCircle(color, 1.2f * u, center.copy(x = 9 * u, y = 9.5f * u))
    drawCircle(color, 1.2f * u, center.copy(x = 15 * u, y = 9.5f * u))
    val bend = (n - 3) * 1.7f * u
    drawPath(Path().apply { moveTo(8 * u, 15 * u - bend / 2); quadraticTo(12 * u, 15 * u + bend, 16 * u, 15 * u - bend / 2) }, color, style = s)
}

@Composable
fun SectionTitle(text: String, color: Color = LocalPalette.current.ink, style: TextStyle = Type.title, trailing: @Composable () -> Unit = {}) =
    Row(Modifier.fillMaxWidth().heightIn(min = 40.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(text, Modifier.weight(1f), color, style = style)
        trailing()
    }

@Composable
fun TextLink(text: String, onClick: () -> Unit) =
    Box(Modifier.heightIn(min = 48.dp).clip(RoundedCornerShape(10.dp)).clickable(role = Role.Button, onClick = onClick).padding(horizontal = 10.dp), Alignment.Center) {
        Text(text, style = Type.small, fontWeight = FontWeight(600), color = LocalPalette.current.ink2)
    }

@Composable
fun Dashed(text: String, onClick: () -> Unit) {
    val p = LocalPalette.current
    Row(
        Modifier.fillMaxWidth().heightIn(min = 52.dp).clip(RoundedCornerShape(14.dp)).border(1.5.dp, p.line, RoundedCornerShape(14.dp)).clickable(onClick = onClick)
            .padding(PaddingValues(horizontal = 18.dp)),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Glyph(R.drawable.ic_plus, null, 20.dp, p.ink2)
        Spacer(Modifier.width(12.dp))
        Text(text, style = Type.body, fontWeight = FontWeight(550), color = p.ink2)
    }
}
