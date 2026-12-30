package kz.lifeplan.mobile.calendar

import android.Manifest
import android.content.ContentProviderOperation
import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.CalendarContract
import android.provider.CalendarContract.Calendars
import android.provider.CalendarContract.Events
import android.util.Log
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kz.lifeplan.mobile.data.Snapshot
import kz.lifeplan.mobile.data.Task
import kz.lifeplan.shared.Horizon
import kz.lifeplan.shared.Repeat
import kz.lifeplan.shared.TaskStatus
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZoneOffset

/** Событие календаря телефона. start = null — на весь день. */
data class Mirror(val uid: String, val title: String, val notes: String, val day: LocalDate, val start: LocalTime?, val minutes: Int)

/**
 * Задачи в календаре телефона (Samsung, Google): отдельный местный календарь, только показ. Правки в нём назад не приходят,
 * своих напоминаний у событий нет, их ставит приложение. Выключили — календарь удаляется целиком, чужие не трогаем.
 */
class PhoneCalendar(private val context: Context) {
    private val mutex = Mutex()
    private val resolver get() = context.contentResolver

    fun allowed() = PERMISSIONS.all { context.checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }

    suspend fun refresh(on: Boolean, snap: Snapshot, today: LocalDate) = mutex.withLock {
        if (!allowed()) return@withLock
        withContext(Dispatchers.IO) {
            runCatching { if (on) write(plan(snap, today)) else remove() }.onFailure { Log.w("Planner", "Календарь телефона", it) }
        }
    }

    /** Календарь правит только своя «учётная запись», поэтому обращаемся от её имени. */
    private fun own(uri: Uri) = uri.buildUpon().appendQueryParameter(CalendarContract.CALLER_IS_SYNCADAPTER, "true")
        .appendQueryParameter(Calendars.ACCOUNT_NAME, ACCOUNT).appendQueryParameter(Calendars.ACCOUNT_TYPE, CalendarContract.ACCOUNT_TYPE_LOCAL).build()

    private fun find(): Long? = resolver.query(
        Calendars.CONTENT_URI, arrayOf(Calendars._ID), "${Calendars.ACCOUNT_NAME}=? AND ${Calendars.ACCOUNT_TYPE}=?", arrayOf(ACCOUNT, CalendarContract.ACCOUNT_TYPE_LOCAL), null,
    )?.use { if (it.moveToFirst()) it.getLong(0) else null }

    private fun create(): Long = ContentUris.parseId(resolver.insert(own(Calendars.CONTENT_URI), ContentValues().apply {
        put(Calendars.ACCOUNT_NAME, ACCOUNT)
        put(Calendars.ACCOUNT_TYPE, CalendarContract.ACCOUNT_TYPE_LOCAL)
        put(Calendars.NAME, ACCOUNT)
        put(Calendars.CALENDAR_DISPLAY_NAME, "Планирование жизни")
        put(Calendars.CALENDAR_COLOR, 0xFF8A3F6B.toInt())
        put(Calendars.CALENDAR_ACCESS_LEVEL, Calendars.CAL_ACCESS_READ)
        put(Calendars.OWNER_ACCOUNT, ACCOUNT)
        put(Calendars.VISIBLE, 1)
        put(Calendars.SYNC_EVENTS, 1)
    })!!)

    private fun remove() { find()?.let { resolver.delete(own(ContentUris.withAppendedId(Calendars.CONTENT_URI, it)), null, null) } }

    private fun write(wanted: List<Mirror>) {
        val calendar = find() ?: create()
        val zone = ZoneId.systemDefault()
        val have = mutableMapOf<String, Pair<Long, String?>>()
        resolver.query(own(Events.CONTENT_URI), arrayOf(Events._ID, Events.UID_2445, Events.SYNC_DATA1), "${Events.CALENDAR_ID}=?", arrayOf("$calendar"), null)?.use {
            while (it.moveToNext()) have[it.getString(1) ?: "?${it.getLong(0)}"] = it.getLong(0) to it.getString(2)
        }
        val ops = ArrayList<ContentProviderOperation>()
        for (m in wanted) {
            // Отпечаток события: неизменённые не переписываем, календарь не мигает.
            val mark = "$m $zone"
            val old = have.remove(m.uid)
            if (old?.second == mark) continue
            val op = if (old == null) ContentProviderOperation.newInsert(own(Events.CONTENT_URI)) else ContentProviderOperation.newUpdate(own(ContentUris.withAppendedId(Events.CONTENT_URI, old.first)))
            ops += op.withValues(values(m, zone).apply { put(Events.CALENDAR_ID, calendar); put(Events.UID_2445, m.uid); put(Events.SYNC_DATA1, mark) }).build()
        }
        have.values.forEach { (id, _) -> ops += ContentProviderOperation.newDelete(own(ContentUris.withAppendedId(Events.CONTENT_URI, id))).build() }
        // Одна передача между процессами ограничена по размеру.
        ops.chunked(100).forEach { resolver.applyBatch(CalendarContract.AUTHORITY, ArrayList(it)) }
    }

    private fun values(m: Mirror, zone: ZoneId) = ContentValues().apply {
        put(Events.TITLE, m.title)
        put(Events.DESCRIPTION, m.notes)
        put(Events.HAS_ALARM, 0)
        put(Events.AVAILABILITY, if (m.start == null) Events.AVAILABILITY_FREE else Events.AVAILABILITY_BUSY)
        if (m.start == null) {
            put(Events.ALL_DAY, 1)
            put(Events.EVENT_TIMEZONE, "UTC")
            put(Events.DTSTART, m.day.atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli())
            put(Events.DTEND, m.day.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli())
        } else {
            val from = m.day.atTime(m.start).atZone(zone).toInstant()
            put(Events.ALL_DAY, 0)
            put(Events.EVENT_TIMEZONE, zone.id)
            put(Events.DTSTART, from.toEpochMilli())
            put(Events.DTEND, from.plusSeconds(m.minutes * 60L).toEpochMilli())
        }
    }

    companion object {
        val PERMISSIONS = arrayOf(Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR)
        private const val ACCOUNT = "lifeplan"
        private const val BACK = 30L
        private const val AHEAD = 90L
        private const val DEFAULT_MIN = 30

        /** Что должно быть в календаре: месяц назад и три месяца вперёд. Повторы раскрываем в отдельные дни, как их считает приложение. */
        fun plan(snap: Snapshot, today: LocalDate): List<Mirror> {
            val from = today.minusDays(BACK)
            val to = today.plusDays(AHEAD)
            return snap.tasks.filter { it.horizon == Horizon.DAY && it.status != TaskStatus.SKIPPED }.flatMap { t ->
                val date = t.date ?: return@flatMap emptyList()
                val repeat = if (t.isOpen) Repeat.parse(t.repeatRule) else null
                val future = repeat?.between(date, maxOf(date, today).plusDays(1), to).orEmpty().map { mirror(t, "series-${t.seriesId ?: t.id}-$it@planner", it) }
                (if (date in from..to) listOf(mirror(t, "${t.id}@planner", date)) else emptyList()) + future
            }
        }

        private fun mirror(t: Task, uid: String, day: LocalDate) =
            Mirror(uid, if (t.status == TaskStatus.DONE) "✓ ${t.title}" else t.title, t.notes, day, t.startTime, t.durationMin?.takeIf { it > 0 } ?: DEFAULT_MIN)
    }
}
