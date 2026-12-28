package kz.lifeplan.mobile

import android.app.Application
import android.content.Context
import android.os.Build
import androidx.glance.appwidget.updateAll
import androidx.room.Room
import kotlinx.coroutines.CoroutineExceptionHandler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kz.lifeplan.mobile.data.PlannerDb
import kz.lifeplan.mobile.data.PlannerJson
import kz.lifeplan.mobile.data.Store
import kz.lifeplan.mobile.data.fields
import kz.lifeplan.mobile.data.str
import kz.lifeplan.mobile.remind.Notifications
import kz.lifeplan.mobile.remind.Reminders
import kz.lifeplan.mobile.sync.GateTransport
import kz.lifeplan.mobile.sync.KeystoreVault
import kz.lifeplan.mobile.sync.Session
import kz.lifeplan.mobile.sync.SyncEngine
import kz.lifeplan.mobile.sync.SyncWorker
import kz.lifeplan.mobile.watch.WatchBridge
import kz.lifeplan.mobile.widget.TodayWidget
import kz.lifeplan.shared.Uuids
import java.time.Clock

/** Общие части приложения. Экран, виджет, уведомления и часы работают с одним и тем же хранилищем. */
open class PlannerApp : Application() {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default + CoroutineExceptionHandler { _, e -> android.util.Log.e("Planner", "Фоновая работа", e) })
    val settings by lazy { SettingsStore(this) }
    val session by lazy { Session(this, KeystoreVault()) }
    val store by lazy { Store(openDb(), Clock.systemDefaultZone(), ::defaultAreas) }
    val sync by lazy { SyncEngine(store, session, GateTransport(this, scope) { session.baseUrl }, deviceName()) }
    val notifications by lazy { Notifications(this) }
    val reminders by lazy { Reminders(this) }
    val watch by lazy { WatchBridge(this) }

    protected open fun openDb(): PlannerDb = Room.databaseBuilder(this, PlannerDb::class.java, "planner.db").build()

    override fun onCreate() {
        super.onCreate()
        store.onChange { local ->
            reminders.refresh()
            refreshWidgets()
            if (local) requestSync()
            // Отдельно: часы бывают далеко, и ждать их экрану незачем.
            scope.launch { watch.publish() }
        }
        scope.launch {
            store.load()
            reminders.refresh()
            watch.checkWatch()
            watch.collect()
            watch.publish()
        }
        if (session.info.value.signedIn) SyncWorker.periodic(this)
    }

    fun requestSync() { if (session.info.value.signedIn) SyncWorker.soon(this) }

    suspend fun refreshWidgets() { runCatching { TodayWidget().updateAll(this) } }

    private fun defaultAreas(): List<JsonObject> =
        assets.open("default-areas.json").bufferedReader().use { PlannerJson.parseToJsonElement(it.readText()) }.jsonArray.mapIndexed { i, a ->
            val area = a.jsonObject
            JsonObject(area - "key" + fields("id" to Uuids.area(area.str("key")!!), "sort" to i, "deleted_at" to null, "is_test" to false))
        }

    private fun deviceName() = listOf(Build.MANUFACTURER.replaceFirstChar { it.uppercase() }, Build.MODEL).joinToString(" ").take(60)

    companion object {
        fun of(context: Context) = context.applicationContext as PlannerApp
    }
}
