package kz.lifeplan.mobile.data

import kz.lifeplan.shared.Dates
import kz.lifeplan.shared.Horizon
import kz.lifeplan.shared.TaskStatus
import java.time.Duration
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime

/** Цель на неделю, месяц или год и её шаги. */
data class Goal(val task: Task, val done: Int, val total: Int)

/** Что показать за день. Порядок и правила как на сайте (`web/src/features/today/dayPlan.ts`). */
data class DayPlan(
    val overdue: List<Task>, val timed: List<Task>, val anytime: List<Task>, val finished: List<Task>,
    val goals: List<Goal>, val undated: List<Task>, val done: Int, val total: Int, val leftMin: Int,
) {
    data class Next(val task: Task, val state: State, val minutes: Int) { enum class State { NOW, SOON, FREE } }

    /** Что делать сейчас: идущая задача, скорая, важная без времени, а если таких нет — ближайшая впереди. */
    fun next(now: LocalTime): Next? {
        val minute = now.toSecondOfDay() / 60
        fun start(t: Task) = t.startTime!!.toSecondOfDay() / 60
        fun end(t: Task) = start(t) + (t.durationMin ?: 30)
        val open = timed.filter { it.isOpen }
        open.find { start(it) <= minute && minute < end(it) }?.let { return Next(it, Next.State.NOW, end(it) - minute) }
        val soon = open.find { start(it) > minute }
        val wait = soon?.let { start(it) - minute } ?: 0
        val free = anytime.find { it.isOpen }
        if (soon != null && (wait <= 60 || free == null)) return Next(soon, Next.State.SOON, wait)
        return free?.let { Next(it, Next.State.FREE, wait) }
    }

    companion object {
        private val byImportance = compareBy<Task>({ it.importance }, { it.number ?: Int.MAX_VALUE }, { it.createdAt })
        private val byTime = compareBy<Task> { it.startTime }.then(byImportance)

        /** [hold] — только что отмеченная задача: остаётся на месте, пока её оценивают. */
        fun of(snap: Snapshot, day: LocalDate, today: LocalDate, hold: String? = null): DayPlan {
            fun open(t: Task) = t.isOpen || t.id == hold
            val daily = snap.tasks.filter { it.horizon == Horizon.DAY }
            val mine = daily.filter { it.date == day }
            val goals = snap.tasks
                .filter { t -> t.horizon != Horizon.DAY && t.isOpen && (t.date?.let { Dates.periodStart(t.horizon, it) == Dates.periodStart(t.horizon, day) } ?: true) }
                .sortedWith(compareBy<Task> { it.horizon }.then(byImportance))
                .map { goal ->
                    val steps = snap.tasks.filter { it.parentId == goal.id && it.status != TaskStatus.SKIPPED }
                    Goal(goal, steps.count { it.status == TaskStatus.DONE }, steps.size)
                }
            return DayPlan(
                overdue = if (day == today) daily.filter { open(it) && it.date?.isBefore(today) == true }.sortedWith(compareBy<Task> { it.date }.then(byImportance)) else emptyList(),
                timed = mine.filter { open(it) && it.startTime != null }.sortedWith(byTime),
                anytime = mine.filter { open(it) && it.startTime == null }.sortedWith(byImportance),
                finished = mine.filter { !open(it) },
                goals = goals,
                undated = if (day == today) daily.filter { it.date == null && open(it) }.sortedWith(byImportance) else emptyList(),
                done = mine.count { it.status == TaskStatus.DONE },
                total = mine.count { it.status != TaskStatus.SKIPPED },
                leftMin = mine.filter { it.isOpen }.sumOf { it.durationMin ?: 0 },
            )
        }

        /** Время прошло, а задача ещё открыта. */
        fun isLate(t: Task, now: LocalDateTime): Boolean {
            val date = t.date ?: return false
            val time = t.startTime ?: return false
            return t.isOpen && date == now.toLocalDate() && Duration.between(date.atTime(time).plusMinutes((t.durationMin ?: 30).toLong()), now) >= Duration.ZERO
        }
    }
}
