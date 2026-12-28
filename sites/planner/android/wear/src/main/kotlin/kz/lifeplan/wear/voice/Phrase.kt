package kz.lifeplan.wear.voice

import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import kz.lifeplan.shared.AreaRef
import kz.lifeplan.shared.Importance
import kz.lifeplan.shared.QuickParser
import kz.lifeplan.shared.watch.WatchArea
import kz.lifeplan.shared.watch.WatchImportance

/** Что удалось понять из сказанного. */
data class ParsedPhrase(
    val title: String,
    val date: LocalDate,
    val startTime: LocalTime? = null,
    val durationMin: Int? = null,
    val importance: WatchImportance = WatchImportance.NEED,
    val phrase: String = title,
) {
    companion object {
        /** Те же правила, что на телефоне и сайте. */
        fun parse(text: String, now: LocalDateTime, areas: List<WatchArea>): ParsedPhrase {
            val task = QuickParser.parse(text, now, areas.map { AreaRef(it.id, it.name) })
            return ParsedPhrase(
                // Сказали только «завтра в шесть» — лучше сохранить фразу, чем пустую задачу.
                title = task.title.ifBlank { text.trim() },
                date = task.date ?: now.toLocalDate(),
                startTime = task.startTime,
                durationMin = task.durationMin,
                importance = when (task.importance) {
                    Importance.MUST -> WatchImportance.MUST
                    Importance.NEED -> WatchImportance.NEED
                    Importance.WANT -> WatchImportance.WANT
                },
                phrase = text.trim(),
            )
        }
    }
}
