package kz.lifeplan.mobile.ui

import android.Manifest
import android.annotation.SuppressLint
import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.SystemClock
import android.view.ViewGroup
import android.webkit.GeolocationPermissions
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kz.lifeplan.mobile.PlannerApp
import kz.lifeplan.mobile.sync.ApiException
import kz.lifeplan.mobile.sync.GateTransport
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Экраны сайта внутри приложения: календарь, карта, итоги и настройки. Один WebView на всё,
 * переходы — внутри сайта, поэтому вкладки открываются сразу и работают без сети.
 */
class WebScreens(private val activity: ComponentActivity, private val app: PlannerApp) {
    enum class State { LOADING, READY, FAILED }

    var state by mutableStateOf(State.LOADING)
        private set
    var message by mutableStateOf("")
        private set
    var canGoBack by mutableStateOf(false)
        private set

    /** Сайт сам перешёл на «Сегодня»: у приложения для этого свой экран. */
    var onHome: () -> Unit = {}

    private var base = ""
    private var wanted = "/calendar"
    private var user: String? = null
    private val signingIn = AtomicBoolean()
    private var signedAt = 0L
    private var files: ValueCallback<Array<Uri>>? = null
    private var geo: Pair<String, GeolocationPermissions.Callback>? = null

    private val pickFile = activity.registerForActivityResult(ActivityResultContracts.GetMultipleContents()) { uris ->
        files?.onReceiveValue(uris.toTypedArray())
        files = null
    }
    private val askLocation = activity.registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { granted ->
        geo?.let { (origin, cb) -> cb.invoke(origin, granted.values.any { it }, false) }
        geo = null
    }

    @SuppressLint("SetJavaScriptEnabled")
    private val lazyView = lazy {
        WebView(activity).apply {
            // Без этого WebView считает высоту окна нулевой, и страницы с размером в dvh (карта) сжимаются.
            layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.setGeolocationEnabled(true)
            settings.userAgentString += " LifeplanApp/1"
            isVerticalScrollBarEnabled = false
            webViewClient = Client()
            webChromeClient = Chrome()
            addJavascriptInterface(Bridge(), "PlannerNative")
            setDownloadListener { url, _, _, type, _ -> download(url, type) }
        }
    }
    val view: WebView by lazyView

    /** [path] начинается с «/». Уже открытый сайт переходит без перезагрузки. */
    fun open(path: String) {
        wanted = path
        val now = app.session.baseUrl
        if (base == now && user == app.session.userId && state == State.READY) {
            view.evaluateJavascript("(()=>{const r=document.querySelector('#app')?.__vue_app__?.config.globalProperties.\$router;if(!r)return false;r.push(${GateTransport.js(path)});return true})()") { ok ->
                if (ok != "true") load()
            }
        } else load()
    }

    fun load() {
        base = app.session.baseUrl
        user = app.session.userId
        state = State.LOADING
        view.loadUrl(base + wanted)
    }

    fun back() = view.goBack()
    fun visible(on: Boolean) { if (lazyView.isInitialized()) { if (on) view.onResume() else view.onPause() } }
    fun destroy() { if (lazyView.isInitialized()) view.destroy() }

    /** Одного входа достаточно: приложение само получает код и открывает экраны сайта. */
    private fun signIn() {
        if (!signingIn.compareAndSet(false, true)) return
        // Только что вошли, а сайт снова просит вход: повторять по кругу нельзя, коды и попытки не бесконечны.
        if (SystemClock.elapsedRealtime() - signedAt < 60_000 && signedAt > 0) {
            signingIn.set(false)
            message = "Сайт не принял вход приложения. Попробуйте через минуту."
            state = State.FAILED
            return
        }
        state = State.LOADING
        app.scope.launch(Dispatchers.Main) {
            try {
                app.sync.webSignIn()
                signedAt = SystemClock.elapsedRealtime()
                load()
            } catch (e: ApiException) {
                message = e.message.orEmpty()
                state = State.FAILED
            } finally {
                signingIn.set(false)
            }
        }
    }

    private fun download(url: String, type: String?) {
        if (!GateTransport.sameSite(base, url)) return
        val request = DownloadManager.Request(Uri.parse(url)).setMimeType(type).setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            .addRequestHeader("Cookie", android.webkit.CookieManager.getInstance().getCookie(url).orEmpty())
        activity.getSystemService(DownloadManager::class.java).enqueue(request)
    }

    private var saving: Pair<String, String>? = null
    private val pickPlace = activity.registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val uri = r.data?.data
        val text = saving?.second
        saving = null
        if (uri != null && text != null) app.scope.launch(Dispatchers.IO) {
            activity.contentResolver.openOutputStream(uri, "wt")?.use { it.write(text.toByteArray()) }
        }
    }

    /** Что страницам сайта доступно от приложения. Главное окно не уходит с нашего домена, чужие ссылки открывает браузер. */
    private inner class Bridge {
        /** Страница /gate сообщает о готовности и здесь; отвечать незачем. */
        @android.webkit.JavascriptInterface fun onReady() = Unit

        /** «Сохранить как»: скачивание созданных на странице файлов WebView не умеет. */
        @android.webkit.JavascriptInterface
        fun saveFile(name: String, mime: String, text: String) {
            activity.runOnUiThread {
                saving = name to text
                val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name)
                runCatching { pickPlace.launch(intent) }
            }
        }
    }

    private inner class Client : WebViewClient() {
        private var failed = false

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            if (GateTransport.sameSite(base, request.url.toString())) return false
            // Чужие ссылки — в браузер, а не внутрь приложения.
            if (request.url.scheme in setOf("https", "http", "geo", "mailto", "tel")) {
                runCatching { activity.startActivity(Intent(Intent.ACTION_VIEW, request.url).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
            }
            return true
        }

        override fun onPageStarted(view: WebView, url: String?, favicon: android.graphics.Bitmap?) { failed = false }

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (!request.isForMainFrame) return
            failed = true
            message = "Нет связи с сайтом. «Сегодня» и быстрый ввод работают без сети."
            state = State.FAILED
        }

        override fun onPageFinished(view: WebView, url: String?) { if (!failed && !signingIn.get() && state == State.LOADING) state = State.READY }

        override fun doUpdateVisitedHistory(view: WebView, url: String, isReload: Boolean) {
            canGoBack = view.canGoBack()
            val uri = Uri.parse(url)
            if (!GateTransport.sameSite(base, url)) return
            if (uri.path == "/login") signIn()
            else if (uri.path == "/" && state == State.READY && wanted != "/") onHome()
        }
    }

    private inner class Chrome : WebChromeClient() {
        override fun onGeolocationPermissionsShowPrompt(origin: String, callback: GeolocationPermissions.Callback) {
            if (!GateTransport.sameSite(base, origin)) return callback.invoke(origin, false, false)
            val ok = ContextCompat.checkSelfPermission(activity, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
            if (ok) return callback.invoke(origin, true, false)
            geo = origin to callback
            askLocation.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
        }

        override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
            files?.onReceiveValue(null)
            files = callback
            pickFile.launch("*/*")
            return true
        }
    }
}

@Composable
fun WebScreen(web: WebScreens, bottom: Dp, onConnect: () -> Unit, signedIn: Boolean) {
    val p = LocalPalette.current
    Box(Modifier.fillMaxSize().background(p.bg).statusBarsPadding().imePadding().padding(bottom = bottom)) {
        if (!signedIn) return@Box Message("Этот раздел живёт на сайте", "Подключите сайт один раз, дальше всё откроется само.", "Подключить сайт", onConnect)
        AndroidView({ web.view.also { v -> (v.parent as? ViewGroup)?.removeView(v) } }, Modifier.fillMaxSize())
        when (web.state) {
            WebScreens.State.LOADING -> Box(Modifier.fillMaxSize().background(p.bg), Alignment.Center) { androidx.compose.material3.CircularProgressIndicator(color = p.accent) }
            WebScreens.State.FAILED -> Box(Modifier.fillMaxSize().background(p.bg)) { Message("Не открылось", web.message, "Попробовать ещё раз") { web.load() } }
            WebScreens.State.READY -> Unit
        }
        DisposableEffect(web) {
            web.visible(true)
            // Сайт отправляет свои правки, когда его прячут; забираем их следом.
            onDispose { web.visible(false) }
        }
    }
}

@Composable
private fun Message(title: String, text: String, button: String, onClick: () -> Unit) = Column(
    Modifier.fillMaxSize().padding(32.dp), Arrangement.spacedBy(12.dp, Alignment.CenterVertically), Alignment.CenterHorizontally,
) {
    val p = LocalPalette.current
    Text(title, style = Type.title, color = p.ink, textAlign = TextAlign.Center)
    Text(text, style = Type.body, color = p.ink2, textAlign = TextAlign.Center)
    MainButton(button, onClick = onClick)
}

fun openUrl(context: Context, url: String) {
    runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
}

