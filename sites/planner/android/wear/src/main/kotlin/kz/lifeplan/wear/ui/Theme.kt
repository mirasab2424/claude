package kz.lifeplan.wear.ui

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.wear.compose.material3.ColorScheme
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.Typography
import androidx.wear.protolayout.types.argb
import kz.lifeplan.shared.watch.WatchArea
import kz.lifeplan.shared.watch.WatchImportance
import kz.lifeplan.shared.watch.WatchTask
import kz.lifeplan.wear.R

/*
 * Тёмная половина дизайн-токенов сайта (web/src/styles/tokens.css), фон чёрный: экран AMOLED.
 * Язык общий: цвет — тип задачи, форма кольца — важность.
 */
private const val INK = 0xFFF3F1F6.toInt()
private const val INK_2 = 0xFFB1ACBA.toInt()
private const val ON_ACTION = 0xFF1A181E.toInt()
private const val SURFACE = 0xFF1C1B20.toInt()
private const val SURFACE_2 = 0xFF28262D.toInt()
private const val LINE = 0xFF343139.toInt()

/** Киноварь: «сейчас» и просроченное. */
val Accent = Color(0xFFFF8259)
val AccentSoft = Color(0xFF44241A)
val DoneGreen = Color(0xFF62CF97)

private val AREA_COLORS = mapOf(
    "coral" to 0xFFFF8F85, "amber" to 0xFFF5B84A, "lime" to 0xFFC0D24F, "green" to 0xFF62CF97,
    "teal" to 0xFF52CDD6, "blue" to 0xFF8DB6FF, "violet" to 0xFFBFA3FF, "pink" to 0xFFFF93CB,
)

/** Цвет типа задачи; без типа — спокойный серый. */
fun List<WatchArea>.colorOf(task: WatchTask): Int =
    firstOrNull { it.id == task.areaId }?.let { AREA_COLORS[it.color]?.toInt() } ?: INK_2

/** Необходимо — толстое кольцо, нужно — тонкое, хочется — пунктир. */
val WatchImportance.ring: Int
    get() = when (this) {
        WatchImportance.MUST -> R.drawable.ic_ring_must
        WatchImportance.NEED -> R.drawable.ic_ring_need
        WatchImportance.WANT -> R.drawable.ic_ring_want
    }

val WatchImportance.label: Int
    get() = when (this) {
        WatchImportance.MUST -> R.string.must
        WatchImportance.NEED -> R.string.need
        WatchImportance.WANT -> R.string.want
    }

private val Colors = ColorScheme(
    primary = Color(INK), primaryDim = Color(INK_2), primaryContainer = Color(SURFACE_2),
    onPrimary = Color(ON_ACTION), onPrimaryContainer = Color(INK),
    surfaceContainerLow = Color(0xFF141318), surfaceContainer = Color(SURFACE), surfaceContainerHigh = Color(SURFACE_2),
    onSurface = Color(INK), onSurfaceVariant = Color(INK_2), outline = Color(INK_2), outlineVariant = Color(LINE),
)

val TileColors = androidx.wear.protolayout.material3.ColorScheme(
    primary = INK.argb, primaryDim = INK_2.argb, primaryContainer = SURFACE_2.argb,
    onPrimary = ON_ACTION.argb, onPrimaryContainer = INK.argb,
    surfaceContainer = SURFACE.argb, surfaceContainerHigh = SURFACE_2.argb,
    onSurface = INK.argb, onSurfaceVariant = INK_2.argb,
)

@OptIn(ExperimentalTextApi::class)
private fun variable(font: Int) = FontFamily(
    listOf(FontWeight.Normal, FontWeight.Medium, FontWeight.SemiBold).map {
        Font(font, it, variationSettings = FontVariation.Settings(FontVariation.weight(it.weight)))
    },
)

private val Onest = variable(R.font.onest)

/** Узкий шрифт — для чисел и времени. */
val Condensed = variable(R.font.sofia_condensed)

@Composable
fun PlannerTheme(content: @Composable () -> Unit) =
    MaterialTheme(colorScheme = Colors, typography = Typography(defaultFontFamily = Onest), content = content)
