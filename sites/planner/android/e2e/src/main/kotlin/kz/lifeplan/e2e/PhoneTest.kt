package kz.lifeplan.e2e

import android.content.Context
import android.content.Intent
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.BySelector
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.UiObject2
import androidx.test.uiautomator.Until
import org.junit.After
import org.junit.FixMethodOrder
import org.junit.Test
import org.junit.runners.MethodSorters
import java.io.File
import java.util.regex.Pattern

/**
 * Путь человека от установки до обмена с сайтом. Шаги идут по порядку и опираются друг на друга:
 * сервер и код подключения готовит e2e/run.sh.
 */
@FixMethodOrder(MethodSorters.NAME_ASCENDING)
class PhoneTest {
    private val inst = InstrumentationRegistry.getInstrumentation()
    private val device = UiDevice.getInstance(inst)
    private val shots = File(inst.context.getExternalFilesDir(null), "shots").apply { mkdirs() }

    private fun find(what: BySelector, sec: Long = 15): UiObject2 {
        repeat((sec * 2).toInt()) {
            device.wait(Until.findObject(what), 500)?.let { return it }
            // «Приложение не отвечает» от системы медленного эмулятора закрывает экран поверх нашего.
            device.findObject(By.res("android", "aerr_wait"))?.click()
        }
        shot("не-найдено-${System.currentTimeMillis() % 100000}")
        throw AssertionError("Не появилось: $what")
    }

    private fun text(t: String) = By.text(t)
    private fun tap(what: BySelector, sec: Long = 15) = find(what, sec).click()
    private fun shot(name: String) { device.waitForIdle(3000); device.takeScreenshot(File(shots, "$name.png")) }

    private fun start(intent: Intent = Intent(Intent.ACTION_MAIN).setClassName(APP, "$APP.mobile.ui.MainActivity")) {
        inst.context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK))
        device.wait(Until.hasObject(By.pkg(APP)), 20_000)
    }

    private fun scroll() = device.swipe(device.displayWidth / 2, device.displayHeight * 3 / 4, device.displayWidth / 2, device.displayHeight / 4, 20)

    @After fun home() { device.pressHome() }

    @Test fun a_firstTaskWithoutSite() {
        start()
        find(text("На сегодня ничего нет"), 40)
        shot("01-пусто")
        tap(By.desc("Новая задача"))
        find(By.clazz("android.widget.EditText")).text = "сегодня в 23:50 Проверка с телефона 15 мин !!"
        find(text("23:50"))
        shot("02-быстрый-ввод")
        tap(text("Записать"))
        find(By.textContains("Записано"))
        device.pressBack()
        if (device.wait(Until.hasObject(text("Записать")), 700)) device.pressBack()
        find(text("Проверка с телефона"))
        shot("03-сегодня")
    }

    @Test fun b_connectByCode() {
        start()
        tap(text("Подключить сайт"), 30)
        find(By.clazz("android.widget.EditText")).text = InstrumentationRegistry.getArguments().getString("code")!!
        // Задача, созданная на сервере до подключения.
        find(text("Проверка с сайта"), 60)
        find(text("Проверка с телефона"))
        shot("04-подключено")
    }

    @Test fun c_webScreensOpenWithoutSecondLogin() {
        start()
        // Слова, которые есть только на своём экране сайта: вкладки листает одна и та же страница.
        for ((tab, name, words) in listOf(
            Triple("Календарь", "05-календарь", "Без времени"), Triple("Карта", "06-карта", "Я здесь"), Triple("Итоги", "07-итоги", "Предыдущий период"),
        )) {
            tap(text(tab), 30)
            val seen = onPage(words)
            shot(name)
            check(device.findObject(text("Не открылось")) == null) { "$tab не открылся" }
            check(device.findObject(By.text(Pattern.compile("Войти|Пароль"))) == null) { "$tab просит вход" }
            checkNotNull(seen) { "$tab: на странице нет «$words»" }
            // Кнопка карты прижата к низу: значит, страница знает высоту экрана.
            if (tab == "Карта") check(seen > device.displayHeight * 3 / 4) { "Карта заняла не весь экран: кнопка на $seen из ${device.displayHeight}" }
        }
    }

    /** Ждёт слова на странице сайта и говорит, где их нижний край. Страница перерисовывается, поэтому ищем каждый раз заново. */
    private fun onPage(words: String): Int? {
        repeat(60) {
            for (what in listOf(By.textContains(words), By.descContains(words))) {
                runCatching { device.findObject(what)?.visibleBounds?.bottom }.getOrNull()?.let { return it }
            }
            Thread.sleep(500)
        }
        return null
    }

    @Test fun d_doneAndRated() {
        start()
        tap(By.descStartsWith("Выполнить: Проверка с сайта"), 30)
        find(By.textContains("Сделано 1 из"))
        shot("08-отмечено")
    }

    @Test fun e_shareText() {
        start(Intent(Intent.ACTION_SEND).setClassName(APP, "$APP.mobile.ui.QuickAddActivity").setType("text/plain").putExtra(Intent.EXTRA_TEXT, "- Проверка списка один\n- Проверка списка два"))
        find(text("Отдельные задачи: 2"))
        shot("09-поделиться")
        tap(text("Записать все"))
    }

    @Test fun f_widget() {
        start()
        tap(By.desc("Настройки"), 30)
        find(text("Напоминания"))
        shot("10-настройки")
        repeat(4) { if (device.findObject(text("Добавить виджет")) == null) scroll() }
        tap(text("Добавить виджет"))
        tap(By.text(Pattern.compile("add to home screen|add automatically", Pattern.CASE_INSENSITIVE)))
        Thread.sleep(2000)
        device.pressHome()
        find(By.desc("Сказать задачу"), 30)
        find(By.textContains("Проверка с телефона"))
        shot("11-виджет")
    }

    @Test fun g_phoneCalendar() {
        start()
        tap(By.desc("Настройки"), 30)
        repeat(4) { if (device.findObject(text("Календарь телефона")) == null) scroll() }
        scroll()
        tap(By.desc("Показывать задачи в календаре телефона"))
        device.wait(Until.findObject(By.text(Pattern.compile("allow", Pattern.CASE_INSENSITIVE))), 2000)?.click()
        Thread.sleep(3000)
        shot("12-календарь-телефона")
    }

    /** Последний: ждёт, пока фоновая отправка опустеет, чтобы run.sh сверил сервер. */
    @Test fun z_everythingSent() {
        start()
        tap(By.desc("Настройки"), 30)
        tap(text("Обновить"))
        find(By.text(Pattern.compile("Обновлено в \\d\\d:\\d\\d")), 60)
        shot("13-отправлено")
    }

    private companion object { const val APP = "kz.lifeplan" }
}
