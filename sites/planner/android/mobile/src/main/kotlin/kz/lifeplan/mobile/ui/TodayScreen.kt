package kz.lifeplan.mobile.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kz.lifeplan.mobile.R
import kz.lifeplan.mobile.data.DayPlan
import kz.lifeplan.mobile.data.Goal
import kz.lifeplan.mobile.data.Snapshot
import kz.lifeplan.mobile.data.Task
import kz.lifeplan.mobile.sync.SyncState
import kz.lifeplan.shared.Dates
import kz.lifeplan.shared.Horizon
import kz.lifeplan.shared.Repeat
import kz.lifeplan.shared.TaskStatus
import java.time.LocalDate
import java.time.LocalDateTime

/** Что экран умеет просить. Все действия выполняются сразу, отмена — в плашке снизу. */
interface TodayActions {
    fun day(d: LocalDate)
    fun toggle(t: Task)
    fun open(id: String)
    fun move(tasks: List<Task>, to: LocalDate)
    fun add(day: LocalDate?, parent: Task? = null)
    fun rate(t: Task, rating: Int)
    fun conclude(t: Task)
    fun closeRating()
    fun settings()
    fun connect()
}

private val WEEKDAYS = listOf("пн", "вт", "ср", "чт", "пт", "сб", "вс")

@Composable
fun TodayScreen(snap: Snapshot, day: LocalDate, now: LocalDateTime, justDone: String?, rating: Int?, sync: SyncState, bottom: PaddingValues, act: TodayActions) {
    val p = LocalPalette.current
    val today = now.toLocalDate()
    val plan = remember(snap, day, today, justDone) { DayPlan.of(snap, day, today, justDone) }
    var showDone by rememberSaveable { mutableStateOf(false) }
    val timer = snap.running(now)

    @Composable
    fun row(t: Task, showDate: Boolean = false, movable: Boolean = true) = Column {
        TaskRow(
            t, snap.area(t.areaId), snap.place(t.placeId)?.name, today, DayPlan.isLate(t, now), showDate, timer?.taskId == t.id,
            onToggle = { act.toggle(t) }, onOpen = { act.open(t.id) },
            onMove = if (movable) ({ act.move(listOf(t), maxOf(today, day).plusDays(1)) }) else null,
        )
        if (justDone == t.id && t.status == TaskStatus.DONE) RateStrip(t, rating, act)
    }

    LazyColumn(
        Modifier.fillMaxSize().background(p.bg),
        contentPadding = PaddingValues(bottom = bottom.calculateBottomPadding() + 24.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        item("sky") { SkyHeader(snap, plan, day, now, act) }
        if (sync.status == SyncState.Status.SIGNED_OUT) item("connect") { ConnectCard(act) }
        if (sync.status == SyncState.Status.ERROR) item("error") { Note("Не получилось обменяться с сайтом: ${sync.message}. Записи сохранены на телефоне.") }

        section("overdue", "С прошлых дней", plan.overdue, trailing = { TextLink("Все на сегодня") { act.move(plan.overdue.filter { it.isOpen }, today) } }, accent = true) { row(it, showDate = true) }
        section("timed", "По времени", plan.timed) { row(it) }
        section("anytime", if (plan.timed.isEmpty()) "Задачи" else "В любое время", plan.anytime) { row(it) }

        if (plan.overdue.isEmpty() && plan.timed.isEmpty() && plan.anytime.isEmpty() && plan.finished.isEmpty()) item("empty") {
            Column(Modifier.padded().padding(top = 28.dp, bottom = 12.dp)) {
                Text(if (day == today) "На сегодня ничего нет" else "День свободен", style = Type.title, color = p.ink)
                Spacer(Modifier.height(6.dp))
                Text("Запишите одно дело. Дату и остальное можно добавить потом.", style = Type.body, color = p.ink2)
            }
        }
        item("add") { Box(Modifier.padded().padding(top = 6.dp)) { Dashed(if (day == today) "Добавить на сегодня" else "Добавить на этот день") { act.add(day) } } }

        section("undated", "Без даты", plan.undated) { row(it, movable = false) }

        if (plan.finished.isNotEmpty()) {
            item("doneTitle") {
                Box(Modifier.padded().padding(top = 14.dp).clip(RoundedCornerShape(10.dp)).clickable(role = Role.Button) { showDone = !showDone }) {
                    SectionTitle("Сделано ${plan.finished.size}") { Glyph(R.drawable.ic_chevron_down, if (showDone) "Свернуть" else "Развернуть", 20.dp, p.ink2) }
                }
            }
            if (showDone) items(plan.finished, { "f" + it.id }) { Box(Modifier.padded()) { row(it, movable = false) } }
        }
        if (plan.goals.isNotEmpty()) {
            item("goalsTitle") { Box(Modifier.padded().padding(top = 14.dp)) { SectionTitle("К чему иду") } }
            items(plan.goals, { "g" + it.task.id }) { g -> Box(Modifier.padded()) { GoalRow(g, snap, day, act) } }
        }
    }
}

private fun Modifier.padded() = fillMaxWidth().padding(horizontal = 16.dp)

private fun LazyListScope.section(
    key: String, title: String, tasks: List<Task>, trailing: @Composable () -> Unit = {}, accent: Boolean = false, row: @Composable (Task) -> Unit,
) {
    if (tasks.isEmpty()) return
    item(key) {
        Box(Modifier.padded().padding(top = 14.dp)) {
            SectionTitle(title, if (accent) LocalPalette.current.accent else LocalPalette.current.ink, trailing = trailing)
        }
    }
    items(tasks, { it.id }) { t -> Box(Modifier.animateItem().padded()) { row(t) } }
}

@Composable
private fun SkyHeader(snap: Snapshot, plan: DayPlan, day: LocalDate, now: LocalDateTime, act: TodayActions) {
    val p = LocalPalette.current
    val today = now.toLocalDate()
    val isToday = day == today
    val sky = p.sky(if (isToday) now.toLocalTime() else null)
    val arc = (plan.timed + plan.finished.filter { it.startTime != null && it.status == TaskStatus.DONE })
        .map { ArcItem(it.id, it.startTime!!, it.durationMin, p.area(snap.area(it.areaId)?.color), it.status == TaskStatus.DONE) }

    Column(Modifier.fillMaxWidth().background(sky.brush).statusBarsPadding().padding(bottom = 12.dp)) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 6.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.heightIn(min = 48.dp).clip(RoundedCornerShape(12.dp)).clickable(enabled = !isToday, role = Role.Button) { act.day(today) }.padding(horizontal = 12.dp), Alignment.Center) {
                Text(if (isToday) "Сегодня" else "К сегодня", style = Type.strong, color = sky.ink, textDecoration = if (isToday) null else TextDecoration.Underline)
            }
            Spacer(Modifier.weight(1f))
            GlyphButton(R.drawable.ic_settings, "Настройки", tint = sky.ink, onClick = act::settings)
        }
        DayArc(arc, now.toLocalTime().takeIf { isToday }, sky, p.surface, Modifier.padding(horizontal = 16.dp), past = day < today, dayStart = snap.awake.first, dayEnd = snap.awake.second, onOpen = act::open) {
            Column(Modifier.align(Alignment.BottomCenter).padding(bottom = 10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Text("${day.dayOfMonth}", style = Type.headline.copy(fontSize = 84.sp, lineHeight = 72.sp, fontWeight = FontWeight(800)), color = sky.ink)
                Text("${Dates.MONTHS_OF[day.monthValue - 1]}, ${Dates.weekday(day)}", style = Type.title.copy(fontWeight = FontWeight(600)), color = sky.ink)
            }
        }
        Column(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 10.dp), Arrangement.spacedBy(8.dp), Alignment.CenterHorizontally) {
            val next = if (isToday) plan.next(now.toLocalTime()) else null
            if (next != null) {
                Text(nextLabel(next), style = Type.small, fontWeight = FontWeight(550), color = sky.ink)
                Text(
                    next.task.title, Modifier.clip(RoundedCornerShape(8.dp)).clickable { act.open(next.task.id) }.padding(horizontal = 8.dp),
                    style = Type.headline, color = sky.ink, textAlign = TextAlign.Center, maxLines = 3, overflow = TextOverflow.Ellipsis,
                )
                Row(
                    Modifier.heightIn(min = 48.dp).clip(RoundedCornerShape(14.dp)).background(sky.ink).clickable(role = Role.Button) { act.toggle(next.task) }.padding(horizontal = 20.dp),
                    Arrangement.spacedBy(8.dp), Alignment.CenterVertically,
                ) {
                    Glyph(R.drawable.ic_check, null, 18.dp, sky.onInk)
                    Text("Сделано", style = Type.strong, color = sky.onInk)
                }
            }
            Text(summary(plan), style = Type.small, fontWeight = FontWeight(550), color = sky.ink)
        }
        WeekStrip(snap, day, today, sky, act)
    }
}

private fun nextLabel(n: DayPlan.Next) = when (n.state) {
    DayPlan.Next.State.NOW -> "Сейчас, ещё ${Dates.duration(n.minutes)}"
    DayPlan.Next.State.SOON -> "В ${Dates.time(n.task.startTime!!)}, через ${Dates.duration(n.minutes)}"
    DayPlan.Next.State.FREE -> if (n.minutes > 0) "Можно сейчас, свободно ${Dates.duration(n.minutes)}" else "Можно взяться сейчас"
}

private fun summary(plan: DayPlan) = when {
    plan.total == 0 -> "Свободный день"
    plan.done == plan.total -> "Всё сделано"
    else -> "Сделано ${plan.done} из ${plan.total}" + if (plan.leftMin > 0) ", осталось ${Dates.duration(plan.leftMin)}" else ""
}

@Composable
private fun WeekStrip(snap: Snapshot, day: LocalDate, today: LocalDate, sky: Sky, act: TodayActions) {
    val busy = remember(snap) { snap.tasks.filter { it.isOpen && it.horizon == Horizon.DAY }.mapNotNull { it.date }.toSet() }
    val monday = Dates.periodStart(Horizon.WEEK, day)
    Row(Modifier.fillMaxWidth().padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        GlyphButton(R.drawable.ic_chevron_left, "Прошлая неделя", Modifier.size(width = 32.dp, height = 56.dp), sky.ink, 18.dp) { act.day(day.minusWeeks(1)) }
        for (i in 0..6) {
            val d = monday.plusDays(i.toLong())
            val on = d == day
            val ink = if (on) sky.onInk else sky.ink
            Box(
                Modifier.weight(1f).height(56.dp).clip(RoundedCornerShape(14.dp)).background(if (on) sky.ink else Color.Transparent).clickable(role = Role.Tab) { act.day(d) }
                    .semantics { selected = on; contentDescription = "${Dates.weekday(d)}, ${Dates.dayMonth(d)}" },
                Alignment.Center,
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(WEEKDAYS[i], style = Type.tiny, color = ink)
                    Text("${d.dayOfMonth}", style = Type.time.copy(fontSize = 22.sp, lineHeight = 22.sp), color = ink, textDecoration = if (d == today && !on) TextDecoration.Underline else null)
                }
                if (d in busy) Box(Modifier.align(Alignment.BottomCenter).offset(y = (-4).dp).size(4.dp).background(ink, CircleShape))
            }
        }
        GlyphButton(R.drawable.ic_chevron_right, "Следующая неделя", Modifier.size(width = 32.dp, height = 56.dp), sky.ink, 18.dp) { act.day(day.plusWeeks(1)) }
    }
}

/** Сразу после выполнения: одно касание — оценка, по желанию — вывод. Можно не отвечать. */
@Composable
private fun RateStrip(t: Task, rating: Int?, act: TodayActions) {
    val p = LocalPalette.current
    Column(Modifier.fillMaxWidth().padding(top = 2.dp).clip(RoundedCornerShape(14.dp)).background(p.surface).padding(start = 16.dp, end = 6.dp, bottom = 8.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Как прошло?", Modifier.weight(1f), style = Type.small, fontWeight = FontWeight(600), color = p.ink)
            TextLink("Написать вывод") { act.conclude(t) }
            GlyphButton(R.drawable.ic_x, "Пропустить оценку", size = 18.dp, onClick = act::closeRating)
        }
        RatingRow(rating, Modifier.fillMaxWidth().padding(end = 12.dp)) { act.rate(t, it) }
    }
}

@Composable
private fun GoalRow(g: Goal, snap: Snapshot, day: LocalDate, act: TodayActions) {
    val p = LocalPalette.current
    val c = p.area(snap.area(g.task.areaId)?.color)
    Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(p.surface), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f).clickable { act.open(g.task.id) }.padding(start = 14.dp, end = 6.dp, top = 12.dp, bottom = 12.dp), Arrangement.spacedBy(5.dp)) {
            Text(when (g.task.horizon) { Horizon.WEEK -> "Неделя"; Horizon.MONTH -> "Месяц"; else -> "Год" }, style = Type.tiny, fontWeight = FontWeight(650), color = c.main)
            Text(g.task.title, style = Type.body.copy(lineHeight = 21.sp), fontWeight = FontWeight(600), color = p.ink)
            if (g.total > 0) {
                Box(Modifier.fillMaxWidth().height(6.dp).clip(CircleShape).background(c.soft)) {
                    Box(Modifier.fillMaxWidth(g.done.toFloat() / g.total).fillMaxHeight().clip(CircleShape).background(c.main))
                }
                Text("${g.done} из ${g.total} ${Repeat.plural(g.total, "шага", "шагов", "шагов")}", style = Type.tiny, color = p.ink2)
            } else Text("Пока нет шагов", style = Type.tiny, color = p.ink2)
        }
        GlyphButton(R.drawable.ic_plus, "Добавить шаг: ${g.task.title}") { act.add(day, g.task) }
    }
}

@Composable
private fun ConnectCard(act: TodayActions) {
    val p = LocalPalette.current
    Column(Modifier.padded().padding(top = 12.dp).clip(RoundedCornerShape(14.dp)).background(p.surface).padding(16.dp), Arrangement.spacedBy(10.dp)) {
        Text("Пока всё хранится только на этом телефоне", style = Type.strong, color = p.ink)
        Text("Подключите сайт, и задачи будут одинаковыми на телефоне, компьютере и часах.", style = Type.small, color = p.ink2)
        MainButton("Подключить сайт", onClick = act::connect)
    }
}

@Composable
private fun Note(text: String) = Text(text, Modifier.padded().padding(top = 12.dp), style = Type.small, color = LocalPalette.current.ink2)
