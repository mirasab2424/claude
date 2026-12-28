package kz.lifeplan.mobile.sync

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import androidx.core.content.edit
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kz.lifeplan.mobile.BuildConfig
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/** Шифрование токена. Отдельный интерфейс, потому что в тестах нет хранилища ключей Android. */
interface Vault {
    fun seal(text: String): String
    fun open(sealed: String): String?
}

/** Ключ создаётся в защищённом хранилище телефона и наружу не выходит. */
class KeystoreVault : Vault {
    private fun key(): SecretKey {
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (store.getKey(ALIAS, null) as? SecretKey)?.let { return it }
        val spec = KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build()
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").run { init(spec); generateKey() }
    }

    override fun seal(text: String): String {
        val c = Cipher.getInstance(MODE).apply { init(Cipher.ENCRYPT_MODE, key()) }
        return Base64.encodeToString(c.iv + c.doFinal(text.toByteArray()), Base64.NO_WRAP)
    }

    override fun open(sealed: String): String? = runCatching {
        val raw = Base64.decode(sealed, Base64.NO_WRAP)
        val c = Cipher.getInstance(MODE).apply { init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, raw, 0, 12)) }
        String(c.doFinal(raw, 12, raw.size - 12))
    }.getOrNull()

    private companion object {
        const val ALIAS = "planner-session"
        const val MODE = "AES/GCM/NoPadding"
    }
}

/** Вход: адрес сайта, имя и токен. Токен лежит зашифрованным и на часы не передаётся. */
class Session(context: Context, private val vault: Vault) {
    data class Info(val signedIn: Boolean, val name: String, val baseUrl: String)

    private val prefs = context.getSharedPreferences("session", Context.MODE_PRIVATE)
    private val _info = MutableStateFlow(read())
    val info = _info.asStateFlow()

    val token: String? get() = prefs.getString("token", null)?.let(vault::open)
    val userId: String? get() = prefs.getString("user_id", null)
    val baseUrl: String get() = prefs.getString("base_url", null) ?: BuildConfig.SITE_URL

    private fun read() = Info(prefs.contains("token"), prefs.getString("name", "").orEmpty(), baseUrl)

    fun setBaseUrl(url: String) {
        prefs.edit(commit = true) { putString("base_url", normalizeUrl(url)) }
        _info.value = read()
    }

    fun signIn(token: String, userId: String, name: String) {
        prefs.edit(commit = true) { putString("token", vault.seal(token)); putString("user_id", userId); putString("name", name) }
        _info.value = read()
    }

    fun signOut() {
        prefs.edit(commit = true) { remove("token") }
        _info.value = read()
    }

    companion object {
        /** «planner.example» → «https://planner.example». Обычный http остаётся только для сервера на своём компьютере. */
        fun normalizeUrl(url: String): String {
            val s = url.trim().trimEnd('/')
            return if (s.startsWith("http://") || s.startsWith("https://")) s else "https://$s"
        }
    }
}
