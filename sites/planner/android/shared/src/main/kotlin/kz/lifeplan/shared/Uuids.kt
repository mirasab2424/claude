package kz.lifeplan.shared

import java.nio.ByteBuffer
import java.security.MessageDigest
import java.util.UUID

/** Идентификаторы записей. Правила — CONTRACT.md §5: одинаковые на всех устройствах записи получают uuid v5. */
object Uuids {
    const val NAMESPACE = "5b0f3c1e-7a52-4c8e-9d1b-2f6a4e8c7d10"

    fun random(): String = UUID.randomUUID().toString()

    fun v5(name: String, namespace: String = NAMESPACE): String {
        val ns = UUID.fromString(namespace)
        val sha = MessageDigest.getInstance("SHA-1").run {
            update(ByteBuffer.allocate(16).putLong(ns.mostSignificantBits).putLong(ns.leastSignificantBits).array())
            digest(name.toByteArray())
        }
        sha[6] = (sha[6].toInt() and 0x0f or 0x50).toByte()
        sha[8] = (sha[8].toInt() and 0x3f or 0x80).toByte()
        val b = ByteBuffer.wrap(sha)
        return UUID(b.long, b.long).toString()
    }

    fun area(key: String) = v5("area:$key")
    fun setting(key: String) = v5("setting:$key")

    /** Следующая запись повторяющейся задачи. */
    fun nextOccurrence(taskId: String) = v5("next", taskId)
}
