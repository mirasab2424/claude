package kz.lifeplan.mobile.ui

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.speech.RecognizerIntent
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.launch
import kz.lifeplan.mobile.PlannerApp
import kz.lifeplan.mobile.R
import kz.lifeplan.mobile.data.Capture
import kz.lifeplan.mobile.data.Draft
import kz.lifeplan.mobile.data.Picks
import kz.lifeplan.mobile.data.Snapshot
import kz.lifeplan.mobile.data.Task
import kz.lifeplan.mobile.data.Undo
import kz.lifeplan.shared.Dates
import kz.lifeplan.shared.Horizon
import kz.lifeplan.shared.Importance
import kz.lifeplan.shared.QuickToken
import kz.lifeplan.shared.Repeat
import java.time.LocalDate
import java.time.LocalDateTime

/**
 * Быстрый ввод поверх любого экрана: из приложения, виджета, шторки, ярлыка и «Поделиться».
 * Набрал фразу, нажал «Готово» на клавиатуре — записано, можно сразу следующую.
 */
class QuickAddActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val app = PlannerApp.of(this)
        val shared = sharedText(intent)
        val day = intent.getStringExtra(EXTRA_DAY)?.let { if (it == NO_DAY) null else Dates.parseDay(it) } ?: if (intent.getStringExtra(EXTRA_DAY) == NO_DAY) null else app.store.today()
        val parentId = intent.getStringExtra(EXTRA_PARENT)
        setContent {
            PlannerTheme {
                val snap by app.store.state.collectAsStateWithLifecycle()
                val scope = rememberCoroutineScope()
                var undo by remember { mutableStateOf<Undo?>(null) }
                var saved by rememberSaveable { mutableStateOf("") }
                Box(
                    Modifier.fillMaxSize().background(Color(0x66000000)).clickable(remember { MutableInteractionSource() }, null, onClickLabel = "Закрыть") { finish() },
                    Alignment.BottomCenter,
                ) {
                    snap?.let { s ->
                        QuickAddCard(
                            s, LocalDateTime.now(), day, shared, s.task(parentId), saved, intent.getBooleanExtra(EXTRA_VOICE, false) && savedInstanceState == null,
                            onUndo = undo?.let { u -> { scope.launch { u(); undo = null; saved = "" } } },
                        ) { drafts ->
                            app.scope.launch {
                                val now = LocalDateTime.now()
                                val state = app.store.load()
                                // Новый тип из первой строки должен найтись и для второй, поэтому пишем по очереди.
                                val undos = drafts.map { app.store.commit(Capture.ops(it, app.store.load(), now, app.settings.state.value.remindMin, parentId = parentId)) }
                                val text = if (drafts.size == 1) describe(drafts[0], now.toLocalDate()) else "Записано задач: ${drafts.size}"
                                runOnUiThread {
                                    if (shared != null || state.task(parentId) != null) {
                                        Toast.makeText(app, text, Toast.LENGTH_SHORT).show()
                                        finish()
                                    } else {
                                        saved = text
                                        undo = { undos.reversed().forEach { it() } }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    private fun sharedText(intent: Intent): String? {
        val text = when (intent.action) {
            Intent.ACTION_SEND -> listOfNotNull(
                intent.getStringExtra(Intent.EXTRA_SUBJECT) ?: intent.getStringExtra(Intent.EXTRA_TITLE), intent.getStringExtra(Intent.EXTRA_TEXT),
            ).distinct().joinToString("\n")
            Intent.ACTION_PROCESS_TEXT -> intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)?.toString()
            else -> null
        }
        return text?.trim()?.take(20_000)?.ifEmpty { null }
    }

    companion object {
        private const val EXTRA_DAY = "day"
        private const val EXTRA_PARENT = "parent"
        private const val EXTRA_VOICE = "voice"
        private const val NO_DAY = "none"

        fun intent(context: Context, day: LocalDate? = null, parentId: String? = null, voice: Boolean = false): Intent =
            Intent(context, QuickAddActivity::class.java).setAction(Intent.ACTION_INSERT).putExtra(EXTRA_DAY, day?.toString()).putExtra(EXTRA_PARENT, parentId)
                .putExtra(EXTRA_VOICE, voice)
    }
}

fun describe(d: Draft, today: LocalDate): String {
    val day = d.date
    val whenText = when {
        day == null -> "без даты"
        d.task.horizon == Horizon.DAY -> Dates.relative(day, today)
        else -> d.task.horizon.title
    }
    return "Записано: ${d.task.title}, $whenText" + (d.task.startTime?.let { ", ${Dates.time(it)}" } ?: "")
}

@Composable
fun QuickAddCard(
    snap: Snapshot, now: LocalDateTime, openDay: LocalDate?, shared: String?, parent: Task?, saved: String, voice: Boolean,
    onUndo: (() -> Unit)?, onSave: (List<Draft>) -> Unit,
) {
    val p = LocalPalette.current
    val today = now.toLocalDate()
    val sharedList = remember(shared) { shared?.takeIf(Capture::looksLikeList)?.let(Capture::lines) }
    var asList by rememberSaveable { mutableStateOf(sharedList != null) }
    var text by rememberSaveable { mutableStateOf(shared?.let(Capture::single) ?: "") }
    var picks by remember { mutableStateOf(Picks(areaId = parent?.areaId)) }
    var picking by remember { mutableStateOf(false) }
    val focus = remember { FocusRequester() }
    val context = androidx.compose.ui.platform.LocalContext.current
    val draft = remember(text, picks, snap, openDay, now.minute) { Capture.draft(text, picks, snap, now, openDay) }

    val listen = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        if (r.resultCode == Activity.RESULT_OK) r.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()?.let { text = (text.trim() + " " + it).trim() }
    }
    fun speak() {
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ru-RU").putExtra(RecognizerIntent.EXTRA_PROMPT, "Завтра в 18 зал на час")
        runCatching { listen.launch(intent) }.onFailure { Toast.makeText(context, "На телефоне нет распознавания речи", Toast.LENGTH_SHORT).show() }
    }
    fun save() {
        if (asList && sharedList != null) return onSave(sharedList.map { Capture.draft(it, picks, snap, now, openDay) })
        if (draft.task.title.isBlank()) return
        onSave(listOf(draft))
        text = ""
        picks = Picks(areaId = parent?.areaId)
    }
    LaunchedEffect(Unit) { if (voice) speak() else if (!asList) runCatching { focus.requestFocus() } }

    Column(
        Modifier.fillMaxWidth().imePadding().clip(RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp)).background(p.bg)
            .clickable(remember { MutableInteractionSource() }, null, onClick = {}).navigationBarsPadding().verticalScroll(rememberScrollState()).padding(top = 18.dp, bottom = 14.dp),
        Arrangement.spacedBy(12.dp),
    ) {
        if (saved.isNotEmpty()) Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 10.dp), verticalAlignment = Alignment.CenterVertically) {
            Glyph(R.drawable.ic_check, null, 18.dp, p.done)
            Spacer(Modifier.width(8.dp))
            Text(saved, Modifier.weight(1f), style = Type.small, color = p.ink2, maxLines = 2)
            if (onUndo != null) TextLink("Отменить", onUndo)
        }
        if (parent != null) Text("Шаг к цели: ${parent.title}", Modifier.padding(horizontal = 20.dp), style = Type.small, color = p.ink2)

        if (sharedList != null) ChipRow {
            Chip("Отдельные задачи: ${sharedList.size}", asList) { asList = true }
            Chip("Одна задача", !asList) { asList = false }
        }
        if (asList && sharedList != null) Column(Modifier.padding(horizontal = 20.dp).fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(p.surface).padding(14.dp), Arrangement.spacedBy(6.dp)) {
            sharedList.take(6).forEach { Text(it, style = Type.body, color = p.ink, maxLines = 1) }
            if (sharedList.size > 6) Text("и ещё ${sharedList.size - 6}", style = Type.small, color = p.ink2)
        } else Row(
            Modifier.padding(horizontal = 16.dp).fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(p.surface).padding(start = 16.dp, end = 4.dp).heightIn(min = 60.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            PlainField(
                text, { text = it }, if (parent != null) "Следующий шаг" else "Завтра в 18 зал на час", Type.body.copy(fontSize = Type.title.fontSize * 0.8), Modifier.weight(1f).padding(vertical = 16.dp).focusRequester(focus),
                keyboard = KeyboardOptions(KeyboardCapitalization.Sentences, imeAction = ImeAction.Done), actions = KeyboardActions(onDone = { save() }), singleLine = shared == null,
            )
            GlyphButton(R.drawable.ic_mic, "Сказать голосом", tint = p.ink2) { speak() }
        }

        val said = draft.task.tokens.filter { it.kind != QuickToken.Kind.COMMAND }
        if (said.isNotEmpty() && !asList) ChipRow {
            // Понятое из фразы. Касание возвращает слова в название.
            said.forEach { t ->
                Row(
                    Modifier.heightIn(min = 44.dp).clip(RoundedCornerShape(12.dp)).background(p.accentSoft).clickable(onClickLabel = "Оставить в названии") { picks = picks.copy(ignore = picks.ignore + t.text) }.padding(horizontal = 12.dp),
                    Arrangement.spacedBy(6.dp), Alignment.CenterVertically,
                ) {
                    Text(meaning(t, draft, today), style = Type.small, color = p.ink)
                    Glyph(R.drawable.ic_x, null, 14.dp, p.ink2)
                }
            }
        }
        if (text.isEmpty() && !asList && parent == null) {
            val often = remember(snap) { Capture.suggestions(snap) }
            if (often.isNotEmpty()) ChipRow { often.forEach { t -> Chip(t.title, false, icon = R.drawable.ic_repeat) { text = t.title } } }
        }

        if (draft.task.horizon == Horizon.DAY) ChipRow {
            val d = draft.date
            fun pick(x: LocalDate?) { picks = picks.copy(day = Picks.Day(x)) }
            Chip("Сегодня", d == today) { pick(today) }
            Chip("Завтра", d == today.plusDays(1)) { pick(today.plusDays(1)) }
            val other = d?.takeIf { it != today && it != today.plusDays(1) }
            Chip(other?.let { capital(Dates.relative(it, today)) } ?: "Другой день", other != null, icon = R.drawable.ic_calendar_days) { picking = true }
            Chip("Без даты", d == null) { pick(null) }
        }
        ChipRow { Importance.entries.forEach { i -> Chip(capital(i.title), draft.importance == i) { picks = picks.copy(importance = i) } } }
        ChipRow {
            snap.areas.forEach { a -> Chip(a.name, draft.areaId == a.id, icon = areaIcon(a.icon), color = p.area(a.color)) { picks = picks.copy(areaId = a.id) } }
        }
        MainButton(
            if (asList && sharedList != null) "Записать все" else "Записать", Modifier.fillMaxWidth().padding(horizontal = 16.dp),
            enabled = asList || draft.task.title.isNotBlank(), onClick = ::save,
        )
    }
    if (picking) PickDate(draft.date ?: today, { picking = false }) { picks = picks.copy(day = Picks.Day(it)) }
}

/** Как понята часть фразы: «в 7» показываем как «19:00», чтобы ошибку было видно до записи. */
private fun meaning(t: QuickToken, d: Draft, today: LocalDate): String = when (t.kind) {
    QuickToken.Kind.DATE, QuickToken.Kind.HORIZON -> d.date?.let { if (d.task.horizon == Horizon.DAY) capital(Dates.relative(it, today)) else "${capital(d.task.horizon.title)}, с ${Dates.dayMonth(it)}" } ?: t.text
    QuickToken.Kind.TIME -> d.task.startTime?.let(Dates::time) ?: t.text
    QuickToken.Kind.DURATION -> d.durationMin?.let(Dates::duration) ?: t.text
    QuickToken.Kind.REPEAT -> Repeat.parse(d.task.repeatRule)?.describe()?.let(::capital) ?: t.text
    QuickToken.Kind.IMPORTANCE -> capital(d.importance.title)
    else -> t.text
}
