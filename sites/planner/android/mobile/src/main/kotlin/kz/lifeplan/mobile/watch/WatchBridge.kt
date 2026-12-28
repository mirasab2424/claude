package kz.lifeplan.mobile.watch

import android.content.Context
import android.net.Uri
import android.util.Log
import androidx.core.content.edit
import com.google.android.gms.wearable.CapabilityClient
import com.google.android.gms.wearable.CapabilityInfo
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.PutDataRequest
import com.google.android.gms.wearable.Wearable
import com.google.android.gms.wearable.WearableListenerService
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.tasks.await
import kz.lifeplan.mobile.PlannerApp
import kz.lifeplan.shared.watch.WatchProtocol
import kz.lifeplan.shared.watch.WatchSnapshot
import java.time.ZoneId

/** Связь с часами через Wearable Data Layer. На телефоне без Google Play services тихо выключается. */
class WatchBridge(private val app: PlannerApp) {
    private val prefs = app.getSharedPreferences("watch", Context.MODE_PRIVATE)
    private val mutex = Mutex()
    private var sent: WatchSnapshot? = null
    private var available = true

    private var applied: List<String>
        get() = prefs.getString("applied", "").orEmpty().split(',').filter { it.isNotEmpty() }
        set(v) = prefs.edit(commit = true) { putString("applied", v.joinToString(",")) }

    private suspend fun guarded(block: suspend () -> Unit) {
        if (!available) return
        try {
            block()
        } catch (e: com.google.android.gms.common.api.ApiException) {
            Log.w(TAG, "Часы недоступны: ${e.message}")
            if (e.statusCode == com.google.android.gms.common.api.CommonStatusCodes.API_NOT_CONNECTED) available = false
        }
    }

    suspend fun publish(force: Boolean = false) = guarded { mutex.withLock { send(force) } }

    private suspend fun send(force: Boolean) {
        val snap = WatchSync.snapshot(
            app.store.load(), app.store.today(), ZoneId.systemDefault(), app.store.now().toEpochMilli(), applied, app.settings.state.value.remindMin,
        )
        if (!force && sent?.copy(generatedAt = 0) == snap.copy(generatedAt = 0)) return
        val request = PutDataRequest.create(WatchProtocol.PATH_SNAPSHOT).setData(WatchProtocol.encodeSnapshot(snap)).setUrgent()
        Wearable.getDataClient(app).putDataItem(request).await()
        sent = snap
    }

    /** Порядок из WatchProtocol: применить, опубликовать снимок с id операции и только потом удалить её. */
    suspend fun receive(uri: Uri, bytes: ByteArray) = guarded {
        mutex.withLock {
            val op = try {
                WatchProtocol.decodeOp(bytes)
            } catch (e: IllegalArgumentException) {
                // Часы новее телефона: оставляем операцию, её применит обновлённое приложение.
                Log.w(TAG, "Непонятное изменение с часов", e)
                return@withLock
            }
            if (op.id !in applied) {
                WatchSync.apply(app.store, op, app.settings.state.value.remindMin, ZoneId.systemDefault())
                applied = WatchProtocol.rememberApplied(applied, op.id)
                send(force = true)
            }
            Wearable.getDataClient(app).deleteDataItems(uri).await()
        }
    }

    /** Изменения, пришедшие, пока приложение было остановлено. */
    suspend fun collect() = guarded {
        val items = Wearable.getDataClient(app).getDataItems(Uri.parse("wear://*${WatchProtocol.PATH_OPS_PREFIX}"), com.google.android.gms.wearable.DataClient.FILTER_PREFIX).await()
        val ops = items.map { it.uri to (it.data ?: ByteArray(0)) }
        items.release()
        ops.sortedBy { (_, b) -> runCatching { WatchProtocol.decodeOp(b).at }.getOrDefault(Long.MAX_VALUE) }.forEach { (uri, b) -> receive(uri, b) }
    }

    /** Есть ли на часах наше приложение: тогда напоминает оно. */
    suspend fun checkWatch() = guarded {
        onCapability(Wearable.getCapabilityClient(app).getCapability(WatchProtocol.CAPABILITY_WATCH, CapabilityClient.FILTER_ALL).await())
    }

    fun onCapability(info: CapabilityInfo) {
        app.notifications.watchReminds = info.nodes.isNotEmpty()
    }

    private companion object { const val TAG = "PlannerWatch" }
}

/** Система будит приложение, когда часы что-то прислали. Методы вызываются в фоновом потоке. */
class WatchListenerService : WearableListenerService() {
    private val app get() = PlannerApp.of(this)

    override fun onDataChanged(events: DataEventBuffer) {
        val ops = events.filter { it.type == DataEvent.TYPE_CHANGED && it.dataItem.uri.path?.startsWith(WatchProtocol.PATH_OPS_PREFIX) == true }
            .map { it.dataItem.uri to (it.dataItem.data ?: ByteArray(0)) }
        runBlocking { ops.forEach { (uri, bytes) -> app.watch.receive(uri, bytes) } }
    }

    override fun onMessageReceived(event: MessageEvent) {
        if (event.path == WatchProtocol.PATH_REFRESH) runBlocking {
            app.watch.collect()
            app.watch.publish(force = true)
        }
    }

    override fun onCapabilityChanged(info: CapabilityInfo) = app.watch.onCapability(info)
}
