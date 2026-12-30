package kz.lifeplan.mobile

import android.content.Context
import androidx.core.content.edit
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.time.LocalTime

/** Настройки этого телефона. На сайт не уходят: на другом устройстве время напоминаний может быть другим. */
data class PhoneSettings(
    val morning: LocalTime? = LocalTime.of(8, 0),
    val evening: LocalTime? = LocalTime.of(21, 0),
    /** Напоминание для новой задачи со временем; null — не ставить. */
    val remindMin: Int? = 10,
    /** Показывать задачи в календаре телефона. */
    val calendar: Boolean = false,
)

class SettingsStore(context: Context) {
    private val prefs = context.getSharedPreferences("settings", Context.MODE_PRIVATE)
    private val _state = MutableStateFlow(read())
    val state = _state.asStateFlow()

    private fun read(): PhoneSettings {
        val d = PhoneSettings()
        fun time(key: String, default: LocalTime?) =
            prefs.getString(key, null).let { if (it == null) default else if (it.isEmpty()) null else LocalTime.parse(it) }
        return PhoneSettings(
            time("morning", d.morning), time("evening", d.evening),
            if (prefs.contains("remind")) prefs.getInt("remind", 10).takeIf { it >= 0 } else d.remindMin,
            prefs.getBoolean("calendar", d.calendar),
        )
    }

    fun set(s: PhoneSettings) {
        prefs.edit(commit = true) {
            putString("morning", s.morning?.toString().orEmpty())
            putString("evening", s.evening?.toString().orEmpty())
            putInt("remind", s.remindMin ?: -1)
            putBoolean("calendar", s.calendar)
        }
        _state.value = s
    }
}
