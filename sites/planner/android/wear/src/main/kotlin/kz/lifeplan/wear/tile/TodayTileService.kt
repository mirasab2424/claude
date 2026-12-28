package kz.lifeplan.wear.tile

import android.content.ComponentName
import androidx.wear.protolayout.ActionBuilders.launchAction
import androidx.wear.protolayout.DimensionBuilders.dp
import androidx.wear.protolayout.DimensionBuilders.expand
import androidx.wear.protolayout.DimensionBuilders.weight
import androidx.wear.protolayout.LayoutElementBuilders.Column
import androidx.wear.protolayout.LayoutElementBuilders.HORIZONTAL_ALIGN_START
import androidx.wear.protolayout.LayoutElementBuilders.LayoutElement
import androidx.wear.protolayout.LayoutElementBuilders.Row
import androidx.wear.protolayout.LayoutElementBuilders.Spacer
import androidx.wear.protolayout.LayoutElementBuilders.TEXT_ALIGN_START
import androidx.wear.protolayout.ActionBuilders.stringExtra
import androidx.wear.protolayout.TimelineBuilders.Timeline
import androidx.wear.protolayout.layout.androidImageResource
import androidx.wear.protolayout.layout.imageResource
import androidx.wear.protolayout.material3.ButtonColors
import androidx.wear.protolayout.material3.MaterialScope
import androidx.wear.protolayout.material3.Typography
import androidx.wear.protolayout.material3.button
import androidx.wear.protolayout.material3.icon
import androidx.wear.protolayout.material3.iconButton
import androidx.wear.protolayout.material3.iconEdgeButton
import androidx.wear.protolayout.material3.primaryLayout
import androidx.wear.protolayout.material3.text
import androidx.wear.protolayout.modifiers.LayoutModifier
import androidx.wear.protolayout.modifiers.clickable
import androidx.wear.protolayout.modifiers.contentDescription
import androidx.wear.protolayout.modifiers.loadAction
import androidx.wear.protolayout.types.LayoutColor
import androidx.wear.protolayout.types.layoutString
import androidx.wear.tiles.Material3TileService
import androidx.wear.tiles.RequestBuilders.TileRequest
import androidx.wear.tiles.TileBuilders.Tile
import androidx.wear.tiles.tile
import java.time.Instant
import java.time.LocalTime
import kotlin.time.Duration.Companion.minutes
import kz.lifeplan.shared.watch.WatchDay
import kz.lifeplan.shared.watch.WatchTask
import kz.lifeplan.wear.MainActivity
import kz.lifeplan.wear.R
import kz.lifeplan.wear.planner
import kz.lifeplan.wear.ui.TileColors
import kz.lifeplan.wear.ui.colorOf
import kz.lifeplan.wear.ui.ring
import kz.lifeplan.wear.whenText

/** Плитка: два ближайших дела, у каждого галочка в одно касание, внизу микрофон. */
class TodayTileService : Material3TileService(allowDynamicTheme = false, defaultColorScheme = TileColors) {

    override suspend fun MaterialScope.tileResponse(requestParams: TileRequest): Tile {
        val repo = planner.repo
        TileClick.parse(requestParams.currentState.lastClickableId)?.let { repo.markDoneFromTile(it.taskId, it.clickId) }
        val day = repo.state.value.day(repo.today(), repo.zone())
        val now = Instant.ofEpochMilli(repo.now()).atZone(repo.zone()).toLocalTime()
        return tile(
            timeline = Timeline.fromLayoutElement(layout(day, now, stamp = repo.now())),
            // «Ближайшее» зависит от времени, поэтому изредка пересчитываем.
            freshness = 30.minutes,
            // Без непустой версии часы со старым отрисовщиком не находят значки плитки.
            resourcesVersion = "1",
        )
    }

    private fun MaterialScope.layout(day: WatchDay, now: LocalTime, stamp: Long): LayoutElement {
        val tasks = tileTasks(day, now)
        return primaryLayout(
            titleSlot = {
                text((if (day.total == 0) getString(R.string.today) else getString(R.string.tile_progress, day.doneCount, day.total)).layoutString)
            },
            mainSlot = {
                if (tasks.isEmpty()) {
                    text(
                        getString(if (day.total > 0) R.string.all_done else R.string.no_tasks).layoutString,
                        typography = Typography.BODY_LARGE, maxLines = 3, color = colorScheme.onSurface,
                    )
                } else {
                    Column.Builder().setWidth(expand()).setHeight(expand()).apply {
                        tasks.forEachIndexed { i, task ->
                            if (i > 0) addContent(Spacer.Builder().setHeight(dp(4f)).build())
                            addContent(taskRow(task, stamp))
                        }
                    }.build()
                }
            },
            bottomSlot = {
                iconEdgeButton(
                    onClick = open(MainActivity.ACTION_VOICE),
                    modifier = LayoutModifier.contentDescription(getString(R.string.add_by_voice)),
                    iconContent = { icon(imageResource(androidImageResource(R.drawable.ic_mic))) },
                )
            },
            onClick = open(MainActivity.ACTION_TODAY),
        )
    }

    private fun MaterialScope.taskRow(task: WatchTask, stamp: Long): LayoutElement {
        val accent = LayoutColor(planner.repo.state.value.areas.colorOf(task))
        val surface = colorScheme.surfaceContainer
        val details = task.whenText(planner.repo.today())
        return Row.Builder().setWidth(expand()).setHeight(weight(1f))
            .addContent(
                iconButton(
                    onClick = clickable(loadAction(), TileClick(task.id, stamp.toString()).id),
                    modifier = LayoutModifier.contentDescription(getString(R.string.mark_done, task.title)),
                    width = dp(48f), height = expand(),
                    colors = ButtonColors(containerColor = surface, iconColor = accent),
                    iconContent = { icon(imageResource(androidImageResource(task.importance.ring))) },
                ),
            )
            .addContent(Spacer.Builder().setWidth(dp(4f)).build())
            .addContent(
                button(
                    onClick = open(MainActivity.ACTION_TASK, task.id),
                    width = expand(), height = expand(),
                    colors = ButtonColors(
                        containerColor = surface, labelColor = colorScheme.onSurface, secondaryLabelColor = accent,
                    ),
                    labelContent = {
                        text(
                            task.title.layoutString,
                            maxLines = 2, alignment = TEXT_ALIGN_START,
                        )
                    },
                    secondaryLabelContent = details.takeIf { it.isNotEmpty() }?.let { d -> { text(d.layoutString) } },
                    horizontalAlignment = HORIZONTAL_ALIGN_START,
                ),
            )
            .build()
    }

    private fun open(action: String, taskId: String? = null) = clickable(
        action = launchAction(
            ComponentName(this, MainActivity::class.java),
            buildMap {
                put(MainActivity.EXTRA_ACTION, stringExtra(action))
                taskId?.let { put(MainActivity.EXTRA_TASK, stringExtra(it)) }
            },
        ),
        id = "open:$action:${taskId.orEmpty()}",
    )
}

/** Что показать на плитке: ближайшее дело, затем остальные по порядку дня. */
internal fun tileTasks(day: WatchDay, now: LocalTime): List<WatchTask> {
    val next = day.next(now) ?: return emptyList()
    val rest = (day.open + day.overdue).filter { it.id != next.id }
    // После ближайшего полезнее то, что ещё впереди, чем пропущенное утром.
    val later = rest.filter { t -> t.startTime?.let { it >= now.toString().take(5) } ?: true }
    return (listOf(next) + later + rest).distinctBy { it.id }.take(2)
}

/** Нажатие «готово»; отметка времени отличает новое нажатие от повторного запроса плитки. */
internal data class TileClick(val taskId: String, val clickId: String) {
    val id: String get() = "$PREFIX$taskId:$clickId"

    companion object {
        private const val PREFIX = "done:"

        fun parse(id: String?): TileClick? {
            if (id == null || !id.startsWith(PREFIX)) return null
            val rest = id.removePrefix(PREFIX)
            return TileClick(rest.substringBeforeLast(':', ""), rest.substringAfterLast(':')).takeIf { it.taskId.isNotEmpty() }
        }
    }
}
