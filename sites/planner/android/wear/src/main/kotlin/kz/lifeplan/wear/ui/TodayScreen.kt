package kz.lifeplan.wear.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.toggleable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.painter.ColorPainter
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.wear.compose.foundation.lazy.TransformingLazyColumn
import androidx.wear.compose.foundation.lazy.TransformingLazyColumnScope
import androidx.wear.compose.foundation.lazy.items
import androidx.wear.compose.foundation.lazy.rememberTransformingLazyColumnState
import androidx.wear.compose.material3.Button
import androidx.wear.compose.material3.ButtonDefaults
import androidx.wear.compose.material3.EdgeButton
import androidx.wear.compose.material3.FilledTonalIconButton
import androidx.wear.compose.material3.Icon
import androidx.wear.compose.material3.ListHeader
import androidx.wear.compose.material3.ListHeaderDefaults
import androidx.wear.compose.material3.ListSubHeader
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.ScreenScaffold
import androidx.wear.compose.material3.SurfaceTransformation
import androidx.wear.compose.material3.Text
import androidx.wear.compose.material3.lazy.TransformationSpec
import androidx.wear.compose.material3.lazy.rememberTransformationSpec
import androidx.wear.compose.material3.lazy.transformedHeight
import java.time.LocalDate
import java.time.ZoneId
import kz.lifeplan.shared.watch.WatchArea
import kz.lifeplan.shared.watch.WatchStatus
import kz.lifeplan.shared.watch.WatchTask
import kz.lifeplan.wear.R
import kz.lifeplan.wear.data.WatchState
import kz.lifeplan.wear.formatClock
import kz.lifeplan.wear.whenText

/** Главный экран: галочка слева отмечает в одно касание, нажатие на текст открывает задачу. */
@Composable
fun TodayScreen(
    state: WatchState,
    today: LocalDate,
    zone: ZoneId,
    now: () -> Long,
    onToggle: (String) -> Unit,
    onOpen: (String) -> Unit,
    onTimer: () -> Unit,
    onVoice: () -> Unit,
    onType: () -> Unit,
) {
    val day = state.day(today, zone)
    val list = rememberTransformingLazyColumnState()
    val spec = rememberTransformationSpec()

    ScreenScaffold(
        scrollState = list,
        edgeButton = {
            EdgeButton(onClick = onVoice) {
                Icon(painterResource(R.drawable.ic_mic), stringResource(R.string.add_by_voice))
            }
        },
    ) { padding ->
        TransformingLazyColumn(state = list, contentPadding = padding, verticalArrangement = Arrangement.spacedBy(4.dp)) {
            item(key = "header") {
                ListHeader(
                    Modifier.fillMaxWidth().transformedHeight(this, spec)
                        .minimumVerticalContentPadding(ListHeaderDefaults.minimumTopListContentPadding),
                    transformation = SurfaceTransformation(spec),
                ) {
                    Text(
                        if (day.total == 0) stringResource(R.string.today)
                        else stringResource(R.string.header_progress, day.doneCount, day.total),
                        Modifier.align(Alignment.CenterVertically),
                    )
                    // Большой микрофон внизу списка, этот — чтобы сказать задачу, не листая.
                    FilledTonalIconButton(onVoice, Modifier.align(Alignment.CenterVertically).padding(start = 6.dp).size(36.dp)) {
                        Icon(painterResource(R.drawable.ic_mic), stringResource(R.string.add_by_voice), Modifier.size(20.dp))
                    }
                }
            }
            state.timer?.let { timer ->
                item(key = "timer") {
                    val elapsed = rememberElapsed(timer, now)
                    Button(
                        onClick = onTimer,
                        modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = AccentSoft, contentColor = MaterialTheme.colorScheme.onSurface,
                            secondaryContentColor = MaterialTheme.colorScheme.onSurface, iconColor = Accent,
                        ),
                        transformation = SurfaceTransformation(spec),
                        icon = { Icon(painterResource(if (timer.running) R.drawable.ic_timer else R.drawable.ic_pause), null) },
                        secondaryLabel = { Text(timer.title, maxLines = 1, overflow = TextOverflow.Ellipsis) },
                    ) { Text(formatClock(elapsed), fontFamily = Condensed, style = MaterialTheme.typography.titleLarge) }
                }
            }
            if (day.open.isEmpty() && day.overdue.isEmpty()) {
                item(key = "empty") {
                    val text = when {
                        day.total > 0 -> R.string.all_done
                        state.snapshot == null -> R.string.first_run
                        else -> R.string.no_tasks
                    }
                    Text(
                        stringResource(text),
                        Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 8.dp),
                        textAlign = TextAlign.Center,
                    )
                }
            }
            tasks(day.open, state.areas, today, spec, onToggle, onOpen)
            if (day.overdue.isNotEmpty()) {
                section("overdue", R.string.section_overdue, spec)
                tasks(day.overdue, state.areas, today, spec, onToggle, onOpen, overdue = true)
            }
            if (day.done.isNotEmpty()) {
                section("done", R.string.section_done, spec)
                tasks(day.done, state.areas, today, spec, onToggle, onOpen)
            }
            item(key = "type") {
                Button(
                    onClick = onType,
                    modifier = Modifier.fillMaxWidth().transformedHeight(this, spec)
                        .minimumVerticalContentPadding(ButtonDefaults.minimumVerticalListContentPadding),
                    colors = ButtonDefaults.outlinedButtonColors(),
                    transformation = SurfaceTransformation(spec),
                    icon = { Icon(painterResource(R.drawable.ic_keyboard), null) },
                ) { Text(stringResource(R.string.add_by_typing)) }
            }
            if (state.pending.isNotEmpty()) {
                item(key = "pending") {
                    Text(
                        stringResource(R.string.not_sent, state.pending.size),
                        Modifier.fillMaxWidth().padding(horizontal = 24.dp),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center,
                    )
                }
            }
        }
    }
}

private fun TransformingLazyColumnScope.section(key: String, title: Int, spec: TransformationSpec) = item(key = "section-$key") {
    ListSubHeader(Modifier.fillMaxWidth().transformedHeight(this, spec), transformation = SurfaceTransformation(spec)) {
        Text(stringResource(title))
    }
}

private fun TransformingLazyColumnScope.tasks(
    tasks: List<WatchTask>,
    areas: List<WatchArea>,
    today: LocalDate,
    spec: TransformationSpec,
    onToggle: (String) -> Unit,
    onOpen: (String) -> Unit,
    overdue: Boolean = false,
    // Ключ сделанной задачи другой: иначе список прокручивается вслед за ней вниз и место теряется.
) = items(tasks, key = { "${it.status}:${it.id}" }) { task ->
    TaskRow(
        task, Color(areas.colorOf(task)), overdue, today, { onToggle(task.id) }, { onOpen(task.id) },
        Modifier.fillMaxWidth().transformedHeight(this, spec).animateItem(),
        SurfaceTransformation(spec),
    )
}

/** Одна карточка с двумя зонами: кольцо слева отмечает, остальное открывает задачу. */
@Composable
private fun TaskRow(
    task: WatchTask,
    color: Color,
    overdue: Boolean,
    today: LocalDate,
    onToggle: () -> Unit,
    onOpen: () -> Unit,
    modifier: Modifier,
    transformation: SurfaceTransformation,
) {
    val haptic = LocalHapticFeedback.current
    val done = task.status == WatchStatus.DONE
    val details = task.whenText(today)
    val shape = MaterialTheme.shapes.large
    val fill = ColorPainter(MaterialTheme.colorScheme.run { if (done) surfaceContainerLow else surfaceContainer })
    val container = remember(transformation, fill, shape) { transformation.createContainerPainter(fill, shape, null) }
    val importance = stringResource(task.importance.label)
    val toggleLabel = stringResource(if (done) R.string.mark_open else R.string.mark_done, task.title)
    Row(
        Modifier
            .graphicsLayer { with(transformation) { applyContainerTransformation() } }
            .then(modifier)
            .height(IntrinsicSize.Min)
            .heightIn(min = 52.dp)
            .drawBehind { with(container) { draw(size) } }
            .graphicsLayer {
                this.shape = shape
                clip = true
                with(transformation) { applyContentTransformation() }
            },
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            Modifier.width(50.dp).fillMaxHeight().toggleable(done, role = Role.Checkbox) {
                haptic.performHapticFeedback(if (it) HapticFeedbackType.Confirm else HapticFeedbackType.ToggleOff)
                onToggle()
            }.semantics { contentDescription = toggleLabel },
            Alignment.Center,
        ) {
            Icon(
                painterResource(if (done) R.drawable.ic_ring_done else task.importance.ring), null,
                Modifier.size(24.dp), tint = if (done) DoneGreen else color,
            )
        }
        Column(
            Modifier.weight(1f).fillMaxHeight()
                .clickable(onClickLabel = stringResource(R.string.open_task), onClick = onOpen)
                .semantics { stateDescription = importance }
                .padding(top = 8.dp, bottom = 8.dp, end = 14.dp),
            verticalArrangement = Arrangement.Center,
        ) {
            Text(
                task.title, maxLines = 2, overflow = TextOverflow.Ellipsis,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.run { if (done) onSurfaceVariant else onSurface },
                textDecoration = if (done) TextDecoration.LineThrough else null,
            )
            if (details.isNotEmpty()) {
                Text(
                    details, maxLines = 1, overflow = TextOverflow.Ellipsis,
                    style = MaterialTheme.typography.bodySmall,
                    color = if (overdue) Accent else MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}
