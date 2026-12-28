package kz.lifeplan.wear.sync

import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.WearableListenerService
import kotlinx.coroutines.runBlocking
import kz.lifeplan.shared.watch.WatchProtocol
import kz.lifeplan.wear.planner

/** Система будит этот сервис, когда телефон прислал новый снимок. */
class PhoneListenerService : WearableListenerService() {
    override fun onDataChanged(events: DataEventBuffer) {
        val snapshots = events
            .filter { it.type == DataEvent.TYPE_CHANGED && it.dataItem.uri.path == WatchProtocol.PATH_SNAPSHOT }
            .mapNotNull { event -> event.dataItem.data?.let(PhoneLink::decode) }
        // Метод вызывается в фоновом потоке, и процесс живёт, пока он не завершился.
        runBlocking { snapshots.forEach { planner.repo.onSnapshot(it) } }
    }
}
