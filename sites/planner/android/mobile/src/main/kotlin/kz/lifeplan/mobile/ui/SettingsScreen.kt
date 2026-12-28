package kz.lifeplan.mobile.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kz.lifeplan.mobile.BuildConfig
import kz.lifeplan.mobile.PhoneSettings
import kz.lifeplan.mobile.R
import kz.lifeplan.mobile.sync.Session
import kz.lifeplan.mobile.sync.SyncState
import kz.lifeplan.shared.Dates
import android.os.Build
import java.time.LocalTime
import java.time.ZoneId

interface SettingsActions {
    fun back()
    fun connect()
    fun logout()
    fun sync()
    fun save(s: PhoneSettings)
    fun webSettings()
    fun allowNotifications()
    fun allowBackground()
    fun addWidget()
    fun addTile()
    fun showInCalendar(on: Boolean)
}

@Composable
fun SettingsScreen(info: Session.Info, sync: SyncState, s: PhoneSettings, notificationsOff: Boolean, sleeping: Boolean, act: SettingsActions) {
    val p = LocalPalette.current
    var picking by remember { mutableStateOf("") }
    Column(
        Modifier.fillMaxSize().background(p.bg).verticalScroll(rememberScrollState()).statusBarsPadding().navigationBarsPadding().padding(bottom = 24.dp),
        Arrangement.spacedBy(22.dp),
    ) {
        Row(Modifier.padding(start = 6.dp, top = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            GlyphButton(R.drawable.ic_chevron_left, "Назад", onClick = act::back)
            Text("Настройки", style = Type.headline, color = p.ink)
        }
        if (notificationsOff) Card("Напоминания выключены", "Телефон не разрешает приложению показывать уведомления.", "Разрешить", act::allowNotifications)
        else if (sleeping) Card("Напоминания могут опаздывать", "Телефон экономит батарею и усыпляет приложение. Разрешите ему работать в фоне.", "Разрешить", act::allowBackground)

        Group("Сайт") {
            if (info.signedIn) {
                Line(info.name.ifBlank { "Подключён" }, syncText(sync))
                Row(Modifier.padding(horizontal = 6.dp)) {
                    TextLink("Обновить", act::sync)
                    TextLink("Типы задач и данные", act::webSettings)
                    TextLink("Выйти", act::logout)
                }
            } else {
                Line("Не подключён", "Задачи хранятся только на этом телефоне")
                MainButton("Подключить", Modifier.padding(start = 16.dp, end = 16.dp, bottom = 14.dp), onClick = act::connect)
            }
        }
        Group("Напоминания") {
            Toggle("Утром: план на день", s.morning, { picking = "morning" }) { act.save(s.copy(morning = if (it) PhoneSettings().morning else null)) }
            Toggle("Вечером: что осталось", s.evening, { picking = "evening" }) { act.save(s.copy(evening = if (it) PhoneSettings().evening else null)) }
            Text("Новую задачу со временем напоминать", Modifier.padding(start = 16.dp, end = 16.dp, top = 10.dp, bottom = 8.dp), style = Type.body, color = p.ink)
            ChipFlow(16.dp) {
                listOf(null, 0, 5, 10, 15, 30, 60).forEach { m ->
                    Chip(if (m == null) "Нет" else if (m == 0) "В начале" else "За ${Dates.duration(m)}", s.remindMin == m) { act.save(s.copy(remindMin = m)) }
                }
            }
            androidx.compose.foundation.layout.Spacer(Modifier.heightIn(min = 14.dp))
        }
        Group("Календарь телефона") {
            Row(Modifier.fillMaxWidth().padding(16.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
                Column(Modifier.weight(1f), Arrangement.spacedBy(3.dp)) {
                    Text("Показывать задачи", style = Type.strong, color = p.ink)
                    Text("В Samsung или Google Календаре. Менять их нужно здесь", style = Type.small, color = p.ink2)
                }
                Switch(s.calendar, act::showInCalendar, Modifier.semantics { contentDescription = "Показывать задачи в календаре телефона" })
            }
        }
        Group("Записывать быстрее") {
            Line("Виджет на главный экран", "Дела на сегодня: отметить и добавить, не открывая приложение")
            Row(Modifier.padding(start = 6.dp, bottom = 6.dp)) { TextLink("Добавить виджет", act::addWidget) }
            if (Build.VERSION.SDK_INT >= 33) {
                Line("Кнопка в шторке", "Новая задача из любого места телефона")
                Row(Modifier.padding(start = 6.dp, bottom = 6.dp)) { TextLink("Добавить кнопку", act::addTile) }
            }
        }
        Text("Версия ${BuildConfig.VERSION_NAME}", Modifier.padding(horizontal = 20.dp), style = Type.small, color = p.ink3)
    }
    if (picking == "morning") PickTime(s.morning ?: LocalTime.of(8, 0), { picking = "" }) { act.save(s.copy(morning = it)) }
    if (picking == "evening") PickTime(s.evening ?: LocalTime.of(21, 0), { picking = "" }) { act.save(s.copy(evening = it)) }
}

private fun syncText(s: SyncState): String {
    val waiting = if (s.pending > 0) ", ждут отправки: ${s.pending}" else ""
    return when (s.status) {
        SyncState.Status.SYNCING -> "Обмен с сайтом…"
        SyncState.Status.OFFLINE -> "Нет связи с сайтом$waiting"
        SyncState.Status.ERROR -> "${s.message}$waiting"
        SyncState.Status.SIGNED_OUT -> "Нужно войти заново"
        SyncState.Status.IDLE -> (s.last?.let { "Обновлено в ${Dates.time(it.atZone(ZoneId.systemDefault()).toLocalTime())}" } ?: "Подключён") + waiting +
            if (s.rejected > 0) ". Сайт не принял записей: ${s.rejected}" else ""
    }
}

@Composable
private fun Group(title: String, content: @Composable () -> Unit) {
    val p = LocalPalette.current
    Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp), Arrangement.spacedBy(8.dp)) {
        Text(title, style = Type.title, color = p.ink)
        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(p.surface)) { content() }
    }
}

@Composable
private fun Line(title: String, text: String) = Column(Modifier.padding(16.dp), Arrangement.spacedBy(3.dp)) {
    Text(title, style = Type.strong, color = LocalPalette.current.ink)
    Text(text, style = Type.small, color = LocalPalette.current.ink2)
}

@Composable
private fun Card(title: String, text: String, button: String, onClick: () -> Unit) {
    val p = LocalPalette.current
    Column(Modifier.padding(horizontal = 16.dp).fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(p.accentSoft).padding(16.dp), Arrangement.spacedBy(8.dp)) {
        Text(title, style = Type.strong, color = p.ink)
        Text(text, style = Type.small, color = p.ink)
        MainButton(button, onClick = onClick)
    }
}

@Composable
private fun Toggle(title: String, time: LocalTime?, onPick: () -> Unit, onSwitch: (Boolean) -> Unit) {
    val p = LocalPalette.current
    Row(Modifier.fillMaxWidth().clickable(enabled = time != null, role = Role.Button, onClick = onPick).heightIn(min = 60.dp).padding(horizontal = 16.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
        Text(title, Modifier.weight(1f), style = Type.body, color = p.ink)
        if (time != null) Text(Dates.time(time), style = Type.time, color = p.ink)
        Switch(time != null, onSwitch)
    }
}

/** Подключение кодом с сайта: 8 цифр. Пароль — запасной путь, адрес сайта — для переезда. */
@Composable
fun ConnectScreen(baseUrl: String, busy: Boolean, error: String, onBack: () -> Unit, onOpenSite: () -> Unit, onUrl: (String) -> Unit, onCode: (String) -> Unit, onPassword: (String, String) -> Unit) {
    val p = LocalPalette.current
    var code by rememberSaveable { mutableStateOf("") }
    var byPassword by rememberSaveable { mutableStateOf(false) }
    var login by rememberSaveable { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var url by rememberSaveable(baseUrl) { mutableStateOf(baseUrl) }
    var editUrl by rememberSaveable { mutableStateOf(false) }
    Column(
        Modifier.fillMaxSize().background(p.bg).verticalScroll(rememberScrollState()).statusBarsPadding().navigationBarsPadding().imePadding().padding(bottom = 24.dp),
        Arrangement.spacedBy(16.dp),
    ) {
        Row(Modifier.padding(start = 6.dp, top = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            GlyphButton(R.drawable.ic_chevron_left, "Назад", onClick = onBack)
            Text("Подключить сайт", style = Type.headline, color = p.ink)
        }
        val side = Modifier.padding(horizontal = 20.dp).fillMaxWidth()
        if (!byPassword) {
            Text("На сайте откройте «Настройки», нажмите «Подключить телефон» и введите здесь 8 цифр. Код действует 5 минут.", side, style = Type.body, color = p.ink2)
            Field(side) {
                PlainField(
                    code, { v ->
                        val next = v.filter { it.isDigit() }.take(8)
                        val full = next.length == 8 && code.length < 8
                        code = next
                        if (full && !busy) onCode(next)
                    },
                    "0000 0000", Type.headline.copy(letterSpacing = 6.sp, textAlign = TextAlign.Center), Modifier.fillMaxWidth(), singleLine = true,
                    keyboard = KeyboardOptions(keyboardType = KeyboardType.Number, imeAction = ImeAction.Done), actions = KeyboardActions(onDone = { onCode(code) }),
                )
            }
        } else {
            Field(side) { PlainField(login, { login = it }, "Логин", Type.body, Modifier.fillMaxWidth(), singleLine = true, keyboard = KeyboardOptions(autoCorrectEnabled = false, imeAction = ImeAction.Next)) }
            Field(side) {
                androidx.compose.foundation.text.BasicTextField(
                    password, { password = it }, Modifier.fillMaxWidth(), textStyle = Type.body.copy(color = p.ink), singleLine = true,
                    visualTransformation = androidx.compose.ui.text.input.PasswordVisualTransformation(), cursorBrush = androidx.compose.ui.graphics.SolidColor(p.accent),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done), keyboardActions = KeyboardActions(onDone = { onPassword(login, password) }),
                    decorationBox = { inner -> androidx.compose.foundation.layout.Box { if (password.isEmpty()) Text("Пароль", style = Type.body, color = p.ink3); inner() } },
                )
            }
        }
        if (error.isNotEmpty()) Text(error, side, style = Type.small, fontWeight = FontWeight(600), color = p.accent)
        MainButton(
            if (busy) "Подключаю…" else "Подключить", side, enabled = !busy && if (byPassword) login.isNotBlank() && password.isNotEmpty() else code.length == 8,
        ) { if (byPassword) onPassword(login, password) else onCode(code) }
        Column(Modifier.padding(horizontal = 10.dp)) {
            TextLink(if (byPassword) "Войти по коду" else "Войти по логину и паролю") { byPassword = !byPassword }
            TextLink("Открыть сайт в браузере", onOpenSite)
            if (!editUrl) TextLink("Адрес: ${baseUrl.substringAfter("://")}") { editUrl = true }
        }
        if (editUrl) Field(side) {
            PlainField(
                url, { url = it }, "Адрес сайта", Type.body, Modifier.fillMaxWidth(), singleLine = true, keyboard = KeyboardOptions(keyboardType = KeyboardType.Uri, imeAction = ImeAction.Done),
                actions = KeyboardActions(onDone = { if (url.isNotBlank()) { onUrl(url); editUrl = false } }),
            )
        }
    }
}

@Composable
private fun Field(modifier: Modifier, content: @Composable () -> Unit) =
    androidx.compose.foundation.layout.Box(modifier.clip(RoundedCornerShape(14.dp)).background(LocalPalette.current.surface).padding(16.dp)) { content() }
