package kz.lifeplan.mobile.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import kotlinx.serialization.json.JsonElement
import kz.lifeplan.mobile.R
import kz.lifeplan.mobile.data.Snapshot
import kz.lifeplan.mobile.data.Task
import kz.lifeplan.mobile.data.fields
import kz.lifeplan.shared.Dates
import kz.lifeplan.shared.Horizon
import kz.lifeplan.shared.Importance
import kz.lifeplan.shared.Repeat
import java.time.Duration
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime

interface TaskActions {
    fun toggle(t: Task)
    fun skip(t: Task)
    fun update(id: String, patch: Map<String, JsonElement>)
    fun move(tasks: List<Task>, to: LocalDate)
    fun comment(t: Task, text: String, rating: Int?)
    fun timer(t: Task, start: Boolean)
    fun remove(t: Task)
    fun open(id: String)
}

private val DURATIONS = listOf(10, 15, 20, 30, 45, 60, 90, 120)
private val REMINDERS = listOf(0, 5, 10, 15, 30, 60)

/** Карточка задачи. Кнопки «Сохранить» нет: всё записывается сразу. */
@Composable
fun TaskCard(snap: Snapshot, task: Task, now: LocalDateTime, act: TaskActions, focusComment: Boolean = false, scroll: Boolean = true) {
    val p = LocalPalette.current
    val today = now.toLocalDate()
    val area = snap.area(task.areaId)
    var picking by remember { mutableStateOf("") }
    val running = snap.running(now)?.takeIf { it.taskId == task.id }

    Column(
        (if (scroll) Modifier.verticalScroll(rememberScrollState()) else Modifier).fillMaxWidth().padding(bottom = 24.dp),
        Arrangement.spacedBy(18.dp),
    ) {
        Row(Modifier.padding(start = 10.dp, end = 20.dp), verticalAlignment = Alignment.CenterVertically) {
            TaskCheck(task.importance, task.status, p.area(area?.color).main, task.title) { act.toggle(task) }
            AutoField(task.id + "title", task.title, "Название", Type.title, Modifier.weight(1f), oneLine = true) { if (it.isNotBlank()) act.update(task.id, fields("title" to it.trim().take(300))) }
        }

        Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp), Arrangement.spacedBy(8.dp), Alignment.CenterVertically) {
            if (running != null) MainButton("Стоп, ${elapsed(running.startedAt, now)}", Modifier.weight(1f), R.drawable.ic_square) { act.timer(task, false) }
            else MainButton("Начать", Modifier.weight(1f), R.drawable.ic_play, quiet = true, enabled = task.isOpen) { act.timer(task, true) }
            MainButton(if (task.isOpen) "Готово" else "Вернуть", Modifier.weight(1f), if (task.isOpen) R.drawable.ic_check else R.drawable.ic_undo_2, quiet = running != null || !task.isOpen) { act.toggle(task) }
        }
        snap.spentMin(task.id)?.let { spent ->
            val plan = task.durationMin?.let { " из ${Dates.duration(it)} по плану" } ?: ""
            Text("Потрачено ${Dates.duration(spent)}$plan", Modifier.padding(horizontal = 20.dp), style = Type.small, color = p.ink2)
        }

        if (!task.isOpen) Conclusions(snap, task, act, focusComment)

        Block("Заметки") {
            Box(Modifier.padding(horizontal = 20.dp).fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(p.surface).padding(14.dp)) {
                AutoField(task.id + "notes", task.notes, "Что поможет сделать", Type.body, Modifier.fillMaxWidth().heightIn(min = 48.dp)) { act.update(task.id, fields("notes" to it)) }
            }
        }

        if (task.horizon == Horizon.DAY) {
            Block("Когда") {
                ChipFlow {
                    Chip("Сегодня", task.date == today) { act.move(listOf(task), today) }
                    Chip("Завтра", task.date == today.plusDays(1)) { act.move(listOf(task), today.plusDays(1)) }
                    val other = task.date?.takeIf { it != today && it != today.plusDays(1) }
                    Chip(other?.let { capital(Dates.relative(it, today)) } ?: "Другой день", other != null, icon = R.drawable.ic_calendar_days) { picking = "date" }
                    Chip(task.startTime?.let(Dates::time) ?: "Время", task.startTime != null, icon = R.drawable.ic_clock) { picking = "time" }
                }
                task.repeatRule?.let { rule ->
                    Text("Повторяется: ${Repeat.parse(rule)?.describe() ?: "по особому правилу"}", Modifier.padding(start = 20.dp, top = 8.dp, end = 20.dp), style = Type.small, color = p.ink2)
                }
            }
            if (task.startTime != null) Block("Напомнить") {
                ChipFlow {
                    Chip("Нет", task.remindMin == null) { act.update(task.id, fields("remind_min" to null)) }
                    (REMINDERS + listOfNotNull(task.remindMin)).distinct().sorted().forEach { m ->
                        Chip(if (m == 0) "В начале" else "За ${Dates.duration(m)}", task.remindMin == m) { act.update(task.id, fields("remind_min" to m)) }
                    }
                }
            }
        } else {
            val until = when (task.horizon) { Horizon.WEEK -> "на неделю"; Horizon.MONTH -> "на месяц"; else -> "на год" }
            Text("Цель $until" + (task.date?.let { ", с ${Dates.dayMonth(Dates.periodStart(task.horizon, it))}" } ?: ""), Modifier.padding(horizontal = 20.dp), style = Type.small, color = p.ink2)
        }
        Block("Важность") {
            ChipFlow { Importance.entries.forEach { i -> Chip(capital(i.title), task.importance == i) { act.update(task.id, fields("importance" to i.name.lowercase())) } } }
        }
        Block("Тип") {
            ChipFlow {
                snap.areas.forEach { a ->
                    val on = a.id == task.areaId
                    Chip(a.name, on, icon = areaIcon(a.icon), color = p.area(a.color)) { act.update(task.id, fields("area_id" to if (on) null else a.id)) }
                }
            }
        }
        Block("Сколько займёт") {
            ChipFlow {
                (DURATIONS + listOfNotNull(task.durationMin)).distinct().sorted().forEach { m ->
                    val on = task.durationMin == m
                    Chip(Dates.duration(m), on) { act.update(task.id, fields("duration_min" to if (on) null else m)) }
                }
            }
        }
        val parent = snap.task(task.parentId)
        val place = snap.place(task.placeId)
        if (parent != null || place != null) Column(Modifier.padding(horizontal = 10.dp)) {
            parent?.let { TextLink("Шаг к цели: ${it.title}") { act.open(it.id) } }
            place?.let {
                Row(Modifier.padding(horizontal = 10.dp), Arrangement.spacedBy(6.dp), Alignment.CenterVertically) {
                    Glyph(R.drawable.ic_map_pin, null, 16.dp, p.ink2)
                    Text(it.name, style = Type.small, color = p.ink2)
                }
            }
        }
        if (task.isOpen) Conclusions(snap, task, act, focusComment)

        Row(Modifier.padding(horizontal = 10.dp), verticalAlignment = Alignment.CenterVertically) {
            task.number?.let { Text("№ $it", Modifier.padding(horizontal = 10.dp), style = Type.small, color = p.ink3) }
            if (task.isTest) Text("Тестовая запись", Modifier.padding(horizontal = 10.dp), style = Type.small, color = p.ink3)
            Spacer(Modifier.weight(1f))
            if (task.isOpen) TextLink("Пропустить") { act.skip(task) }
            TextLink("Удалить") { act.remove(task) }
        }
    }

    if (picking == "date") PickDate(task.date ?: today, { picking = "" }) { act.move(listOf(task), it) }
    if (picking == "time") PickTime(
        task.startTime ?: LocalTime.of(minOf(now.hour + 1, 23), 0), { picking = "" },
        onClear = if (task.startTime != null) ({ act.update(task.id, fields("start_time" to null, "remind_min" to null)) }) else null,
    ) { t ->
        act.update(task.id, fields("start_time" to Dates.time(t)) + (if (task.date == null) fields("date" to today) else emptyMap()) + if (task.startTime == null) fields("remind_min" to 10) else emptyMap())
    }
}

/** Выводы: пишутся после выполнения и нужны для анализа. */
@Composable
private fun Conclusions(snap: Snapshot, task: Task, act: TaskActions, focus: Boolean) {
    val p = LocalPalette.current
    val list = remember(snap, task.id) { snap.comments.filter { it.taskId == task.id }.sortedBy { it.createdAt } }
    var text by rememberSaveable(task.id) { mutableStateOf("") }
    val focusRequester = remember { FocusRequester() }
    if (focus) LaunchedEffect(task.id) { delay(300); runCatching { focusRequester.requestFocus() } }
    Block("Выводы") {
        Column(Modifier.padding(horizontal = 20.dp), Arrangement.spacedBy(8.dp)) {
            if (!task.isOpen && list.none { it.rating != null }) RatingRow(null, Modifier.fillMaxWidth()) { act.comment(task, "", it) }
            for (c in list) Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(p.surface).padding(14.dp)) {
                c.rating?.let { Text(RATINGS[it.coerceIn(1, 5) - 1], style = Type.small, fontWeight = FontWeight(600), color = p.ink) }
                if (c.body.isNotBlank()) Text(c.body, style = Type.body, color = p.ink)
            }
            Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(p.surface).padding(start = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                PlainField(text, { text = it }, "Что получилось, что изменить", Type.body, Modifier.weight(1f).padding(vertical = 13.dp).focusRequester(focusRequester))
                GlyphButton(R.drawable.ic_send, "Записать вывод", tint = if (text.isBlank()) p.ink3 else p.accent) {
                    if (text.isNotBlank()) { act.comment(task, text, null); text = "" }
                }
            }
        }
    }
}

@Composable
private fun Block(title: String, content: @Composable () -> Unit) = Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
    Text(title, Modifier.padding(horizontal = 20.dp), style = Type.small, fontWeight = FontWeight(600), color = LocalPalette.current.ink2)
    content()
}

@Composable
fun PlainField(
    value: String, onChange: (String) -> Unit, hint: String, style: TextStyle, modifier: Modifier = Modifier, singleLine: Boolean = false,
    keyboard: KeyboardOptions = KeyboardOptions(KeyboardCapitalization.Sentences), actions: androidx.compose.foundation.text.KeyboardActions = androidx.compose.foundation.text.KeyboardActions.Default,
) {
    val p = LocalPalette.current
    BasicTextField(
        value, onChange, modifier, textStyle = style.copy(color = p.ink), singleLine = singleLine, cursorBrush = SolidColor(p.accent),
        keyboardOptions = keyboard, keyboardActions = actions,
        decorationBox = { inner -> Box { if (value.isEmpty()) Text(hint, style = style, color = p.ink3); inner() } },
    )
}

/** Поле, которое сохраняется само: через секунду тишины и при закрытии. Правка с сайта не сбивает набор. */
@Composable
private fun AutoField(key: String, value: String, hint: String, style: TextStyle, modifier: Modifier = Modifier, oneLine: Boolean = false, onSave: (String) -> Unit) {
    var text by rememberSaveable(key) { mutableStateOf(value) }
    var saved by rememberSaveable(key) { mutableStateOf(value) }
    if (value != saved && text == saved) { text = value; saved = value }
    val save by rememberUpdatedState(onSave)
    fun flush() { if (text != saved) { saved = text; save(text) } }
    LaunchedEffect(text) { delay(1000); flush() }
    DisposableEffect(key) { onDispose { flush() } }
    PlainField(text, { text = if (oneLine) it.replace('\n', ' ') else it }, hint, style, modifier)
}

fun elapsed(startedAt: String, now: LocalDateTime): String {
    val start = Dates.parseStamp(startedAt)?.atZone(java.time.ZoneId.systemDefault())?.toLocalDateTime() ?: return "0:00"
    val s = Duration.between(start, now).seconds.coerceAtLeast(0)
    return if (s >= 3600) "%d:%02d:%02d".format(s / 3600, s / 60 % 60, s % 60) else "%d:%02d".format(s / 60, s % 60)
}

