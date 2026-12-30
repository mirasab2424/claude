package kz.lifeplan.wear

import android.os.Looper
import android.view.View
import android.widget.FrameLayout
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import androidx.wear.protolayout.DeviceParametersBuilders.DeviceParameters
import androidx.wear.protolayout.DeviceParametersBuilders.SCREEN_SHAPE_ROUND
import androidx.wear.protolayout.expression.VersionBuilders.VersionInfo
import androidx.wear.protolayout.StateBuilders.State
import androidx.wear.protolayout.proto.StateProto
import androidx.wear.tiles.RequestBuilders.ResourcesRequest
import androidx.wear.tiles.RequestBuilders.TileRequest
import androidx.wear.tiles.TileBuilders.Tile
import androidx.wear.tiles.renderer.TileRenderer
import androidx.wear.tiles.testing.TestTileClient
import androidx.wear.watchface.complications.data.ComplicationType
import com.github.takahirom.roborazzi.captureRoboImage
import com.google.common.util.concurrent.ListenableFuture
import kotlinx.coroutines.runBlocking
import kz.lifeplan.shared.watch.WatchSnapshot
import kz.lifeplan.shared.watch.WatchTask
import kz.lifeplan.wear.complication.ProgressComplicationService
import kz.lifeplan.wear.complication.VoiceComplicationService
import kz.lifeplan.wear.tile.TodayTileService
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Плитку рисует тот же TileRenderer, что и на часах. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "ru-w240dp-h240dp-small-notlong-round-watch-320dpi-keyshidden-nonav")
class TileTest {
    private val app: PlannerApp = ApplicationProvider.getApplicationContext()
    private val client by lazy { TestTileClient(TodayTileService(), Runnable::run) }

    /** Версия, где значки запрашиваются отдельно: на ней легче всего их потерять. */
    private fun device() = DeviceParameters.Builder()
        .setScreenWidthDp(240).setScreenHeightDp(240).setScreenDensity(2f).setFontScale(1f)
        .setScreenShape(SCREEN_SHAPE_ROUND)
        .setRendererSchemaVersion(VersionInfo.Builder().setMajor(1).setMinor(500).build())
        .build()

    private fun <T> ListenableFuture<T>.done(): T {
        repeat(100) {
            shadowOf(Looper.getMainLooper()).idle()
            if (isDone) return get()
            Thread.sleep(20)
        }
        error("Плитка не ответила")
    }

    private fun request(clicked: String = ""): Tile = client.requestTile(
        TileRequest.Builder().setDeviceConfiguration(device())
            .setCurrentState(State.fromProto(StateProto.State.newBuilder().setLastClickableId(clicked).build())).build(),
    ).done()

    private fun load(vararg tasks: WatchTask) = runBlocking {
        app.repo.onSnapshot(WatchSnapshot(generatedAt = System.currentTimeMillis(), areas = sampleSnapshot().areas, tasks = tasks.toList()))
    }

    private fun sampleToday(): Array<WatchTask> {
        val today = app.repo.today().toString()
        return sampleSnapshot().tasks.filter { it.id in setOf("gym", "read", "shelf") }
            .map { it.copy(date = today, startTime = if (it.id == "gym") "23:59" else null) }.toTypedArray()
    }

    private fun shot(tile: Tile, name: String) {
        val resources = client.requestTileResourcesAsync(
            ResourcesRequest.Builder().setVersion(tile.resourcesVersion).setDeviceConfiguration(device()).build(),
        ).done()
        assertTrue("Значки плитки доехали", resources.idToImageMapping.isNotEmpty())
        ActivityScenario.launch(androidx.activity.ComponentActivity::class.java).use { scenario ->
            scenario.onActivity { activity ->
                val root = FrameLayout(activity).apply { setBackgroundColor(android.graphics.Color.BLACK) }
                activity.setContentView(root)
                TileRenderer(activity, Runnable::run) {}
                    .inflateAsync(tile.tileTimeline!!.timelineEntries[0].layout!!, resources, root).done()
                repeat(20) { shadowOf(Looper.getMainLooper()).idle(); Thread.sleep(20) }
                assertTrue(root.childCount > 0)
                (root as View).captureRoboImage("build/screens/tile/$name.png")
            }
        }
    }

    @Test fun tileMarksDoneInOneTap() {
        load(*sampleToday())
        shot(request(), "tile")
        request("done:gym:1")
        assertEquals(1, app.repo.state.value.day(app.repo.today(), app.repo.zone()).doneCount)
        shot(request(), "tile-after")
    }

    /** Из этого снимка сделана картинка плитки для выбора на часах: res/drawable/tile_preview.png. */
    @Test fun previewImage() {
        load(*sampleToday().map { it.copy(startTime = null, isTest = false) }.toTypedArray())
        shot(request(), "tile-preview")
    }

    @Test fun emptyTile() {
        load()
        shot(request(), "tile-empty")
    }

    @Test fun complicationsCoverDeclaredTypes() {
        val progress = Robolectric.buildService(ProgressComplicationService::class.java).create().get()
        for (type in listOf(ComplicationType.SHORT_TEXT, ComplicationType.RANGED_VALUE, ComplicationType.LONG_TEXT)) {
            assertNotNull(progress.getPreviewData(type)?.tapAction)
            assertNotNull("Без задач тоже не пусто", progress.build(type, 0, 0, null))
        }
        assertNull(progress.getPreviewData(ComplicationType.SMALL_IMAGE))
        val voice = Robolectric.buildService(VoiceComplicationService::class.java).create().get()
        assertNotNull(voice.getPreviewData(ComplicationType.MONOCHROMATIC_IMAGE)?.tapAction)
    }
}
