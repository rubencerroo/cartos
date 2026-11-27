plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "es.cartos.app"
    compileSdk = 35
    defaultConfig {
        applicationId = "es.cartos.app"
        minSdk = 24
        targetSdk = 35
        versionCode = 4
        versionName = "1.3"
        buildConfigField("String", "WEB_URL", "\"https://cartjos.pages.dev/\"")
    }
    buildFeatures { buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}
dependencies {
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.core:core-ktx:1.13.1")
}
