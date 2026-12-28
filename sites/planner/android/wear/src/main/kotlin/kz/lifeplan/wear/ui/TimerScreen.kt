package kz.lifeplan.wear.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import androidx.wear.compose.material3.CircularProgressIndicator
import androidx.wear.compose.material3.CircularProgressIndicatorDefaults
import androidx.wear.compose.material3.FilledIconButton
import androidx.wear.compose.material3.FilledTonalIconButton
import androidx.wear.compose.material3.Icon
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.ProgressIndicatorDefaults
import androidx.wear.compose.material3.ScreenScaffold
import androidx.wear.compose.material3.Text
import kotlinx.coroutines.delay
import kz.lifeplan.wear.R
import kz.lifeplan.wear.formatClock
import kz.lifeplan.wear.formatMinutes
import kz.lifeplan.wear.timer.TaskTimer

@Composable
fun TimerScreen(
    timer: TaskTimer?,
    now: () -> Long,
    onPause: () -> Unit,
    onResume: () -> Unit,
    onStop: () -> Unit,
    onDone: () -> Unit,
) {
    val haptic = LocalHapticFeedback.current
    // Кольцо занимает место часов по краю экрана, поэтому время здесь скрыто.
    ScreenScaffold(timeText = {}) {
        if (timer == null) {
            Box(Modifier.fillMaxSize().padding(24.dp), Alignment.Center) {
                Text(stringResource(R.string.no_timer), textAlign = TextAlign.Center)
            }
            return@ScreenScaffold
        }
        val elapsed = rememberElapsed(timer, now)
        val planned = timer.plannedMin?.takeIf { it > 0 }
        if (planned != null) {
            CircularProgressIndicator(
                progress = { (elapsed / (planned * 60f)).coerceIn(0f, 1f) },
                modifier = Modifier.fillMaxSize().padding(2.dp),
                strokeWidth = CircularProgressIndicatorDefaults.smallStrokeWidth,
                colors = ProgressIndicatorDefaults.colors(
                    indicatorColor = if (elapsed < planned * 60) DoneGreen else Accent,
                    trackColor = MaterialTheme.colorScheme.surfaceContainerHigh,
                ),
            )
        }
        Column(
            Modifier.fillMaxSize().padding(horizontal = 26.dp),
            verticalArrangement = Arrangement.spacedBy(0.dp, Alignment.CenterVertically),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(
                timer.title, Modifier.fillMaxWidth().padding(horizontal = 10.dp),
                maxLines = 1, overflow = TextOverflow.Ellipsis, textAlign = TextAlign.Center,
                style = MaterialTheme.typography.bodyMedium,
            )
            Text(formatClock(elapsed), style = MaterialTheme.typography.numeralLarge, fontFamily = Condensed, maxLines = 1)
            Text(
                when {
                    !timer.running -> stringResource(R.string.paused)
                    planned != null -> stringResource(R.string.of_plan, formatMinutes(planned))
                    else -> stringResource(R.string.timer_running)
                },
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                style = MaterialTheme.typography.bodySmall,
            )
            Row(Modifier.padding(top = 4.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                val size = Modifier.size(44.dp)
                FilledTonalIconButton(onClick = onStop, modifier = size) {
                    Icon(painterResource(R.drawable.ic_stop), stringResource(R.string.stop))
                }
                FilledTonalIconButton(onClick = if (timer.running) onPause else onResume, modifier = size) {
                    Icon(
                        painterResource(if (timer.running) R.drawable.ic_pause else R.drawable.ic_play),
                        stringResource(if (timer.running) R.string.pause else R.string.resume),
                    )
                }
                FilledIconButton(onClick = {
                    haptic.performHapticFeedback(HapticFeedbackType.Confirm)
                    onDone()
                }, modifier = size) { Icon(painterResource(R.drawable.ic_check), stringResource(R.string.done)) }
            }
        }
    }
}

/** Секунды таймера; тикает только пока экран виден. */
@Composable
fun rememberElapsed(timer: TaskTimer, now: () -> Long): Int {
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    val elapsed by produceState(timer.elapsedSec(now()), timer) {
        value = timer.elapsedSec(now())
        if (!timer.running) return@produceState
        lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) {
            while (true) {
                value = timer.elapsedSec(now())
                delay(1000 - (now() - (timer.runningSince ?: 0)) % 1000)
            }
        }
    }
    return elapsed
}
