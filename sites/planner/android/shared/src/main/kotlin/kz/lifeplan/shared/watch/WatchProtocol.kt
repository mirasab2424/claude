package kz.lifeplan.shared.watch

import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.util.zip.GZIPInputStream
import java.util.zip.GZIPOutputStream
import kotlinx.serialization.json.Json

/**
 * Обмен телефон ↔ часы через Wearable Data Layer.
 *
 * Телефон → часы: один DataItem [PATH_SNAPSHOT] со всем, что нужно часам.
 * Часы → телефон: каждое изменение — свой DataItem [opPath]. Он переживает отсутствие связи.
 *
 * Порядок на телефоне, когда пришла операция:
 *  1. id уже есть в appliedOps → только удалить DataItem (часы могли прислать повторно);
 *  2. иначе применить, опубликовать снимок с этим id в appliedOps;
 *  3. и лишь потом удалить DataItem. До шага 2 часы держат своё изменение поверх старого снимка.
 */
object WatchProtocol {
    const val VERSION = 1

    const val PATH_SNAPSHOT = "/planner/snapshot"
    const val PATH_OPS_PREFIX = "/planner/ops/"
    const val PATH_REFRESH = "/planner/refresh"

    const val CAPABILITY_PHONE = "planner_phone"
    const val CAPABILITY_WATCH = "planner_watch"

    /** Сколько последних id операций телефон держит в снимке. */
    const val APPLIED_OPS_LIMIT = 200

    /** DataItem ограничен 100 КБ. Больший снимок телефон обязан сократить. */
    const val MAX_ITEM_BYTES = 100 * 1024

    val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = false
        explicitNulls = false
        classDiscriminator = "op"
    }

    fun opPath(opId: String): String = PATH_OPS_PREFIX + opId

    fun encodeSnapshot(snapshot: WatchSnapshot): ByteArray =
        gzip(json.encodeToString(WatchSnapshot.serializer(), snapshot))

    fun decodeSnapshot(bytes: ByteArray): WatchSnapshot =
        json.decodeFromString(WatchSnapshot.serializer(), gunzip(bytes))

    fun encodeOp(op: WatchOp): ByteArray =
        json.encodeToString(WatchOp.serializer(), op).encodeToByteArray()

    fun decodeOp(bytes: ByteArray): WatchOp =
        json.decodeFromString(WatchOp.serializer(), bytes.decodeToString())

    /** Новый список appliedOps для следующего снимка: без повторов, самые свежие в конце. */
    fun rememberApplied(applied: List<String>, newId: String): List<String> =
        (applied.filter { it != newId } + newId).takeLast(APPLIED_OPS_LIMIT)

    private fun gzip(text: String): ByteArray {
        val out = ByteArrayOutputStream()
        GZIPOutputStream(out).use { it.write(text.encodeToByteArray()) }
        return out.toByteArray()
    }

    private fun gunzip(bytes: ByteArray): String =
        GZIPInputStream(ByteArrayInputStream(bytes)).use { it.readBytes().decodeToString() }
}
