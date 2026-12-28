package kz.lifeplan.mobile.data

import kz.lifeplan.shared.Dates
import kz.lifeplan.shared.Horizon
import kz.lifeplan.shared.Importance
import kz.lifeplan.shared.QuickParser
import kz.lifeplan.shared.QuickTask
import kz.lifeplan.shared.QuickToken
import kz.lifeplan.shared.Uuids
import java.time.LocalDate
import java.time.LocalDateTime

/** Что человек выбрал касанием: это сильнее слов во фразе. null — не трогал. */
data class Picks(val day: Day? = null, val importance: Importance? = null, val areaId: String? = null, val ignore: Set<String> = emptySet()) {
    /** Отдельный тип, потому что «без даты» — тоже выбор. */
    data class Day(val date: LocalDate?)
}

/** Готовая к записи задача из быстрого ввода. */
data class Draft(
    val task: QuickTask, val date: LocalDate?, val importance: Importance, val areaId: String?, val durationMin: Int?,
)

/** Быстрый ввод: фраза, выбор касанием и память о прошлых таких же задачах складываются в одну запись. */
object Capture {
    /** [openDay] — день, открытый на экране: туда попадёт задача, если во фразе дня нет. */
    fun draft(text: String, picks: Picks, snap: Snapshot, now: LocalDateTime, openDay: LocalDate? = now.toLocalDate()): Draft {
        val areas = snap.areas.map { kz.lifeplan.shared.AreaRef(it.id, it.name) }
        val t = QuickParser.parse(text, now, areas, picks.ignore, openDay)
        // «Зал» в прошлый раз был спортом на час — второй раз это не спрашиваем.
        val before = lastLike(t.title, snap)
        val said = t.tokens.map { it.kind }.toSet()
        return Draft(
            task = t,
            date = if (picks.day != null) picks.day.date else t.date,
            importance = picks.importance ?: if (QuickToken.Kind.IMPORTANCE in said) t.importance else before?.importance ?: t.importance,
            areaId = picks.areaId ?: if (t.newArea != null) null else if (!t.areaGuessed && t.areaId != null) t.areaId else before?.areaId?.takeIf { snap.area(it) != null } ?: t.areaId,
            durationMin = t.durationMin ?: before?.durationMin,
        )
    }

    private fun plain(s: String) = s.lowercase().replace('ё', 'е').trim()

    private fun lastLike(title: String, snap: Snapshot): Task? {
        val key = plain(title)
        return if (key.isEmpty()) null else snap.tasks.filter { plain(it.title) == key }.maxByOrNull { it.createdAt }
    }

    /** Правки для хранилища. Новый тип из «#музыка» создаётся вместе с задачей. */
    fun ops(d: Draft, snap: Snapshot, now: LocalDateTime, remindMin: Int?, id: String = Uuids.random(), parentId: String? = null): List<Op> {
        val ops = mutableListOf<Op>()
        var areaId = d.areaId
        d.task.newArea?.takeIf { areaId == null }?.let { name ->
            areaId = Uuids.random()
            val used = snap.areas.map { it.color }
            ops += Op(
                Table.AREAS, areaId!!,
                fields("name" to name, "color" to (COLORS.minByOrNull { c -> used.count { it == c } } ?: "blue"), "icon" to "folder", "sort" to (snap.areas.maxOfOrNull { it.sort } ?: 0.0) + 1),
            )
        }
        val place = d.task.place?.let { name -> snap.places.find { plain(it.name) == plain(name) } ?: snap.places.filter { plain(name) in plain(it.name) }.singleOrNull() }
        val notes = listOfNotNull(d.task.notes.ifBlank { null }, d.task.place?.takeIf { place == null }?.let { "Место: $it" }).joinToString("\n")
        val horizon = if (d.task.repeatRule != null) Horizon.DAY else d.task.horizon
        val day = d.date?.let { Dates.periodStart(horizon, it) }
        val time = d.task.startTime.takeIf { horizon == Horizon.DAY && day != null }
        ops += Op(
            Table.TASKS, id,
            fields(
                "title" to d.task.title.take(300), "importance" to d.importance.name.lowercase(), "area_id" to areaId, "horizon" to horizon.name.lowercase(),
                "parent_id" to parentId, "date" to day, "start_time" to time?.let(Dates::time), "duration_min" to d.durationMin,
                "remind_min" to time?.let { remind(day!!.atTime(it), now, remindMin) },
                "repeat_rule" to d.task.repeatRule.takeIf { day != null }, "notes" to notes.take(20_000), "place_id" to place?.id,
            ),
        )
        return ops
    }

    /** Если обычный срок напоминания уже прошёл, напоминаем в само время начала. */
    fun remind(start: LocalDateTime, now: LocalDateTime, minutes: Int?): Int? = when {
        minutes == null || start <= now -> minutes
        start.minusMinutes(minutes.toLong()) <= now -> 0
        else -> minutes
    }

    /** Несколько строк — это список дел, если есть маркеры или строки короткие. Иначе первая строка — название, остальное — заметки. */
    fun lines(text: String): List<String> = text.lines().map { it.replace(BULLET, "").trim() }.filter { it.isNotEmpty() }

    fun looksLikeList(text: String): Boolean {
        val rows = text.lines().filter { it.isNotBlank() }
        return rows.size > 1 && (rows.count { BULLET.containsMatchIn(it) } * 2 > rows.size || rows.all { it.trim().length <= 60 && !it.contains("://") })
    }

    /** Название в первой строке, всё остальное — в заметки. */
    fun single(text: String): String {
        val rows = text.trim().lines()
        val rest = rows.drop(1).joinToString("\n").trim()
        return rows.first().trim() + if (rest.isEmpty()) "" else " // $rest"
    }

    /** Чаще всего повторяющиеся названия: одно касание вместо набора. */
    fun suggestions(snap: Snapshot, limit: Int = 8): List<Task> = snap.tasks
        .filter { it.horizon == Horizon.DAY && it.title.length in 2..40 && !it.isTest }
        .groupBy { plain(it.title) }.values
        .sortedWith(compareByDescending<List<Task>> { it.size }.thenByDescending { g -> g.maxOf { it.createdAt } })
        .take(limit).map { g -> g.maxBy { it.createdAt } }

    private val BULLET = Regex("^\\s*(?:[-–—*•▪☐☑✓]|\\[[ xх]?]|\\d{1,2}[.)])\\s+")
    val COLORS = listOf("coral", "amber", "lime", "green", "teal", "blue", "violet", "pink")
}

suspend fun Store.capture(d: Draft, now: LocalDateTime, remindMin: Int?, id: String = Uuids.random()): Undo = commit(Capture.ops(d, load(), now, remindMin, id))
