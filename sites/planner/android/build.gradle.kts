buildscript {
    dependencies {
        // AGP 9 включает Kotlin сам; здесь поднимаем его до версии каталога.
        classpath("org.jetbrains.kotlin:kotlin-gradle-plugin:${libs.versions.kotlin.get()}")
    }
}

plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.android.test) apply false
    alias(libs.plugins.android.library) apply false
    alias(libs.plugins.kotlin.compose) apply false
    alias(libs.plugins.kotlin.serialization) apply false
    alias(libs.plugins.ksp) apply false
    alias(libs.plugins.roborazzi) apply false
}

// Одна версия и одна подпись на телефон и часы: иначе Wearable Data Layer их не свяжет.
val buildNumber = (System.getenv("PLANNER_BUILD") ?: "1").toInt()
extra["plannerVersionCode"] = buildNumber
extra["plannerVersionName"] = "0.1.$buildNumber"
extra["plannerSiteUrl"] = System.getenv("PLANNER_SITE_URL") ?: "https://to-do-miras.page.gd"
