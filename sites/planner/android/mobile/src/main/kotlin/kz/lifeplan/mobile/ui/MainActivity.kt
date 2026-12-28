package kz.lifeplan.mobile.ui

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarResult
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import android.app.StatusBarManager
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.graphics.drawable.Icon
import kz.lifeplan.mobile.widget.QuickAddTile
import kz.lifeplan.mobile.widget.TodayWidgetReceiver
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonElement
import kz.lifeplan.mobile.PhoneSettings
import kz.lifeplan.mobile.PlannerApp
import kz.lifeplan.mobile.R
import kz.lifeplan.mobile.calendar.PhoneCalendar
import kz.lifeplan.mobile.data.Op
import kz.lifeplan.mobile.data.Table
import kz.lifeplan.mobile.data.Task
import kz.lifeplan.mobile.data.Undo
import kz.lifeplan.mobile.data.fields
import kz.lifeplan.mobile.sync.ApiException
import kz.lifeplan.mobile.sync.SyncWorker
import kz.lifeplan.shared.Dates
import kz.lifeplan.shared.TaskStatus
import java.time.LocalDate
import java.time.LocalDateTime

enum class Tab(val title: String, val icon: Int, val path: String) {
    TODAY("Сегодня", R.drawable.ic_sun, "/"),
    CALENDAR("Календарь", R.drawable.ic_calendar_days, "/calendar"),
    MAP("Карта", R.drawable.ic_map_pinned, "/map"),
    REVIEWS("Итоги", R.drawable.ic_chart_no_axes_column, "/reviews"),
}

class MainActivity : ComponentActivity() {
    private val app by lazy { PlannerApp.of(this) }
    private lateinit var web: WebScreens
    private val snackbar = SnackbarHostState()

    private var tab by mutableStateOf(Tab.TODAY)
    private var day by mutableStateOf<LocalDate?>(null)
    private var openTask by mutableStateOf<String?>(null)
    private var focusComment by mutableStateOf(false)
    private var screen by mutableStateOf("")
    private var justDone by mutableStateOf<String?>(null)
    private var rating by mutableStateOf<Int?>(null)
    private var ratingId: String? = null
    private var busy by mutableStateOf(false)
    private var error by mutableStateOf("")
    private var resumed by mutableStateOf(0)

    private val askCalendar = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        if (app.calendar.allowed()) setCalendar(true)
        else lifecycleScope.launch { snackbar.showSnackbar("Без доступа к календарю задачи там не показать. Разрешить можно в настройках телефона") }
    }
    private val askNotifications = registerForActivityResult(ActivityResultContracts.RequestPermission()) { resumed++ }

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        web = WebScreens(this, app)
        web.onHome = { tab = Tab.TODAY }
        savedInstanceState?.let {
            tab = Tab.entries[it.getInt("tab")]
            openTask = it.getString("task")
            day = Dates.parseDay(it.getString("day"))
            screen = it.getString("screen").orEmpty()
            if (tab != Tab.TODAY && app.session.info.value.signedIn) web.open(tab.path)
        } ?: handle(intent)
        setContent { PlannerTheme { Root() } }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handle(intent)
    }

    override fun onSaveInstanceState(out: Bundle) {
        super.onSaveInstanceState(out)
        out.putInt("tab", tab.ordinal)
        out.putString("task", openTask)
        out.putString("day", day?.toString())
        out.putString("screen", screen)
    }

    private fun handle(intent: Intent) {
        openTask = intent.getStringExtra(EXTRA_TASK)
        if (intent.action == ACTION_HERE) go(Tab.MAP) else if (openTask != null) go(Tab.TODAY)
    }

    override fun onResume() {
        super.onResume()
        resumed++
        app.requestSync()
        lifecycleScope.launch { app.refreshWidgets() }
    }

    override fun onStop() {
        super.onStop()
        // Уходя, отправляем правки сразу, а не через две секунды.
        if (app.session.info.value.signedIn) SyncWorker.soon(app, java.time.Duration.ZERO)
    }

    override fun onDestroy() {
        web.destroy()
        super.onDestroy()
    }

    private fun go(next: Tab) {
        if (tab != Tab.TODAY && next == Tab.TODAY) {
            // Сайт отправляет правки, когда его прячут; забираем их чуть позже.
            SyncWorker.soon(app, java.time.Duration.ofSeconds(4))
        }
        tab = next
        if (next == Tab.TODAY) day = null else if (app.session.info.value.signedIn) web.open(next.path)
    }

    // ---------- действия ----------

    private fun perform(message: String?, block: suspend () -> Undo) {
        app.scope.launch {
            val undo = block()
            if (message != null) launch(kotlinx.coroutines.Dispatchers.Main) { offerUndo(message, undo) }
        }
    }

    private var toast: Job? = null
    private fun offerUndo(message: String, undo: Undo) {
        toast?.cancel()
        toast = lifecycleScope.launch {
            if (snackbar.showSnackbar(message, "Отменить", duration = SnackbarDuration.Short) == SnackbarResult.ActionPerformed) app.scope.launch { undo() }
        }
    }

    private val actions = object : TodayActions, TaskActions {
        override fun day(d: LocalDate) { this@MainActivity.day = d; closeRating() }
        override fun toggle(t: Task) {
            if (t.isOpen) { rating = null; ratingId = null; justDone = t.id } else if (justDone == t.id) justDone = null
            perform(null) { app.store.toggleTask(t.id) }
        }
        override fun skip(t: Task) { openTask = null; perform("Пропущено") { app.store.finishTask(t.id, TaskStatus.SKIPPED) } }
        override fun open(id: String) { focusComment = false; openTask = id }
        override fun update(id: String, patch: Map<String, JsonElement>) = perform(null) { app.store.updateTask(id, patch) }
        override fun move(tasks: List<Task>, to: LocalDate) {
            val where = Dates.relative(to, app.store.today())
            perform(if (tasks.size == 1) "Перенесено на $where" else "Перенесено на $where: ${tasks.size}") {
                val undos = tasks.map { app.store.moveTask(it.id, to) }
                suspend { undos.reversed().forEach { it() } }
            }
        }
        override fun add(day: LocalDate?, parent: Task?) = startActivity(QuickAddActivity.intent(this@MainActivity, day, parent?.id))
        override fun rate(t: Task, rating: Int) {
            this@MainActivity.rating = rating
            val id = ratingId ?: kz.lifeplan.shared.Uuids.random().also { ratingId = it }
            // Передумал и коснулся другого лица: меняем ту же запись, а не создаём вторую.
            perform(null) { app.store.commit(listOf(Op(Table.COMMENTS, id, fields("task_id" to t.id, "rating" to rating, "is_test" to t.isTest)))) }
        }
        override fun conclude(t: Task) { focusComment = true; openTask = t.id }
        override fun closeRating() { justDone = null; rating = null; ratingId = null }
        override fun comment(t: Task, text: String, rating: Int?) = perform(null) { app.store.addComment(t.id, text, rating) }
        override fun timer(t: Task, start: Boolean) = perform(null) { if (start) app.store.startTimer(t.id) else app.store.stopTimer() }
        override fun remove(t: Task) { openTask = null; perform("Удалено") { app.store.removeTask(t.id) } }
        override fun settings() { screen = "settings" }
        override fun connect() { error = ""; screen = "connect" }
    }

    @SuppressLint("BatteryLife")
    private val settingsActions = object : SettingsActions {
        override fun back() { screen = "" }
        override fun connect() = actions.connect()
        override fun logout() { lifecycleScope.launch { if (!app.sync.logout()) snackbar.showSnackbar("Нет связи с сайтом. Выйти можно, когда все правки отправлены") } }
        override fun sync() { lifecycleScope.launch { app.sync.sync() } }
        override fun save(s: PhoneSettings) {
            app.settings.set(s)
            app.scope.launch { app.reminders.refresh(); app.watch.publish() }
        }
        override fun webSettings() { screen = "web" ; web.open("/settings") }
        override fun allowNotifications() {
            if (Build.VERSION.SDK_INT >= 33 && !app.notifications.allowed() && shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
            else startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))
        }
        // Приложение ставится не из магазина и живёт напоминаниями, поэтому просим об этом прямо.
        override fun allowBackground() { runCatching { startActivity(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName"))) } }
        override fun addWidget() = askForWidget()
        override fun addTile() = askForTile()
        override fun showInCalendar(on: Boolean) { if (on && !app.calendar.allowed()) askCalendar.launch(PhoneCalendar.PERMISSIONS) else setCalendar(on) }
    }

    private fun setCalendar(on: Boolean) {
        app.settings.set(app.settings.state.value.copy(calendar = on))
        app.refreshCalendar()
    }

    private fun askForWidget() {
        val widgets = AppWidgetManager.getInstance(this)
        if (widgets.isRequestPinAppWidgetSupported) widgets.requestPinAppWidget(ComponentName(this, TodayWidgetReceiver::class.java), null, null)
        else lifecycleScope.launch { snackbar.showSnackbar("Удерживайте пустое место на главном экране, затем «Виджеты»") }
    }

    private fun askForTile() {
        if (Build.VERSION.SDK_INT < 33) return
        getSystemService(StatusBarManager::class.java).requestAddTileService(
            ComponentName(this, QuickAddTile::class.java), getString(R.string.quick_add), Icon.createWithResource(this, R.drawable.ic_plus), mainExecutor,
        ) { result ->
            if (result == StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ALREADY_ADDED) lifecycleScope.launch { snackbar.showSnackbar("Кнопка уже в шторке") }
        }
    }

    private fun connect(block: suspend () -> Unit) {
        busy = true
        error = ""
        lifecycleScope.launch {
            try {
                block()
                screen = ""
                SyncWorker.periodic(app)
                app.sync.sync()
            } catch (e: ApiException) {
                error = e.message.orEmpty()
            } finally {
                busy = false
            }
        }
    }

    // ---------- вид ----------

    @OptIn(ExperimentalMaterial3Api::class)
    @Composable
    private fun Root() {
        val p = LocalPalette.current
        val state by app.store.state.collectAsStateWithLifecycle()
        val info by app.session.info.collectAsStateWithLifecycle()
        val sync by app.sync.state.collectAsStateWithLifecycle()
        val settings by app.settings.state.collectAsStateWithLifecycle()
        val timing = state?.runningTimer != null
        // Обычно хватает раза в полминуты; пока идёт таймер, время видно по секундам.
        val now by produceState(LocalDateTime.now(), timing, resumed) { while (true) { value = LocalDateTime.now(); delay(if (timing) 1000 else 30_000) } }
        val barHeight = 64.dp + WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()

        LaunchedEffect(Unit) { if (Build.VERSION.SDK_INT >= 33 && !app.notifications.allowed()) askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS) }
        BackHandler(screen.isEmpty() && tab != Tab.TODAY) { if (web.canGoBack) web.back() else go(Tab.TODAY) }
        BackHandler(screen.isEmpty() && tab == Tab.TODAY && day != null) { day = null }
        BackHandler(screen.isNotEmpty()) { screen = if (screen == "web") "settings" else "" }

        Box(Modifier.fillMaxSize().background(p.bg)) {
            val snap = state ?: return@Box
            when (screen) {
                "settings" -> {
                    val sleeping = remember(resumed) { !getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(packageName) }
                    val off = remember(resumed) { !app.notifications.allowed() }
                    SettingsScreen(info, sync, settings, off, sleeping, settingsActions)
                }
                "connect" -> ConnectScreen(
                    info.baseUrl, busy, error, { screen = "" }, { openUrl(this@MainActivity, "${info.baseUrl}/settings") }, app.session::setBaseUrl,
                    { code -> connect { app.sync.claim(code) } }, { login, password -> connect { app.sync.login(login, password) } },
                )
                "web" -> WebScreen(web, WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding(), actions::connect, info.signedIn)
                else -> {
                    if (tab == Tab.TODAY) TodayScreen(snap, day ?: now.toLocalDate(), now, justDone, rating, sync, PaddingValues(bottom = barHeight), actions)
                    else WebScreen(web, barHeight, actions::connect, info.signedIn)
                    BottomBar(tab, Modifier.align(Alignment.BottomCenter), ::go) { actions.add(day.takeIf { tab == Tab.TODAY }) }
                }
            }
            SnackbarHost(snackbar, Modifier.align(Alignment.BottomCenter).padding(bottom = barHeight))

            val task = snap.task(openTask)
            if (task != null) ModalBottomSheet(
                { openTask = null }, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true), containerColor = p.bg,
            ) { TaskCard(snap, task, now, actions, focusComment) }
        }
    }

    companion object {
        const val ACTION_HERE = "kz.lifeplan.HERE"
        private const val EXTRA_TASK = "task"

        fun intent(context: Context, taskId: String? = null): Intent =
            Intent(context, MainActivity::class.java).setAction(Intent.ACTION_VIEW).putExtra(EXTRA_TASK, taskId).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }
}

@Composable
fun BottomBar(tab: Tab, modifier: Modifier, onTab: (Tab) -> Unit, onAdd: () -> Unit) {
    val p = LocalPalette.current
    Column(modifier.fillMaxWidth().background(p.surface)) {
        Box(Modifier.fillMaxWidth().height(1.dp).background(p.line))
        Row(Modifier.fillMaxWidth().navigationBarsPadding().height(63.dp), verticalAlignment = Alignment.CenterVertically) {
            for (t in Tab.entries) {
                if (t == Tab.MAP) Box(Modifier.weight(1f), Alignment.Center) {
                    Box(Modifier.size(56.dp, 48.dp).clip(RoundedCornerShape(18.dp)).background(p.action).clickable(role = Role.Button, onClick = onAdd), Alignment.Center) {
                        Glyph(R.drawable.ic_plus, "Новая задача", 26.dp, p.onAction)
                    }
                }
                val color = if (t == tab) p.accent else p.ink2
                Column(
                    Modifier.weight(1f).height(63.dp).clickable(role = Role.Tab) { onTab(t) }.semantics { selected = t == tab },
                    androidx.compose.foundation.layout.Arrangement.spacedBy(3.dp, Alignment.CenterVertically), Alignment.CenterHorizontally,
                ) {
                    Glyph(t.icon, null, 22.dp, color)
                    Text(t.title, style = Type.tiny, fontWeight = FontWeight(550), color = color, maxLines = 1)
                }
            }
        }
    }
}
