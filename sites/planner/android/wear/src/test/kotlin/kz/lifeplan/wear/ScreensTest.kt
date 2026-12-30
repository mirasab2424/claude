package kz.lifeplan.wear

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeUp
import androidx.wear.compose.material3.AppScaffold
import com.github.takahirom.roborazzi.captureRoboImage
import kz.lifeplan.shared.watch.SetStatusOp
import kz.lifeplan.shared.watch.WatchStatus
import kz.lifeplan.wear.data.WatchState
import kz.lifeplan.wear.timer.TaskTimer
import kz.lifeplan.wear.ui.AddedScreen
import kz.lifeplan.wear.ui.PlannerTheme
import kz.lifeplan.wear.ui.TaskScreen
import kz.lifeplan.wear.ui.TimerScreen
import kz.lifeplan.wear.ui.TodayScreen
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.ParameterizedRobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Снимки экранов для обоих размеров Watch 8 и крупного шрифта: `./gradlew :wear:recordRoborazziDebug`. */
@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(application = android.app.Application::class)
class ScreensTest(private val device: Device) {
    data class Device(val name: String, val qualifiers: String, val fontScale: Float = 1f) {
        override fun toString() = name
    }

    companion object {
        private fun q(dp: Int) = "ru-w${dp}dp-h${dp}dp-small-notlong-round-watch-320dpi-keyshidden-nonav"

        // 40 мм: 438 px, 44 мм: 480 px.
        @JvmStatic @ParameterizedRobolectricTestRunner.Parameters(name = "{0}")
        fun devices() = listOf(Device("40mm", q(219)), Device("44mm", q(240)), Device("40mm-large-text", q(219), 1.24f))
    }

    @get:Rule val compose = createComposeRule()

    private fun show(content: @Composable () -> Unit) {
        RuntimeEnvironment.setQualifiers("+" + device.qualifiers)
        RuntimeEnvironment.setFontScale(device.fontScale)
        compose.setContent { PlannerTheme { AppScaffold(timeText = {}) { content() } } }
    }

    private fun shot(name: String) = compose.onRoot().captureRoboImage("build/screens/${device.name}/$name.png")

    private val toggled = mutableListOf<String>()
    private val opened = mutableListOf<String>()

    private fun showToday(state: WatchState) = show {
        TodayScreen(state, TODAY, ZONE, { at("12:00") }, { toggled += it }, { opened += it }, {}, {}, {})
    }

    @Test fun today() {
        showToday(sampleState())
        shot("today")
        compose.onRoot().performTouchInput { swipeUp() }
        compose.waitForIdle()
        shot("today-end")
    }

    @Test fun oneTapMarksAndTitleOpens() {
        showToday(sampleState())
        compose.onNodeWithContentDescription("Отметить сделанным: Тренировка в зале").performClick()
        compose.onNodeWithText("Тренировка в зале").performClick()
        assertEquals(listOf("gym"), toggled)
        assertEquals(listOf("gym"), opened)
    }

    @Test fun listStaysInPlaceAfterTick() {
        var state by mutableStateOf(sampleState())
        show {
            TodayScreen(state, TODAY, ZONE, { at("12:00") }, { id ->
                state = state.copy(pending = state.pending + SetStatusOp("op", at("12:00"), id, WatchStatus.DONE))
            }, {}, {}, {}, {})
        }
        compose.onNodeWithContentDescription("Отметить сделанным: Тренировка в зале").performClick()
        compose.waitForIdle()
        compose.onNodeWithText("Прочитать главу о Kotlin").assertIsDisplayed()
        compose.onNodeWithText("2 из 4").assertIsDisplayed()
        shot("today-after-tick")
    }

    @Test fun todayWithTimer() {
        showToday(sampleState().copy(timer = TaskTimer("read", "Прочитать главу о Kotlin", 30, runningSince = at("11:47"))))
        shot("today-timer")
    }

    @Test fun firstRun() {
        showToday(WatchState())
        compose.onNodeWithText("Откройте приложение на телефоне", substring = true).assertIsDisplayed()
        shot("first-run")
    }

    private fun showTask(id: String, done: Boolean = false) = show {
        val task = sampleState().task(id)!!.let { if (done) it.copy(status = WatchStatus.DONE, loggedSec = 2700) else it }
        TaskScreen(task, sampleState().areas, null, TODAY, false, {}, {}, {}, {}, {})
    }

    @Test fun task() {
        showTask("gym")
        shot("task")
        compose.onRoot().performTouchInput { swipeUp() }
        compose.waitForIdle()
        shot("task-end")
    }

    @Test fun taskDone() {
        showTask("gym", done = true)
        shot("task-done")
    }

    @Test fun added() {
        show { AddedScreen(sampleState().task("shelf")!!, TODAY, {}, {}, {}) }
        shot("added")
    }

    @Test fun timer() {
        show { TimerScreen(TaskTimer("read", "Прочитать главу о Kotlin", 30, runningSince = at("11:47")), { at("12:00") }, {}, {}, {}, {}) }
        shot("timer")
    }

    @Test fun timerLongPaused() {
        show { TimerScreen(TaskTimer("gym", "Тренировка в зале", null, accumulatedSec = 4521), { at("12:00") }, {}, {}, {}, {}) }
        shot("timer-paused")
    }
}
