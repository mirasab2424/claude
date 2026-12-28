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

// Robolectric докачивает образы Android сам, мимо репозиториев Gradle: берём их из той же копии Maven Central.
subprojects {
    tasks.withType<Test>().configureEach {
        systemProperty("robolectric.dependency.repo.id", "maven-central-mirror")
        systemProperty("robolectric.dependency.repo.url", "https://maven-central.storage-download.googleapis.com/maven2")
    }
}
