pluginManagement {
    repositories {
        google()
        // Копия Maven Central у Google: сам Maven Central отвечает серверам сборки «429 Too Many Requests».
        maven("https://maven-central.storage-download.googleapis.com/maven2/")
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        // Копия Maven Central у Google: сам Maven Central отвечает серверам сборки «429 Too Many Requests».
        maven("https://maven-central.storage-download.googleapis.com/maven2/")
        mavenCentral()
    }
}
rootProject.name = "lifeplan"
include(":shared", ":mobile", ":wear", ":e2e")
