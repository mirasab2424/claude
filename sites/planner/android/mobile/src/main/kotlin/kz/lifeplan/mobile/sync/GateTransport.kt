package kz.lifeplan.mobile.sync

import android.annotation.SuppressLint
import android.content.Context
import android.net.Uri
import android.webkit.JavascriptInterface
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.serialization.json.JsonPrimitive
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicInteger

/**
 * Запросы через страницу `/gate` своего сайта в невидимом WebView (CONTRACT.md §7).
 * Хостинг пускает только настоящий браузер; WebView им и является, поэтому проверку страница проходит сама.
 */
class GateTransport(private val context: Context, private val scope: CoroutineScope, private val baseUrl: () -> String) : Transport {
    private val mutex = Mutex()
    private var web: WebView? = null
    private var loadedBase = ""
    private var ready = CompletableDeferred<Boolean>()
    private val calls = ConcurrentHashMap<String, CompletableDeferred<Reply>>()
    private val ids = AtomicInteger()
    private var idle: Job? = null

    override suspend fun call(method: String, path: String, body: String?, token: String?): Reply = mutex.withLock {
        withContext(Dispatchers.Main) {
            idle?.cancel()
            try {
                var reply = attempt(method, path, body, token)
                if (reply.status == -1) {
                    close()
                    reply = attempt(method, path, body, token)
                }
                reply
            } finally {
                idle = scope.launch(Dispatchers.Main) {
                    delay(IDLE_MS)
                    mutex.withLock { close() }
                }
            }
        }
    }

    private suspend fun attempt(method: String, path: String, body: String?, token: String?): Reply {
        val base = baseUrl()
        if (web == null || loadedBase != base) open(base)
        if (withTimeoutOrNull(READY_MS) { ready.await() } != true) {
            close()
            return Reply(0, "")
        }
        val view = web ?: return Reply(0, "")
        // Токен отдаём только странице своего сайта: перенаправление на чужой домен его не увидит.
        if (!sameSite(base, view.url)) {
            close()
            return Reply(0, "")
        }
        val id = ids.incrementAndGet().toString()
        val reply = CompletableDeferred<Reply>()
        calls[id] = reply
        view.evaluateJavascript("plannerCall(${listOf(id, method, path, body, token).joinToString(",") { js(it) }})", null)
        return try {
            withTimeoutOrNull(CALL_MS) { reply.await() } ?: Reply(0, "").also { close() }
        } finally {
            calls.remove(id)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun open(base: String) {
        close()
        loadedBase = base
        val signal = CompletableDeferred<Boolean>()
        ready = signal
        web = WebView(context).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            addJavascriptInterface(Bridge(signal), "PlannerNative")
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = !sameSite(base, request.url.toString())
                override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                    if (request.isForMainFrame) signal.complete(false)
                }
            }
            loadUrl("$base/gate")
        }
    }

    private fun close() {
        web?.destroy()
        web = null
        ready.complete(false)
        calls.values.forEach { it.complete(Reply(0, "")) }
    }

    private inner class Bridge(private val signal: CompletableDeferred<Boolean>) {
        @JavascriptInterface fun onReady() { signal.complete(true) }
        @JavascriptInterface fun onResult(callId: String, status: Int, text: String?) { calls[callId]?.complete(Reply(status, text.orEmpty())) }
    }

    companion object {
        private const val READY_MS = 30_000L
        private const val CALL_MS = 45_000L
        private const val IDLE_MS = 60_000L

        fun sameSite(base: String, url: String?): Boolean {
            val a = Uri.parse(base)
            val b = Uri.parse(url ?: return false)
            return a.scheme == b.scheme && a.host.equals(b.host, ignoreCase = true) && a.port == b.port
        }

        /** Строка как литерал JavaScript. JSON-кавычек мало: U+2028/2029 до ES2019 рвали строку. */
        fun js(s: String?): String = if (s == null) "null" else JsonPrimitive(s).toString().replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    }
}
