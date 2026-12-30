package kz.lifeplan.wear

import android.app.Application
import android.content.ComponentName
import android.content.Context
import android.util.Log
import androidx.wear.tiles.TileService
import androidx.wear.watchface.complications.datasource.ComplicationDataSourceUpdateRequester
import java.io.File
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kz.lifeplan.shared.watch.WatchOp
import kz.lifeplan.wear.complication.ProgressComplicationService
import kz.lifeplan.wear.data.Effects
import kz.lifeplan.wear.data.Repo
import kz.lifeplan.wear.data.StateFile
import kz.lifeplan.wear.data.WatchState
import kz.lifeplan.wear.reminders.Alarms
import kz.lifeplan.wear.reminders.Notifications
import kz.lifeplan.wear.reminders.Reminder
import kz.lifeplan.wear.sync.PhoneLink
import kz.lifeplan.wear.tile.TodayTileService
import kz.lifeplan.wear.timer.TaskTimer

class PlannerApp : Application() {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    val phone by lazy { PhoneLink(this) }
    val repo: Repo by lazy { Repo(StateFile(File(filesDir, "state.json")), AppEffects(), scope) }

    override fun onCreate() {
        super.onCreate()
        Notifications.createChannels(this)
        scope.launch { Alarms.schedule(this@PlannerApp, repo.nextWakeAt()) }
    }

    /** Приложение открыли: забрать свежий снимок и дослать своё. */
    fun syncNow() = scope.launch {
        phone.storedSnapshot()?.let { repo.onSnapshot(it) } ?: repo.resend()
        phone.requestRefresh()
    }

    fun updateSurfaces() {
        runCatching {
            TileService.getUpdater(this).requestUpdate(TodayTileService::class.java)
            ComplicationDataSourceUpdateRequester
                .create(this, ComponentName(this, ProgressComplicationService::class.java))
                .requestUpdateAll()
        }.onFailure { Log.w("PlannerApp", "Плитка не обновлена", it) }
    }

    private inner class AppEffects : Effects {
        override suspend fun send(ops: List<WatchOp>) = phone.send(ops)

        override fun stateChanged(old: WatchState, new: WatchState) {
            val app = this@PlannerApp
            Alarms.schedule(app, repo.nextWakeAt(new))
            if (old.timer != new.timer) Notifications.showTimer(app, new.timer, repo.now())
            val day = new.day(repo.today(), repo.zone())
            if (old.day(repo.today(), repo.zone()) != day) {
                updateSurfaces()
                // Дело сделано или перенесено на телефоне: висящее напоминание уже не нужно.
                val open = (day.open + day.overdue).map { it.id }.toSet()
                old.tasks().filter { it.id !in open }.forEach { Notifications.cancelReminder(app, it.id) }
            }
        }

        override fun showReminder(reminder: Reminder, now: Long) =
            Notifications.showReminder(this@PlannerApp, reminder, now)

        override fun showTimerSignal(timer: TaskTimer) = Notifications.showTimerSignal(this@PlannerApp, timer)
    }
}

val Context.planner: PlannerApp get() = applicationContext as PlannerApp
