package kz.lifeplan.mobile.sync

/** status 0 — нет связи; −1 — хостинг снова просит проверку браузера. */
data class Reply(val status: Int, val body: String)

interface Transport {
    suspend fun call(method: String, path: String, body: String? = null, token: String? = null): Reply
}
