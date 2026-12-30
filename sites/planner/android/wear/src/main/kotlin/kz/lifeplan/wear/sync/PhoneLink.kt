package kz.lifeplan.wear.sync

import android.content.Context
import android.util.Log
import androidx.core.net.toUri
import com.google.android.gms.wearable.CapabilityClient
import com.google.android.gms.wearable.PutDataRequest
import com.google.android.gms.wearable.Wearable
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.tasks.await
import kz.lifeplan.shared.watch.WatchOp
import kz.lifeplan.shared.watch.WatchProtocol
import kz.lifeplan.shared.watch.WatchSnapshot

/** Связь с телефоном через Wearable Data Layer. Нет связи — система сама доставит позже. */
class PhoneLink(private val context: Context) {
    private val data by lazy { Wearable.getDataClient(context) }

    suspend fun send(ops: List<WatchOp>) {
        for (op in ops) quietly("отправка") {
            val request = PutDataRequest.create(WatchProtocol.opPath(op.id))
                .setData(WatchProtocol.encodeOp(op))
                .setUrgent()
            data.putDataItem(request).await()
        }
    }

    suspend fun storedSnapshot(): WatchSnapshot? = quietly("чтение снимка") {
        val items = data.getDataItems(("wear://*" + WatchProtocol.PATH_SNAPSHOT).toUri()).await()
        try {
            items.mapNotNull { item -> item.data?.let(::decode) }.maxByOrNull { it.generatedAt }
        } finally {
            items.release()
        }
    }

    suspend fun requestRefresh() {
        quietly("запрос снимка") {
            val nodes = Wearable.getCapabilityClient(context)
                .getCapability(WatchProtocol.CAPABILITY_PHONE, CapabilityClient.FILTER_REACHABLE)
                .await().nodes
            val messages = Wearable.getMessageClient(context)
            nodes.forEach { messages.sendMessage(it.id, WatchProtocol.PATH_REFRESH, null).await() }
        }
    }

    private suspend fun <T> quietly(what: String, block: suspend () -> T): T? = try {
        block()
    } catch (e: CancellationException) {
        throw e
    } catch (e: Exception) {
        // На часах без сервисов Google или без телефона всё должно работать дальше.
        Log.w("PhoneLink", "Не удалось: $what", e)
        null
    }

    companion object {
        fun decode(bytes: ByteArray): WatchSnapshot? =
            runCatching { WatchProtocol.decodeSnapshot(bytes) }
                .onFailure { Log.e("PhoneLink", "Непонятный снимок", it) }
                .getOrNull()
    }
}
