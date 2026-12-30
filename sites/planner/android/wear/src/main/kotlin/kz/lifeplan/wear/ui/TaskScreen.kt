package kz.lifeplan.wear.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.wear.compose.foundation.lazy.TransformingLazyColumn
import androidx.wear.compose.foundation.lazy.TransformingLazyColumnScope
import androidx.wear.compose.foundation.lazy.rememberTransformingLazyColumnState
import androidx.wear.compose.material3.Button
import androidx.wear.compose.material3.ButtonColors
import androidx.wear.compose.material3.ButtonDefaults
import androidx.wear.compose.material3.CompactButton
import androidx.wear.compose.material3.Icon
import androidx.wear.compose.material3.ListHeaderDefaults
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.ScreenScaffold
import androidx.wear.compose.material3.SurfaceTransformation
import androidx.wear.compose.material3.Text
import androidx.wear.compose.material3.lazy.TransformationSpec
import androidx.wear.compose.material3.lazy.rememberTransformationSpec
import androidx.wear.compose.material3.lazy.transformedHeight
import java.time.LocalDate
import kotlinx.coroutines.delay
import kz.lifeplan.shared.watch.WatchArea
import kz.lifeplan.shared.watch.WatchStatus
import kz.lifeplan.shared.watch.WatchTask
import kz.lifeplan.wear.R
import kz.lifeplan.wear.formatMinutes
import kz.lifeplan.wear.timer.TaskTimer
import kz.lifeplan.wear.whenText

@Composable
fun TaskScreen(
    task: WatchTask?,
    areas: List<WatchArea>,
    timer: TaskTimer?,
    today: LocalDate,
    commentSaved: Boolean,
    onToggle: () -> Unit,
    onTimer: () -> Unit,
    onNote: () -> Unit,
    onComment: () -> Unit,
    onMove: (LocalDate) -> Unit,
) {
    val list = rememberTransformingLazyColumnState()
    val spec = rememberTransformationSpec()
    val haptic = LocalHapticFeedback.current
    ScreenScaffold(scrollState = list) { padding ->
        if (task == null) {
            // Удалили на телефоне, пока экран был открыт.
            Box(Modifier.fillMaxSize().padding(24.dp), Alignment.Center) {
                Text(stringResource(R.string.task_gone), textAlign = TextAlign.Center)
            }
            return@ScreenScaffold
        }
        val done = task.status == WatchStatus.DONE
        TransformingLazyColumn(state = list, contentPadding = padding, verticalArrangement = Arrangement.spacedBy(4.dp)) {
            item(key = "title") {
                Column(
                    Modifier.fillMaxWidth().padding(horizontal = 8.dp)
                        .minimumVerticalContentPadding(ListHeaderDefaults.minimumTopListContentPadding),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        task.title, textAlign = TextAlign.Center, maxLines = 4, overflow = TextOverflow.Ellipsis,
                        style = MaterialTheme.typography.titleMedium,
                    )
                    val color = Color(areas.colorOf(task))
                    val area = areas.firstOrNull { it.id == task.areaId }?.name
                    for (line in listOf(
                        task.whenText(today, always = true),
                        listOfNotNull(area, stringResource(task.importance.label)).joinToString(" · "),
                    )) {
                        if (line.isEmpty()) continue
                        Text(line, color = color, textAlign = TextAlign.Center, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
            // Сделано — самое время записать вывод, поэтому он первым.
            if (done) {
                action("comment", R.drawable.ic_mic, if (commentSaved) R.string.add_more_comment else R.string.add_comment, spec, primary = true, onClick = onComment)
            }
            action("done", if (done) R.drawable.ic_undo else R.drawable.ic_check, if (done) R.string.reopen else R.string.done, spec, primary = !done) {
                haptic.performHapticFeedback(if (done) HapticFeedbackType.ToggleOff else HapticFeedbackType.Confirm)
                onToggle()
            }
            if (!done) {
                val label = if (timer?.taskId == task.id) R.string.open_timer else R.string.start_timer
                action("timer", R.drawable.ic_timer, label, spec, onClick = onTimer)
            }
            action("note", R.drawable.ic_mic, R.string.add_note, spec, onClick = onNote)
            if (!done) {
                val overdue = task.date?.let { it < today.toString() } == true
                if (overdue) action("today", R.drawable.ic_event, R.string.to_today, spec) { onMove(today) }
                action("tomorrow", R.drawable.ic_event, R.string.to_tomorrow, spec) { onMove(today.plusDays(1)) }
            }
            if (task.loggedSec >= 60) {
                item(key = "logged") {
                    Text(
                        stringResource(R.string.logged, formatMinutes(task.loggedSec / 60)),
                        Modifier.fillMaxWidth().padding(8.dp), textAlign = TextAlign.Center,
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
            }
            task.notes?.takeIf { it.isNotBlank() }?.let { notes ->
                item(key = "notes") {
                    Column(Modifier.fillMaxWidth().padding(start = 14.dp, end = 14.dp, top = 8.dp, bottom = 36.dp)) {
                        Text(
                            stringResource(R.string.notes),
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            style = MaterialTheme.typography.labelMedium,
                        )
                        Text(notes, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }
    }
}

private fun TransformingLazyColumnScope.action(
    key: String,
    icon: Int,
    label: Int,
    spec: TransformationSpec,
    primary: Boolean = false,
    onClick: () -> Unit,
) = item(key = key) {
    Button(
        onClick = onClick,
        modifier = Modifier.fillMaxWidth().transformedHeight(this, spec)
            .minimumVerticalContentPadding(ButtonDefaults.minimumVerticalListContentPadding),
        colors = if (primary) ButtonDefaults.buttonColors() else ButtonDefaults.filledTonalButtonColors(),
        transformation = SurfaceTransformation(spec),
        icon = { Icon(painterResource(icon), null) },
    ) { Text(stringResource(label)) }
}

/** Показывает, что услышали часы. Ничего не нажимать — тоже ответ: экран закроется сам. */
@Composable
fun AddedScreen(
    task: WatchTask?,
    today: LocalDate,
    onUndo: () -> Unit,
    onTomorrow: () -> Unit,
    onTimeout: () -> Unit,
) {
    val timeout by rememberUpdatedState(onTimeout)
    LaunchedEffect(Unit) {
        delay(6_000)
        timeout()
    }
    ScreenScaffold { padding ->
        Column(
            Modifier.fillMaxSize().padding(padding),
            verticalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterVertically),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Icon(painterResource(R.drawable.ic_check), stringResource(R.string.added), tint = DoneGreen)
            Text(
                task?.title.orEmpty(), maxLines = 3, overflow = TextOverflow.Ellipsis, textAlign = TextAlign.Center,
                style = MaterialTheme.typography.titleMedium,
            )
            Text(
                task?.whenText(today, always = true).orEmpty(),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                style = MaterialTheme.typography.bodySmall,
            )
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                val tonal: ButtonColors = ButtonDefaults.filledTonalButtonColors()
                CompactButton(onClick = onUndo, colors = tonal) { Text(stringResource(R.string.undo)) }
                if (task?.date == today.toString() && task.startTime == null) {
                    CompactButton(onClick = onTomorrow, colors = tonal) { Text(stringResource(R.string.tomorrow)) }
                }
            }
        }
    }
}
