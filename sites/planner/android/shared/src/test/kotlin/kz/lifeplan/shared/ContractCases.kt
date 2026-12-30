package kz.lifeplan.shared

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import java.io.File

/** Общие примеры сайта и телефона: `sites/planner/contract/`. */
object ContractCases {
    fun load(name: String): List<JsonObject> = read(name).jsonArray.map { it.jsonObject }

    fun read(name: String): JsonElement {
        val file = generateSequence(File("").absoluteFile) { it.parentFile }.map { File(it, "contract/$name") }.first { it.exists() }
        return Json.parseToJsonElement(file.readText())
    }
}
