package kz.lifeplan.mobile.widget

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.ColorFilter
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalContext
import androidx.glance.LocalSize
import androidx.glance.action.ActionParameters
import androidx.glance.action.actionParametersOf
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.lazy.LazyColumn
import androidx.glance.appwidget.lazy.items
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.semantics.contentDescription
import androidx.glance.semantics.semantics
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import kz.lifeplan.mobile.PlannerApp
import kz.lifeplan.mobile.R
import kz.lifeplan.mobile.data.DayPlan
import kz.lifeplan.mobile.data.Snapshot
import kz.lifeplan.mobile.data.Task
import kz.lifeplan.mobile.ui.DarkPalette
import kz.lifeplan.mobile.ui.LightPalette
import kz.lifeplan.mobile.ui.MainActivity
import kz.lifeplan.mobile.ui.Palette
import kz.lifeplan.mobile.ui.QuickAddActivity
import kz.lifeplan.shared.Dates
import kz.lifeplan.shared.Importance
import java.time.LocalDate

/** Задачи дня на главном экране: отметить и добавить можно, не открывая приложение. */
class TodayWidget : GlanceAppWidget() {
    override val sizeMode = SizeMode.Exact

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val store = PlannerApp.of(context).store
        store.load()
        provideContent {
            val snap by store.state.collectAsState()
            snap?.let { WidgetContent(it, store.today()) }
        }
    }
}

private fun both(pick: (Palette) -> Color): ColorProvider = androidx.glance.color.ColorProvider(day = pick(LightPalette), night = pick(DarkPalette))

@Composable
fun WidgetContent(snap: Snapshot, today: LocalDate) {
    val context = LocalContext.current
    val plan = DayPlan.of(snap, today, today)
    val tasks = plan.overdue + plan.timed + plan.anytime
    val small = LocalSize.current.height < 110.dp
    Column(GlanceModifier.fillMaxSize().background(both { it.bg }).cornerRadius(24.dp).padding(start = 12.dp, end = 12.dp, top = 8.dp, bottom = 8.dp)) {
        Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Column(GlanceModifier.defaultWeight().padding(start = 4.dp).clickable(actionStartActivity(MainActivity.intent(context)))) {
                Text("${today.dayOfMonth} ${Dates.MONTHS_OF[today.monthValue - 1]}, ${Dates.weekday(today)}", style = TextStyle(both { it.ink }, 16.sp, FontWeight.Bold), maxLines = 1)
                Text(
                    if (plan.total == 0 && plan.overdue.isEmpty()) "Свободный день" else if (tasks.isEmpty()) "Всё сделано" else "Сделано ${plan.done} из ${plan.total}",
                    style = TextStyle(both { it.ink2 }, 13.sp), maxLines = 1,
                )
            }
            Round(R.drawable.ic_mic, "Сказать задачу", { it.surface2 }, { it.ink }, QuickAddActivity.intent(context, today, voice = true))
            Spacer(GlanceModifier.width(8.dp))
            Round(R.drawable.ic_plus, "Новая задача", { it.action }, { it.onAction }, QuickAddActivity.intent(context, today))
        }
        if (!small) {
            Spacer(GlanceModifier.height(6.dp))
            LazyColumn(GlanceModifier.fillMaxSize()) { items(tasks, { it.id.hashCode().toLong() }) { Line(it, snap, today, it in plan.overdue) } }
        }
    }
}

@Composable
private fun Round(icon: Int, label: String, back: (Palette) -> Color, ink: (Palette) -> Color, intent: android.content.Intent) {
    Box(GlanceModifier.size(48.dp).cornerRadius(16.dp).background(both(back)).clickable(actionStartActivity(intent)).semantics { contentDescription = label }, Alignment.Center) {
        Image(ImageProvider(icon), null, GlanceModifier.size(22.dp), colorFilter = ColorFilter.tint(both(ink)))
    }
}

@Composable
private fun Line(t: Task, snap: Snapshot, today: LocalDate, late: Boolean) {
    val color = snap.area(t.areaId)?.color
    Column {
        Row(
            GlanceModifier.fillMaxWidth().background(both { it.surface }).cornerRadius(14.dp).padding(end = 12.dp)
                .clickable(actionStartActivity(MainActivity.intent(LocalContext.current, t.id))),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                GlanceModifier.size(48.dp).clickable(actionRunCallback<ToggleAction>(actionParametersOf(ToggleAction.TASK to t.id))).semantics { contentDescription = "Выполнить: ${t.title}" },
                Alignment.Center,
            ) { Image(ImageProvider(ring(t.importance)), null, GlanceModifier.size(24.dp), colorFilter = ColorFilter.tint(both { it.area(color).main })) }
            Text(t.title, GlanceModifier.defaultWeight(), TextStyle(both { it.ink }, 15.sp, if (t.importance == Importance.MUST) FontWeight.Bold else FontWeight.Normal), maxLines = 2)
            val side = if (late) Dates.relative(t.date!!, today) else t.startTime?.let(Dates::time)
            if (side != null) Text(side, GlanceModifier.padding(start = 8.dp), TextStyle(both { if (late) it.accent else it.ink }, if (late) 13.sp else 16.sp, FontWeight.Bold), maxLines = 1)
        }
        Spacer(GlanceModifier.height(5.dp))
    }
}

private fun ring(i: Importance) = when (i) { Importance.MUST -> R.drawable.ring_must; Importance.NEED -> R.drawable.ring_need; Importance.WANT -> R.drawable.ring_want }

class ToggleAction : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
        parameters[TASK]?.let { PlannerApp.of(context).store.finishTask(it) }
    }

    companion object { val TASK = ActionParameters.Key<String>("task") }
}

class TodayWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget = TodayWidget()
}
