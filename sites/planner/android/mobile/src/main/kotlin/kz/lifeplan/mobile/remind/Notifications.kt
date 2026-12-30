package kz.lifeplan.mobile.remind

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.content.pm.PackageManager
import androidx.core.app.NotificationCompat
import androidx.core.app.RemoteInput
import androidx.core.content.ContextCompat
import kz.lifeplan.mobile.PlannerApp
import kz.lifeplan.mobile.R
import kz.lifeplan.mobile.data.Snapshot
import kz.lifeplan.mobile.data.Task
import kz.lifeplan.mobile.ui.MainActivity
import kz.lifeplan.shared.Dates
import kz.lifeplan.shared.Horizon
import kz.lifeplan.shared.Repeat
import java.time.LocalDate
import java.time.LocalDateTime

/** Тексты и вид уведомлений. */
class Notifications(private val app: PlannerApp) {
    private val manager = app.getSystemService(NotificationManager::class.java)

    /** Часы с нашим приложением напоминают сами; тогда уведомления телефона на них не дублируем. */
    @Volatile var watchReminds = false

    init {
        manager.createNotificationChannels(
            listOf(
                NotificationChannel(TASKS, app.getString(R.string.channel_tasks), NotificationManager.IMPORTANCE_HIGH),
                NotificationChannel(DIGEST, app.getString(R.string.channel_digest), NotificationManager.IMPORTANCE_DEFAULT),
            ),
        )
    }

    private fun builder(channel: String) = NotificationCompat.Builder(app, channel)
        .setSmallIcon(R.drawable.ic_stat).setColor(0xFFCF3A12.toInt()).setAutoCancel(true)

    private fun open(taskId: String?): PendingIntent = PendingIntent.getActivity(
        app, taskId.hashCode(), MainActivity.intent(app, taskId), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    private fun action(name: String, taskId: String, rating: Int = 0, mutable: Boolean = false): PendingIntent = PendingIntent.getBroadcast(
        app, "$name:$taskId:$rating:$mutable".hashCode(),
        Intent(app, ActionReceiver::class.java).setAction(name).putExtra(ActionReceiver.EXTRA_TASK, taskId).putExtra(ActionReceiver.EXTRA_RATING, rating),
        PendingIntent.FLAG_UPDATE_CURRENT or if (mutable) PendingIntent.FLAG_MUTABLE else PendingIntent.FLAG_IMMUTABLE,
    )

    fun task(snap: Snapshot, task: Task, now: LocalDateTime) {
        val time = task.startTime
        val whenText = listOfNotNull(
            if (time == null) null else "в ${Dates.time(time)}" + if (task.date != now.toLocalDate()) ", ${Dates.relative(task.date!!, now.toLocalDate())}" else "",
            task.durationMin?.let(Dates::duration),
            snap.place(task.placeId)?.name,
        ).joinToString(" · ").replaceFirstChar { it.uppercase() }
        val b = builder(TASKS)
            .setContentTitle(task.title)
            .setContentText(whenText)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(open(task.id))
            .setLocalOnly(watchReminds)
            .addAction(R.drawable.ic_check, app.getString(R.string.done), action(ActionReceiver.DONE, task.id))
            .addAction(R.drawable.ic_clock, app.getString(R.string.snooze), action(ActionReceiver.SNOOZE, task.id))
            .addAction(R.drawable.ic_arrow_right, app.getString(R.string.tomorrow), action(ActionReceiver.TOMORROW, task.id))
        // Заметки помогают делать, поэтому видны прямо в уведомлении.
        if (task.notes.isNotBlank()) b.setStyle(NotificationCompat.BigTextStyle().bigText("$whenText\n${task.notes}"))
        show(task.id, TASK_ID, b.build())
    }

    /** Сразу после «Готово»: оценка одним касанием или вывод голосом и текстом, приложение открывать не нужно. */
    fun askHow(task: Task) {
        val input = RemoteInput.Builder(ActionReceiver.EXTRA_TEXT).setLabel(app.getString(R.string.conclusion_hint)).build()
        show(
            task.id, TASK_ID,
            builder(TASKS)
                .setContentTitle(app.getString(R.string.how_was_it))
                .setContentText(task.title)
                .setSilent(true)
                .setTimeoutAfter(5 * 60_000)
                .setLocalOnly(watchReminds)
                .setContentIntent(open(task.id))
                .addAction(R.drawable.ic_check, app.getString(R.string.rate_good), action(ActionReceiver.RATE, task.id, 4))
                .addAction(R.drawable.ic_check, app.getString(R.string.rate_bad), action(ActionReceiver.RATE, task.id, 2))
                .addAction(
                    NotificationCompat.Action.Builder(R.drawable.ic_message_square_text, app.getString(R.string.write_conclusion), action(ActionReceiver.RATE, task.id, mutable = true))
                        .addRemoteInput(input).build(),
                )
                .build(),
        )
    }

    fun morning(snap: Snapshot, today: LocalDate) {
        val tasks = ReminderPlan.ofDay(snap, today).filter { it.isOpen }
        val overdue = ReminderPlan.overdue(snap, today)
        if (tasks.isEmpty() && overdue.isEmpty()) return
        val title = if (tasks.isEmpty()) "Есть незаконченное: ${count(overdue.size)}" else "Сегодня ${count(tasks.size)}"
        digest(title, tasks + overdue, emptyList())
    }

    fun evening(snap: Snapshot, today: LocalDate) {
        val left = ReminderPlan.ofDay(snap, today).filter { it.isOpen }
        if (left.isEmpty()) return
        val done = snap.tasks.count { it.horizon == Horizon.DAY && it.date == today && !it.isOpen }
        digest(
            "Осталось ${count(left.size)}" + if (done > 0) ", сделано $done" else "", left,
            listOf(NotificationCompat.Action(R.drawable.ic_arrow_right, app.getString(R.string.all_tomorrow), action(ActionReceiver.ALL_TOMORROW, ""))),
        )
    }

    private fun digest(title: String, tasks: List<Task>, actions: List<NotificationCompat.Action>) {
        val lines = tasks.map { t -> (t.startTime?.let { Dates.time(it) + "  " } ?: "") + t.title }
        val style = NotificationCompat.InboxStyle()
        lines.take(6).forEach { style.addLine(it) }
        if (lines.size > 6) style.addLine("и ещё ${lines.size - 6}")
        val b = builder(DIGEST).setContentTitle(title).setContentText(lines.joinToString(", ") { it.trim() }).setStyle(style).setContentIntent(open(null))
        actions.forEach { b.addAction(it) }
        show("", DIGEST_ID, b.build())
    }

    private fun count(n: Int) = "$n ${Repeat.plural(n, "задача", "задачи", "задач")}"

    fun allowed() = ContextCompat.checkSelfPermission(app, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED ||
        android.os.Build.VERSION.SDK_INT < 33

    private fun show(tag: String, id: Int, n: Notification) { if (allowed()) manager.notify(tag, id, n) }

    fun cancelTask(taskId: String) = manager.cancel(taskId, TASK_ID)
    fun cancelDigest() = manager.cancel("", DIGEST_ID)

    /** Сделанное или перенесённое на сайте или часах не должно висеть в шторке. */
    fun dropFinished(snap: Snapshot) {
        for (n in manager.activeNotifications) {
            if (n.id != TASK_ID || n.notification.timeoutAfter != 0L) continue
            if (snap.task(n.tag)?.isOpen != true) manager.cancel(n.tag, n.id)
        }
    }

    private companion object {
        const val TASKS = "tasks"
        const val DIGEST = "digest"
        const val TASK_ID = 1
        const val DIGEST_ID = 2
    }
}
