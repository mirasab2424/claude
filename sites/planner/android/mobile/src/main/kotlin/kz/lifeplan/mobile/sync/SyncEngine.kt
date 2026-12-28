package kz.lifeplan.mobile.sync

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.longOrNull
import kz.lifeplan.mobile.data.PlannerJson
import kz.lifeplan.mobile.data.Store
import kz.lifeplan.mobile.data.fields
import kz.lifeplan.mobile.data.str
import java.time.Instant

class ApiException(val status: Int, val code: String, message: String) : Exception(message)

data class SyncState(val status: Status = Status.IDLE, val pending: Int = 0, val last: Instant? = null, val message: String = "", val rejected: Int = 0) {
    enum class Status { IDLE, SYNCING, OFFLINE, ERROR, SIGNED_OUT }
}

/** Обмен с сервером по CONTRACT.md §6: отправить изменённые поля, забрать всё новее курсора. */
class SyncEngine(private val store: Store, private val session: Session, private val transport: Transport, private val device: String) {
    private val mutex = Mutex()
    private val _state = MutableStateFlow(SyncState(if (session.info.value.signedIn) SyncState.Status.IDLE else SyncState.Status.SIGNED_OUT))
    val state = _state.asStateFlow()

    private suspend fun api(method: String, path: String, body: JsonObject? = null, token: String? = session.token): JsonObject {
        val reply = transport.call(method, path, body?.toString(), token)
        if (reply.status <= 0) throw ApiException(reply.status, "offline", "Нет связи с сайтом")
        val json = runCatching { PlannerJson.parseToJsonElement(reply.body).jsonObject }.getOrNull()
            ?: throw ApiException(reply.status, "unavailable", "Сайт сейчас не отвечает")
        if (reply.status !in 200..299) {
            val error = json["error"] as? JsonObject
            throw ApiException(reply.status, error?.str("code") ?: "error", error?.str("message") ?: "Ошибка сайта (${reply.status})")
        }
        return json
    }

    /** Вход по коду с сайта: 8 цифр вместо пароля. */
    suspend fun claim(code: String) = enter("/auth/claim", fields("code" to code.filter { it.isDigit() }))
    suspend fun login(login: String, password: String) = enter("/auth/login", fields("login" to login.trim(), "password" to password))

    private suspend fun enter(path: String, body: Map<String, JsonElement>) {
        val res = api("POST", path, JsonObject(body + fields("device" to device, "kind" to "android")), token = null)
        val user = res["user"] as? JsonObject
        val token = res.str("token")
        val id = user?.str("id")
        if (token == null || id == null) throw ApiException(200, "unavailable", "Сайт ответил не так, как ожидалось")
        if (session.userId != null && session.userId != id) store.clear()
        session.signIn(token, id, user.str("name").orEmpty())
        refresh(SyncState.Status.IDLE)
    }

    suspend fun logout() {
        runCatching { api("POST", "/auth/logout", JsonObject(emptyMap())) }
        session.signOut()
        refresh(SyncState.Status.SIGNED_OUT)
    }

    /** Одноразовый код, по которому экраны сайта внутри приложения входят без второго пароля. */
    suspend fun pairCode(): String = api("POST", "/auth/pair", JsonObject(emptyMap())).str("code") ?: throw ApiException(200, "unavailable", "Нет кода")

    suspend fun webSignIn() {
        api("POST", "/auth/claim", JsonObject(fields("code" to pairCode(), "device" to "$device, экраны сайта", "kind" to "web")), token = null)
    }

    /** true — всё отправлено и получено; false — стоит повторить позже. */
    suspend fun sync(): Boolean = mutex.withLock {
        if (session.token == null) {
            refresh(SyncState.Status.SIGNED_OUT)
            return@withLock true
        }
        _state.value = _state.value.copy(status = SyncState.Status.SYNCING)
        try {
            var rejected = 0
            for (i in 0 until MAX_ROUNDS) {
                val out = store.outgoing()
                val res = api("POST", "/sync", JsonObject(fields("cursor" to store.cursor()) + ("changes" to out.changes)))
                store.applyRemote(out.sent, res["changes"] as? JsonObject ?: JsonObject(emptyMap()), res["cursor"]?.jsonPrimitive?.longOrNull ?: store.cursor())
                rejected += (res["rejected"] as? JsonArray)?.size ?: 0
                if (res["has_more"]?.jsonPrimitive?.booleanOrNull != true && store.pending() == 0) break
            }
            _state.value = SyncState(SyncState.Status.IDLE, store.pending(), store.now(), rejected = rejected)
            true
        } catch (e: ApiException) {
            when {
                e.status == 401 -> {
                    session.signOut()
                    refresh(SyncState.Status.SIGNED_OUT, e.message.orEmpty())
                    true
                }
                e.code == "offline" -> { refresh(SyncState.Status.OFFLINE, e.message.orEmpty()); false }
                else -> { refresh(SyncState.Status.ERROR, e.message.orEmpty()); false }
            }
        }
    }

    private suspend fun refresh(status: SyncState.Status, message: String = "") {
        _state.value = _state.value.copy(status = status, pending = store.pending(), message = message)
    }

    private companion object { const val MAX_ROUNDS = 50 }
}
