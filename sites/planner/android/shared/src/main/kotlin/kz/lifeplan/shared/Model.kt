package kz.lifeplan.shared

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/** Значения полей задачи; порядок в enum = порядок на экране. */
@Serializable
enum class Importance(val title: String) {
    @SerialName("must") MUST("необходимо"),
    @SerialName("need") NEED("нужно"),
    @SerialName("want") WANT("хочется"),
}

@Serializable
enum class Horizon(val title: String) {
    @SerialName("day") DAY("на день"),
    @SerialName("week") WEEK("на неделю"),
    @SerialName("month") MONTH("на месяц"),
    @SerialName("year") YEAR("на год"),
}

@Serializable
enum class TaskStatus {
    @SerialName("open") OPEN,
    @SerialName("done") DONE,
    @SerialName("skipped") SKIPPED,
}
