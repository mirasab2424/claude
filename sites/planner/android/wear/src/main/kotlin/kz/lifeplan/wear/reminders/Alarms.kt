package kz.lifeplan.wear.reminders

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import kotlinx.coroutines.launch
import kz.lifeplan.wear.planner

/** Один будильник на всё: ближайшее напоминание, сигнал таймера или полночь. */
object Alarms {
    fun schedule(context: Context, at: Long) {
        val alarms = context.getSystemService(AlarmManager::class.java)
        val intent = PendingIntent.getBroadcast(
            context, 0, Intent(context, WakeReceiver::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        if (alarms.canScheduleExactAlarms()) {
            alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
        } else {
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
        }
    }
}

/** Будильник, включение часов, обновление приложения, смена времени или пояса. */
class WakeReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = background(context) {
        repo.onWake()
        Alarms.schedule(this, repo.nextWakeAt())
        if (intent.action != null) Notifications.showTimer(this, repo.state.value.timer, repo.now())
        updateSurfaces()
    }
}

/** Кнопки в уведомлении. */
class ActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val taskId = intent.getStringExtra(EXTRA_TASK) ?: return
        Notifications.cancelReminder(context, taskId)
        background(context) {
            when (intent.action) {
                DONE -> repo.markDone(taskId)
                SNOOZE -> repo.snooze(taskId, SNOOZE_MIN)
                TIMER -> repo.startTimerNow(taskId)
            }
        }
    }

    companion object {
        const val EXTRA_TASK = "task"
        const val DONE = "kz.lifeplan.wear.DONE"
        const val SNOOZE = "kz.lifeplan.wear.SNOOZE"
        const val TIMER = "kz.lifeplan.wear.TIMER"
        const val SNOOZE_MIN = 10
    }
}

private fun BroadcastReceiver.background(context: Context, block: suspend kz.lifeplan.wear.PlannerApp.() -> Unit) {
    val result = goAsync()
    val app = context.planner
    app.scope.launch {
        try {
            app.block()
        } finally {
            result.finish()
        }
    }
}
