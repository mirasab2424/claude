package kz.lifeplan.wear.data

import android.util.AtomicFile
import android.util.Log
import java.io.File
import java.io.FileNotFoundException
import kz.lifeplan.shared.watch.WatchProtocol

/** Атомарная запись: разрядившиеся посреди записи часы не испортят файл. */
class StateFile(file: File) {
    private val atomic = AtomicFile(file)

    fun read(): WatchState = try {
        WatchProtocol.json.decodeFromString(WatchState.serializer(), atomic.readFully().decodeToString())
    } catch (_: FileNotFoundException) {
        WatchState()
    } catch (e: IllegalArgumentException) {
        // Повреждённый файл оставляем рядом для разбора, задачи вернёт следующий снимок телефона.
        Log.e("StateFile", "Не удалось прочитать состояние", e)
        atomic.baseFile.renameTo(File(atomic.baseFile.path + ".broken"))
        WatchState()
    }

    fun write(state: WatchState) {
        val out = atomic.startWrite()
        try {
            out.write(WatchProtocol.json.encodeToString(WatchState.serializer(), state).encodeToByteArray())
            atomic.finishWrite(out)
        } catch (e: Exception) {
            atomic.failWrite(out)
            throw e
        }
    }
}
