package kz.lifeplan.mobile

import androidx.activity.ComponentActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performImeAction
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.unit.dp
import com.github.takahirom.roborazzi.captureRoboImage
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.JsonElement
import kz.lifeplan.mobile.data.Capture
import kz.lifeplan.mobile.data.Draft
import kz.lifeplan.mobile.data.Picks
import kz.lifeplan.mobile.data.Snapshot
import kz.lifeplan.mobile.data.Task
import kz.lifeplan.mobile.data.fields
import kz.lifeplan.mobile.sync.Session
import kz.lifeplan.mobile.sync.SyncState
import kz.lifeplan.mobile.ui.BottomBar
import kz.lifeplan.mobile.ui.ConnectScreen
import kz.lifeplan.mobile.ui.LocalPalette
import kz.lifeplan.mobile.ui.PlannerTheme
import kz.lifeplan.mobile.ui.QuickAddCard
import kz.lifeplan.mobile.ui.SettingsActions
import kz.lifeplan.mobile.ui.SettingsScreen
import kz.lifeplan.mobile.ui.Tab
import kz.lifeplan.mobile.ui.TaskActions
import kz.lifeplan.mobile.ui.TaskCard
import kz.lifeplan.mobile.ui.TodayActions
import kz.lifeplan.mobile.ui.TodayScreen
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.time.LocalDate
import java.time.LocalDateTime

/** Экраны на вымышленных данных. Снимки складываются в build/screens. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w384dp-h832dp-420dpi")
class ScreensTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()
    private val now = LocalDateTime.of(2026, 12, 28, 10, 0)
    private val events = mutableListOf<String>()

    private val act = object : TodayActions, TaskActions, SettingsActions {
        override fun day(d: LocalDate) { events += "day $d" }
        override fun toggle(t: Task) { events += "toggle ${t.title}" }
        override fun open(id: String) { events += "open" }
        override fun move(tasks: List<Task>, to: LocalDate) { events += "move ${tasks.size} $to" }
        override fun add(day: LocalDate?, parent: Task?) { events += "add $day" }
        override fun rate(t: Task, rating: Int) { events += "rate $rating" }
        override fun conclude(t: Task) = Unit
        override fun closeRating() = Unit
        override fun settings() = Unit
        override fun connect() = Unit
        override fun skip(t: Task) = Unit
        override fun update(id: String, patch: Map<String, JsonElement>) { events += "update $patch" }
        override fun comment(t: Task, text: String, rating: Int?) { events += "comment $text $rating" }
        override fun timer(t: Task, start: Boolean) { events += "timer $start" }
        override fun remove(t: Task) = Unit
        override fun back() = Unit
        override fun logout() = Unit
        override fun sync() = Unit
        override fun save(s: PhoneSettings) { events += "save $s" }
        override fun webSettings() = Unit
        override fun allowNotifications() = Unit
        override fun allowBackground() = Unit
        override fun addWidget() = Unit
        override fun addTile() = Unit
        override fun showInCalendar(on: Boolean) = Unit
    }

    private fun data(): Snapshot {
        val store = testStore()
        runTest {
            suspend fun add(phrase: String) = store.commit(Capture.ops(Capture.draft(phrase, Picks(), store.load(), now), store.load(), now, 10))
            val (goal) = store.createTask(fields("title" to "Тест: три тренировки за неделю", "horizon" to "week", "date" to "2026-12-28", "importance" to "must", "area_id" to kz.lifeplan.shared.Uuids.area("sport")))
            add("Тест: пробежка 5 км | сегодня 07:30 | 40 мин | !! | #спорт // Разминка 5 минут")
            add("Тест: созвон по проекту | 11:00 | 30 мин | #работа")
            add("Тест: силовая тренировка | 18:30 | 60 мин | !! | #спорт | каждый понедельник")
            add("Тест: 20 новых слов | сегодня | 20 мин | #знание")
            add("Тест: разобрать урок по Vue и записать, что было непонятно | сегодня | #навык | хочется")
            add("Тест: позвонить родным | вчера | #люди")
            val run = store.load().tasks.first { "пробежка" in it.title }
            store.updateTask(run.id, fields("parent_id" to goal))
            store.finishTask(run.id)
            store.startTimer(store.load().tasks.first { "20 новых" in it.title }.id)
        }
        return store.state.value!!
    }

    private fun show(name: String, dark: Boolean = false, content: @Composable () -> Unit) {
        rule.setContent { PlannerTheme(dark) { Box(Modifier.fillMaxSize().background(LocalPalette.current.bg)) { content() } } }
        rule.onRoot().captureRoboImage("build/screens/$name.png")
    }

    private val signedIn = SyncState(SyncState.Status.IDLE)

    @Composable private fun Today(snap: Snapshot, at: LocalDateTime = now, done: String? = null) = Box(Modifier.fillMaxSize()) {
        TodayScreen(snap, at.toLocalDate(), at, done, 4, signedIn, PaddingValues(bottom = 64.dp), act)
        BottomBar(Tab.TODAY, Modifier.align(Alignment.BottomCenter), {}, {})
    }

    @Test fun today() = show("today") { Today(data()) }
    @Test fun todayNight() = show("today-dark", dark = true) { Today(data(), now.withHour(18)) }
    @Test @Config(qualifiers = "w384dp-h1500dp-420dpi") fun todayLong() {
        val snap = data()
        show("today-long") { Today(snap, now.withHour(22), snap.tasks.first { "пробежка" in it.title }.id) }
    }
    @Test fun todayEmpty() = show("today-empty") { TodayScreen(Snapshot(), TODAY, now, null, null, SyncState(SyncState.Status.SIGNED_OUT), PaddingValues(), act) }

    @Test @Config(qualifiers = "w384dp-h1300dp-420dpi") fun task() {
        val snap = data()
        show("task") { TaskCard(snap, snap.tasks.first { "силовая" in it.title }, now, act) }
        rule.onNodeWithText("Готово").performClick()
        rule.onNodeWithText("Завтра").performClick()
        assertEquals(listOf("toggle Тест: силовая тренировка", "move 1 2026-12-29"), events)
    }

    @Composable private fun Quick(snap: Snapshot, shared: String? = null, saved: String = "", onSave: (List<Draft>) -> Unit = {}) =
        Box(Modifier.fillMaxSize().background(Color(0x66000000)), Alignment.BottomCenter) { QuickAddCard(snap, now, TODAY, shared, null, saved, false, null, onSave) }

    @Test fun quickAdd() {
        var got: List<Draft> = emptyList()
        val snap = data()
        rule.setContent { PlannerTheme { Quick(snap) { got = it } } }
        rule.onNodeWithText("Завтра в 18 зал на час").performTextInput("завтра в 7 вечера бассейн на час !!")
        rule.onRoot().captureRoboImage("build/screens/quick-add.png")
        rule.onNodeWithText("завтра в 7 вечера бассейн на час !!").performImeAction()
        rule.waitForIdle()
        assertEquals("Бассейн", got.single().task.title)
        assertEquals(TODAY.plusDays(1), got.single().date)
        // Поле очищено и ждёт следующую задачу.
        rule.onNodeWithText("Завтра в 18 зал на час").assertExists()
    }

    @Test fun quickAddList() = show("quick-add-list") { Quick(data(), "- молоко\n- хлеб\n- сыр") }

    @Test @Config(qualifiers = "w384dp-h1300dp-420dpi") fun settings() = show("settings") { SettingsScreen(Session.Info(true, "Проверка", "https://example.com"), signedIn, PhoneSettings(), false, true, act) }
    @Test fun connect() = show("connect") { ConnectScreen("https://example.com", false, "Код не подошёл или устарел, получите новый на сайте", {}, {}, {}, {}, { _, _ -> }) }

    @Test fun `отметка с экрана`() {
        show("today-tap") { Today(data()) }
        rule.onNodeWithContentDescription("Выполнить: Тест: позвонить родным (нужно)").performClick()
        assertEquals(listOf("toggle Тест: позвонить родным"), events)
    }
}
