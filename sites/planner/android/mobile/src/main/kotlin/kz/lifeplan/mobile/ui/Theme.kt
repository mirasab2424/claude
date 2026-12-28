package kz.lifeplan.mobile.ui

import androidx.annotation.DrawableRes
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import kz.lifeplan.mobile.R
import kz.lifeplan.shared.Dates
import java.time.LocalTime

/** Цвета из `web/src/styles/tokens.css`: телефон и сайт выглядят одинаково. */
data class Palette(
    val dark: Boolean, val bg: Color, val surface: Color, val surface2: Color, val line: Color,
    val ink: Color, val ink2: Color, val ink3: Color, val action: Color, val onAction: Color,
    val accent: Color, val accentSoft: Color, val done: Color, val areas: Map<String, AreaColors>,
) {
    /** Незнакомый ключ получает нейтральный цвет. */
    fun area(key: String?) = areas[key] ?: AreaColors(ink2, surface2)

    fun sky(t: LocalTime?): Sky {
        val h = t?.hour ?: 12
        val ink = if (dark) Color(0xFFFDF6F0) else Color(0xFF1A181E)
        fun pair(a: Long, b: Long, c: Long, d: Long) = if (dark) Color(b) to Color(d) else Color(a) to Color(c)
        val (from, to) = when {
            h < 5 || h >= 21 -> return Sky(Color(0xFF1C1A3A), Color(0xFF37305F), Color(0xFFF6F2FF), Color(0xFF1A181E), Color(0xFFFFE9B8))
            h < 9 -> pair(0xFFFFB59A, 0xFF5A2C26, 0xFFFFD9A8, 0xFF6B4426)
            h < 17 -> pair(0xFF8FD0F7, 0xFF143F5C, 0xFFC5EBF5, 0xFF1E5A6B)
            else -> pair(0xFFF79A7C, 0xFF57263A, 0xFFFFC873, 0xFF7A3D2A)
        }
        return Sky(from, to, ink, if (dark) Color(0xFF1A181E) else Color.White, if (dark) Color(0xFFFFE9B8) else Color.White)
    }
}

data class AreaColors(val main: Color, val soft: Color)

data class Sky(val from: Color, val to: Color, val ink: Color, val onInk: Color, val sun: Color) {
    val brush get() = Brush.verticalGradient(listOf(from, to))
}

private fun areas(vararg v: Triple<String, Long, Long>) = v.associate { it.first to AreaColors(Color(it.second), Color(it.third)) }

val LightPalette = Palette(
    false, Color(0xFFF1F0F3), Color(0xFFFFFFFF), Color(0xFFE8E6EC), Color(0xFFDCD9E1), Color(0xFF1A181E), Color(0xFF5B5763), Color(0xFF6F6A78),
    Color(0xFF1A181E), Color(0xFFFFFFFF), Color(0xFFCF3A12), Color(0xFFFFE6DE), Color(0xFF17794A),
    areas(
        Triple("coral", 0xFFC8352F, 0xFFFFE3E0), Triple("amber", 0xFF935C00, 0xFFFFECC4), Triple("lime", 0xFF5A6B00, 0xFFEBF3BB),
        Triple("green", 0xFF17774A, 0xFFD5F4E3), Triple("teal", 0xFF00727B, 0xFFCFF3F5), Triple("blue", 0xFF1F5FD6, 0xFFDFEAFF),
        Triple("violet", 0xFF6F45C9, 0xFFECE4FF), Triple("pink", 0xFFB32C7C, 0xFFFFE1F1),
    ),
)

val DarkPalette = Palette(
    true, Color(0xFF111014), Color(0xFF1C1B20), Color(0xFF28262D), Color(0xFF343139), Color(0xFFF3F1F6), Color(0xFFB1ACBA), Color(0xFF928D9C),
    Color(0xFFF3F1F6), Color(0xFF1A181E), Color(0xFFFF8259), Color(0xFF44241A), Color(0xFF62CF97),
    areas(
        Triple("coral", 0xFFFF8F85, 0xFF47211F), Triple("amber", 0xFFF5B84A, 0xFF402F10), Triple("lime", 0xFFC0D24F, 0xFF2F3511),
        Triple("green", 0xFF62CF97, 0xFF15382A), Triple("teal", 0xFF52CDD6, 0xFF0F373B), Triple("blue", 0xFF8DB6FF, 0xFF1D2F52),
        Triple("violet", 0xFFBFA3FF, 0xFF332652), Triple("pink", 0xFFFF93CB, 0xFF471F37),
    ),
)

@OptIn(ExperimentalTextApi::class)
private fun variable(res: Int, vararg weights: Int) =
    FontFamily(weights.map { Font(res, FontWeight(it), variationSettings = FontVariation.Settings(FontVariation.weight(it))) })

val Onest = variable(R.font.onest, 400, 500, 600, 700)

/** Узкий шрифт для чисел, времени и заголовков. */
val Condensed = variable(R.font.sofia_condensed, 500, 600, 700, 800)

object Type {
    val title = TextStyle(fontFamily = Condensed, fontWeight = FontWeight(700), fontSize = 24.sp, lineHeight = 25.sp)
    val headline = title.copy(fontSize = 32.sp, lineHeight = 33.sp)
    val time = TextStyle(fontFamily = Condensed, fontWeight = FontWeight(700), fontSize = 24.sp, lineHeight = 24.sp)
    val body = TextStyle(fontFamily = Onest, fontSize = 16.sp, lineHeight = 22.sp)
    val strong = body.copy(fontWeight = FontWeight(600))
    val small = body.copy(fontSize = 14.sp, lineHeight = 19.sp)
    val tiny = body.copy(fontSize = 13.sp, lineHeight = 17.sp)
}

val LocalPalette = staticCompositionLocalOf { LightPalette }

@Composable
fun PlannerTheme(dark: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    val p = if (dark) DarkPalette else LightPalette
    val base = if (dark) darkColorScheme() else lightColorScheme()
    val scheme = base.copy(
        primary = p.action, onPrimary = p.onAction, secondary = p.accent, tertiary = p.accent,
        primaryContainer = p.accentSoft, onPrimaryContainer = p.ink, secondaryContainer = p.accentSoft, onSecondaryContainer = p.ink,
        tertiaryContainer = p.accentSoft, onTertiaryContainer = p.ink,
        background = p.bg, onBackground = p.ink, surface = p.bg, onSurface = p.ink, surfaceVariant = p.surface2, onSurfaceVariant = p.ink2,
        surfaceContainerLowest = p.surface, surfaceContainerLow = p.bg, surfaceContainer = p.surface, surfaceContainerHigh = p.surface, surfaceContainerHighest = p.surface2,
        outline = p.ink3, outlineVariant = p.line, inverseSurface = p.ink, inverseOnSurface = p.bg, inversePrimary = p.accent,
    )
    val t = Typography()
    fun TextStyle.onest() = copy(fontFamily = Onest)
    val typography = Typography(
        t.displayLarge.copy(fontFamily = Condensed), t.displayMedium.copy(fontFamily = Condensed), t.displaySmall.copy(fontFamily = Condensed),
        t.headlineLarge.copy(fontFamily = Condensed), t.headlineMedium.copy(fontFamily = Condensed), t.headlineSmall.copy(fontFamily = Condensed),
        t.titleLarge.onest(), t.titleMedium.onest(), t.titleSmall.onest(), Type.body, t.bodyMedium.onest(), t.bodySmall.onest(),
        t.labelLarge.onest(), t.labelMedium.onest(), t.labelSmall.onest(),
    )
    CompositionLocalProvider(LocalPalette provides p) { MaterialTheme(scheme, typography = typography, content = content) }
}

@DrawableRes
fun areaIcon(name: String?): Int = when (name) {
    "dumbbell" -> R.drawable.ic_dumbbell
    "book-open" -> R.drawable.ic_book_open
    "wrench" -> R.drawable.ic_wrench
    "code" -> R.drawable.ic_code
    "languages" -> R.drawable.ic_languages
    "graduation-cap" -> R.drawable.ic_graduation_cap
    "briefcase" -> R.drawable.ic_briefcase
    "house" -> R.drawable.ic_house
    "heart" -> R.drawable.ic_heart
    "users" -> R.drawable.ic_users
    "wallet" -> R.drawable.ic_wallet
    "shopping-cart" -> R.drawable.ic_shopping_cart
    "utensils" -> R.drawable.ic_utensils
    "plane" -> R.drawable.ic_plane
    "car" -> R.drawable.ic_car
    "music" -> R.drawable.ic_music
    "brush" -> R.drawable.ic_brush
    "gamepad-2" -> R.drawable.ic_gamepad_2
    "lightbulb" -> R.drawable.ic_lightbulb
    "sparkles" -> R.drawable.ic_sparkles
    "trees" -> R.drawable.ic_trees
    else -> R.drawable.ic_folder
}

fun capital(s: String) = s.replaceFirstChar { it.uppercase() }
fun timeRange(start: LocalTime, min: Int?): String? = min?.let { Dates.time(start.plusMinutes(it.toLong())) }
