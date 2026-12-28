package kz.lifeplan.mobile.remind

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.RemoteInput
import androidx.core.content.edit
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kz.lifeplan.mobile.PlannerApp
import kz.lifeplan.mobile.data.PlannerJson
import java.time.LocalDateTime
import java.time.ZoneId

/** Ставит системный будильник на ближайшее событие и показывает то, что подошло. */
class Reminders(private val app: PlannerApp) {
    private val prefs = app.getSharedPreferences("reminders", Context.MODE_PRIVATE)
    private val alarms = app.getSystemService(AlarmManager::class.java)
    private val zone get() = ZoneId.systemDefault()
    private fun now(): LocalDateTime = LocalDateTime.ofInstant(app.store.now(), zone)

    private var snoozed: Map<String, LocalDateTime>
        get() = prefs.getString("snoozed", null)?.let { s ->
            PlannerJson.parseToJsonElement(s).jsonObject.mapValues { LocalDateTime.parse(it.value.jsonPrimitive.content) }
        }.orEmpty()
        set(v) = prefs.edit(commit = true) { putString("snoozed", JsonObject(v.mapValues { JsonPrimitive(it.value.toString()) }).toString()) }

    /** Показывает подошедшее и заводит следующий будильник. Вызывать можно сколько угодно раз. */
    @Synchronized
    fun refresh() {
        val snap = app.store.state.value ?: return
        val now = now()
        val last = prefs.getString("last", null)?.let(LocalDateTime::parse) ?: now
        val all = ReminderPlan.all(snap, app.settings.state.value, snoozed, now.toLocalDate())
        for (a in ReminderPlan.due(all, last, now)) {
            when (a.kind) {
                Alarm.Kind.TASK -> snap.task(a.taskId)?.let { app.notifications.task(snap, it, now) }
                Alarm.Kind.MORNING -> app.notifications.morning(snap, now.toLocalDate())
                Alarm.Kind.EVENING -> app.notifications.evening(snap, now.toLocalDate())
            }
        }
        // Часы могли перевести назад: тогда отсчёт начинается заново.
        prefs.edit(commit = true) { putString("last", now.toString()) }
        val old = snoozed
        val left = old.filterValues { it > now }
        if (left.size != old.size) snoozed = left

        app.notifications.dropFinished(snap)
        schedule(ReminderPlan.next(all, now))
    }

    private fun schedule(at: LocalDateTime?) {
        val intent = PendingIntent.getBroadcast(app, 0, Intent(app, AlarmReceiver::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        if (at == null) return alarms.cancel(intent)
        val millis = at.atZone(zone).toInstant().toEpochMilli()
        if (alarms.canScheduleExactAlarms()) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, millis, intent)
        else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, millis, intent)
    }

    fun snooze(taskId: String, minutes: Long) {
        snoozed = snoozed + (taskId to now().plusMinutes(minutes))
        refresh()
    }
}

/** Короткая работа в фоне: система ждёт её окончания. */
abstract class AppReceiver : BroadcastReceiver() {
    final override fun onReceive(context: Context, intent: Intent) {
        val app = PlannerApp.of(context)
        val result = goAsync()
        app.scope.launch {
            try {
                app.store.load()
                handle(app, intent)
            } finally {
                result?.finish()
            }
        }
    }

    abstract suspend fun handle(app: PlannerApp, intent: Intent)
}

/** Будильник, перезагрузка, обновление приложения, смена времени или пояса. */
class AlarmReceiver : AppReceiver() {
    override suspend fun handle(app: PlannerApp, intent: Intent) {
        app.reminders.refresh()
        app.refreshWidgets()
        app.requestSync()
    }
}

/** Кнопки в уведомлениях: всё делается без открытия приложения. */
class ActionReceiver : AppReceiver() {
    override suspend fun handle(app: PlannerApp, intent: Intent) {
        val id = intent.getStringExtra(EXTRA_TASK).orEmpty()
        val today = app.store.today()
        when (intent.action) {
            DONE -> {
                app.store.finishTask(id)
                app.store.load().task(id)?.let { app.notifications.askHow(it) }
            }
            SNOOZE -> {
                app.notifications.cancelTask(id)
                app.reminders.snooze(id, 30)
            }
            TOMORROW -> {
                app.store.moveTask(id, today.plusDays(1))
                app.notifications.cancelTask(id)
            }
            RATE -> {
                val text = RemoteInput.getResultsFromIntent(intent)?.getCharSequence(EXTRA_TEXT)?.toString().orEmpty()
                val rating = intent.getIntExtra(EXTRA_RATING, 0).takeIf { it in 1..5 }
                if (text.isNotBlank() || rating != null) app.store.addComment(id, text, rating)
                app.notifications.cancelTask(id)
            }
            ALL_TOMORROW -> {
                app.notifications.cancelDigest()
                val snap = app.store.load()
                (ReminderPlan.ofDay(snap, today).filter { it.isOpen } + ReminderPlan.overdue(snap, today)).forEach {
                    app.store.moveTask(it.id, today.plusDays(1))
                }
            }
        }
    }

    companion object {
        const val DONE = "kz.lifeplan.DONE"
        const val SNOOZE = "kz.lifeplan.SNOOZE"
        const val TOMORROW = "kz.lifeplan.TOMORROW"
        const val RATE = "kz.lifeplan.RATE"
        const val ALL_TOMORROW = "kz.lifeplan.ALL_TOMORROW"
        const val EXTRA_TASK = "task"
        const val EXTRA_RATING = "rating"
        const val EXTRA_TEXT = "text"
    }
}
