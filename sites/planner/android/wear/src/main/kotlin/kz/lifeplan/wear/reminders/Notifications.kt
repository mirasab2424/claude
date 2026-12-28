package kz.lifeplan.wear.reminders

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.SystemClock
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.net.toUri
import androidx.wear.ongoing.OngoingActivity
import androidx.wear.ongoing.Status
import kz.lifeplan.wear.MainActivity
import kz.lifeplan.wear.R
import kz.lifeplan.wear.formatClock
import kz.lifeplan.wear.formatMinutes
import kz.lifeplan.wear.timer.TaskTimer

object Notifications {
    private const val REMINDERS = "reminders"
    private const val TIMER = "timer"
    private const val TIMER_ID = 1
    private const val SIGNAL_ID = 2
    private const val REMINDER_ID = 3

    fun createChannels(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(REMINDERS, context.getString(R.string.channel_reminders), NotificationManager.IMPORTANCE_HIGH)
                .apply { enableVibration(true) },
        )
        manager.createNotificationChannel(
            NotificationChannel(TIMER, context.getString(R.string.channel_timer), NotificationManager.IMPORTANCE_LOW),
        )
    }

    fun showReminder(context: Context, reminder: Reminder, now: Long) {
        val task = reminder.task
        val minutes = reminder.startsAt?.let { Math.round((it - now) / 60_000.0).toInt() }
        val text = when {
            minutes == null -> context.getString(R.string.reminder_plain)
            minutes > 0 -> context.getString(R.string.reminder_in, formatMinutes(minutes), task.startTime)
            minutes == 0 -> context.getString(R.string.reminder_now)
            else -> context.getString(R.string.reminder_late, task.startTime)
        }
        val notes = task.notes?.takeIf { it.isNotBlank() }
        post(
            context, task.id, REMINDER_ID,
            NotificationCompat.Builder(context, REMINDERS)
                .setSmallIcon(R.drawable.ic_check)
                .setContentTitle(task.title)
                .setContentText(text)
                .setStyle(NotificationCompat.BigTextStyle().bigText(listOfNotNull(text, notes).joinToString("\n")))
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setContentIntent(open(context, MainActivity.task(context, task.id)))
                .setAutoCancel(true)
                .addAction(R.drawable.ic_check, context.getString(R.string.done), action(context, ActionReceiver.DONE, task.id))
                .addAction(R.drawable.ic_timer, context.getString(R.string.start_timer), action(context, ActionReceiver.TIMER, task.id))
                .addAction(
                    R.drawable.ic_snooze,
                    context.getString(R.string.snooze, ActionReceiver.SNOOZE_MIN),
                    action(context, ActionReceiver.SNOOZE, task.id),
                )
                .build(),
        )
    }

    fun cancelReminder(context: Context, taskId: String) =
        NotificationManagerCompat.from(context).cancel(taskId, REMINDER_ID)

    /** Значок таймера на циферблате, пока он не остановлен. */
    fun showTimer(context: Context, timer: TaskTimer?, now: Long) {
        val manager = NotificationManagerCompat.from(context)
        if (timer?.signalled != true) manager.cancel(SIGNAL_ID)
        if (timer == null) return manager.cancel(TIMER_ID)
        val elapsed = timer.elapsedSec(now)
        val touch = open(context, MainActivity.timer(context))
        val builder = NotificationCompat.Builder(context, TIMER)
            .setSmallIcon(R.drawable.ic_timer)
            .setContentTitle(timer.title)
            .setContentText(if (timer.running) context.getString(R.string.timer_running) else context.getString(R.string.timer_paused, formatClock(elapsed)))
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .setContentIntent(touch)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setUsesChronometer(timer.running)
            .setShowWhen(timer.running)
            .setWhen(now - elapsed * 1000L)
        val time =
            if (timer.running) Status.StopwatchPart(SystemClock.elapsedRealtime() - elapsed * 1000L)
            else Status.TextPart(context.getString(R.string.timer_paused, formatClock(elapsed)))
        OngoingActivity.Builder(context, TIMER_ID, builder)
            .setStaticIcon(R.drawable.ic_timer)
            .setTouchIntent(touch)
            .setStatus(Status.Builder().addTemplate("#time#").addPart("time", time).build())
            .build()
            .apply(context)
        post(context, null, TIMER_ID, builder.build())
    }

    fun showTimerSignal(context: Context, timer: TaskTimer) {
        val planned = timer.plannedMin?.takeIf { it > 0 }
        post(
            context, null, SIGNAL_ID,
            NotificationCompat.Builder(context, REMINDERS)
                .setSmallIcon(R.drawable.ic_timer)
                .setContentTitle(timer.title)
                .setContentText(
                    if (planned != null) context.getString(R.string.timer_plan_over, formatMinutes(planned))
                    else context.getString(R.string.timer_forgotten),
                )
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setContentIntent(open(context, MainActivity.timer(context)))
                .setAutoCancel(true)
                .addAction(R.drawable.ic_check, context.getString(R.string.done), action(context, ActionReceiver.DONE, timer.taskId))
                .build(),
        )
    }

    private fun post(context: Context, tag: String?, id: Int, notification: Notification) {
        val allowed = ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
        if (allowed == PackageManager.PERMISSION_GRANTED) NotificationManagerCompat.from(context).notify(tag, id, notification)
    }

    private fun open(context: Context, intent: Intent): PendingIntent =
        PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

    private fun action(context: Context, action: String, taskId: String): PendingIntent = PendingIntent.getBroadcast(
        context, 0,
        // data делает намерения разных задач разными: extras система при сравнении не учитывает.
        Intent(action, "lifeplan://task/$taskId".toUri(), context, ActionReceiver::class.java)
            .putExtra(ActionReceiver.EXTRA_TASK, taskId),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
}
