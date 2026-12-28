package kz.lifeplan.mobile

import android.app.Application
import androidx.test.core.app.ApplicationProvider
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonObject
import kz.lifeplan.mobile.data.PlannerJson
import kz.lifeplan.mobile.data.fields
import kz.lifeplan.mobile.data.str
import kz.lifeplan.mobile.sync.ApiException
import kz.lifeplan.mobile.sync.GateTransport
import kz.lifeplan.mobile.sync.Reply
import kz.lifeplan.mobile.sync.Session
import kz.lifeplan.mobile.sync.SyncEngine
import kz.lifeplan.mobile.sync.SyncState
import kz.lifeplan.mobile.sync.Transport
import kz.lifeplan.mobile.sync.Vault
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class SyncTest {
    private class Call(val path: String, val body: JsonObject, val token: String?)

    private val calls = mutableListOf<Call>()
    private var answer: (Call) -> Reply = { Reply(200, "{}") }
    private val transport = object : Transport {
        override suspend fun call(method: String, path: String, body: String?, token: String?): Reply {
            val c = Call(path, PlannerJson.parseToJsonElement(body ?: "{}").jsonObject, token)
            calls += c
            return answer(c)
        }
    }
    private val vault = object : Vault {
        override fun seal(text: String) = text.reversed()
        override fun open(sealed: String) = sealed.reversed()
    }
    private val store = testStore()
    private val session = Session(ApplicationProvider.getApplicationContext<Application>(), vault)
    private val engine = SyncEngine(store, session, transport, "Тест")

    private suspend fun signIn(user: String = "u1") {
        answer = { Reply(200, """{"user":{"id":"$user","name":"Проверка"},"token":"secret"}""") }
        engine.claim("1234 5678")
    }

    @Test fun `вход по коду и отправка накопленного без сети`() = runTest {
        store.createTask(fields("title" to "До входа", "date" to TODAY))
        assertTrue(engine.sync())
        assertEquals(0, calls.size)
        signIn()
        assertEquals("12345678", calls.single().body.str("code"))
        assertEquals("android", calls.single().body.str("kind"))
        assertNull(calls.single().token)

        answer = { Reply(200, """{"cursor":9,"has_more":false,"changes":{},"rejected":[]}""") }
        assertTrue(engine.sync())
        val sync = calls.last()
        assertEquals("secret", sync.token)
        assertTrue("До входа" in sync.body.toString())
        assertEquals(0, store.pending())
        assertEquals(9, store.cursor())
    }

    @Test fun `перед отправкой сверяются часы`() = runTest {
        signIn()
        // На сервере на час больше, чем на телефоне.
        answer = { Reply(200, if (it.path == "/ping") """{"ok":true,"server_time":"2026-12-28T06:00:00.000Z"}""" else """{"cursor":1,"changes":{},"rejected":[]}""") }
        store.createTask(fields("title" to "До сверки"))
        engine.sync()
        assertEquals(listOf("/auth/claim", "/ping", "/sync"), calls.map { it.path })
        store.createTask(fields("title" to "После"))
        engine.sync()
        assertEquals(1, calls.count { it.path == "/ping" })
        assertTrue("2026-12-28T06:00:0" in calls.last().body.toString())
    }

    @Test fun `большой ответ забирается до конца`() = runTest {
        signIn()
        var n = 0
        answer = { Reply(200, """{"cursor":${++n},"has_more":${n < 3},"changes":{"tasks":[{"id":"t$n","title":"З$n"}]},"rejected":[]}""") }
        engine.sync()
        assertEquals(3, store.load().tasks.size)
        assertEquals("2", calls.last().body.str("cursor"))
    }

    @Test fun `без сети правки ждут, а просроченный вход просит войти`() = runTest {
        signIn()
        store.createTask(fields("title" to "А"))
        answer = { Reply(0, "") }
        assertFalse(engine.sync())
        assertEquals(SyncState.Status.OFFLINE, engine.state.value.status)
        assertEquals(1, engine.state.value.pending)
        answer = { Reply(200, "<html>не то</html>") }
        assertFalse(engine.sync())
        assertEquals(SyncState.Status.ERROR, engine.state.value.status)
        answer = { Reply(401, """{"error":{"code":"auth","message":"Войдите заново"}}""") }
        assertTrue(engine.sync())
        assertFalse(session.info.value.signedIn)
        assertEquals(1, store.pending())
        assertEquals(1, store.load().tasks.size)
    }

    @Test fun `неверный код объясняется словами сервера`() = runTest {
        answer = { Reply(422, """{"error":{"code":"code","message":"Код не подошёл"}}""") }
        try {
            engine.claim("00000000")
            fail()
        } catch (e: ApiException) {
            assertEquals("Код не подошёл", e.message)
        }
    }

    @Test fun `другой человек не увидит чужие задачи`() = runTest {
        signIn("u1")
        store.createTask(fields("title" to "Чужое"))
        signIn("u1")
        assertEquals(1, store.load().tasks.size)
        signIn("u2")
        assertEquals(0, store.load().tasks.size)
        assertEquals(0, store.pending())
    }

    @Test fun `без связи не выходим, чтобы не потерять правки экранов сайта`() = runTest {
        var forgotten = 0
        engine.forgetSite = { forgotten++ }
        signIn()
        answer = { Reply(0, "") }
        assertFalse(engine.logout())
        assertTrue(session.info.value.signedIn)
        assertEquals(0, forgotten)
        answer = { Reply(200, """{"cursor":1,"changes":{},"rejected":[]}""") }
        assertTrue(engine.logout())
        assertFalse(session.info.value.signedIn)
        assertEquals(1, forgotten)
    }

    @Test fun `токен получает только свой сайт`() {
        assertTrue(GateTransport.sameSite("https://a.example", "https://a.example/gate"))
        assertFalse(GateTransport.sameSite("https://a.example", "https://a.example.evil.com/gate"))
        assertFalse(GateTransport.sameSite("https://a.example", "http://a.example/gate"))
        assertFalse(GateTransport.sameSite("https://a.example", null))
        assertEquals("\"a\\\"b\\n\\u2028\"", GateTransport.js("a\"b\n\u2028"))
        assertEquals("https://a.example", Session.normalizeUrl(" a.example/ "))
    }
}
