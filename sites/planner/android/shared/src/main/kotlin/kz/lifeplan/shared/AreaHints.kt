package kz.lifeplan.shared

/** Тип задачи для подбора по названию. */
data class AreaRef(val id: String, val name: String)

/** Угадывает тип задачи по словам. Зеркало `web/src/features/capture/areas.ts`. */
object AreaHints {
    private val HINTS = listOf(
        "спорт" to "спорт бег бега пробеж зал трениров качалк отжим отжа подтя присед йог плава бассейн футбол баскетбол волейбол теннис велосипед заряд растяж планк поход",
        "знани" to "прочита чита почита книг лекци курс урок статью изучи изуча английск документаци вебинар",
        "навык" to "практик упражнени гитар пианино рисова нарисова программир верстк потрениров научи",
        "работ" to "созвон клиент совещан отчет деплой верстк проект правки заказчик",
        "здоров" to "врач стоматолог анализ лекарств витамин поликлиник сон выспа",
        "отдых" to "кино фильм сериал погуля прогул поигра игра концерт отдохн горы отпуск",
        "дом" to "убра уборк помыть постира стирк почини купить магазин пригото полить оплат заплат",
        "люди" to "мам пап брат сестр бабушк дедушк родител друз поздрав",
        "семь" to "мам пап брат сестр бабушк дедушк родител",
        "финанс" to "оплат заплат налог счет банк кредит",
    ).map { (key, words) -> key to words.split(' ') }

    /** Короткие слова сравниваются целиком, иначе «зал» найдётся в «залить». */
    private val WHOLE = setOf("бег", "зал", "сон", "игра")

    private fun plain(s: String) = s.lowercase().replace('ё', 'е').replace(Regex("[_\\s-]+"), " ").trim()

    /** Тип по названию: сначала точно, потом по началу слова, если подходит только один. */
    fun match(name: String, areas: List<AreaRef>): AreaRef? {
        val n = plain(name)
        return areas.find { plain(it.name) == n }
            ?: areas.filter { n.length >= 3 && plain(it.name).startsWith(n) }.singleOrNull()
    }

    fun guess(title: String, areas: List<AreaRef>): AreaRef? {
        for (token in plain(title).split(Regex("[^\\p{L}\\p{N}]+")).filter { it.isNotEmpty() }) {
            for ((key, hints) in HINTS) {
                val area = areas.find { plain(it.name).startsWith(key) } ?: continue
                if (hints.any { if (it in WHOLE) token == it || token == "${it}е" else token.startsWith(it) }) return area
            }
        }
        return null
    }
}
