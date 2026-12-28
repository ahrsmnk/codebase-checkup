---
detect: build.gradle.kts with org.jetbrains.kotlin.multiplatform or kotlin("multiplatform") (also through libs.versions.toml)
---

# Kotlin Multiplatform and Compose Multiplatform

Use `android-kotlin.md` for the Android side and `ios-swift.md` for the Swift side.

- **Border to Swift**: a Kotlin exception that is not declared with `@Throws` ends the iOS app. Look at each public function of the shared module. How do `suspend` functions and `Flow` reach Swift, and does a cancel in Swift stop the work?
- **`expect` and `actual`**: actual parts that are empty, that throw `TODO()`, or that act differently: storage, dates, number formats, encryption.
- **Shared rules**: a rule that is in the shared module and again in Swift or in the Android app. Which one is used?
- **Threads**: `Dispatchers.Main` and scopes that nobody cancels on iOS, objects that keep each other alive across Kotlin and Swift.
- **Network and data**: Ktor engines with different timeouts and certificate rules for each platform, `ignoreUnknownKeys` and unknown enum values, SQLDelight or Room migrations on both platforms.
- **Compose on iOS**: accessibility, text input, back gesture, and the size of the app.
- **Tests**: shared tests that run only on the JVM. Which ones run for iOS?
- **Commands**: `./gradlew allTests` on macOS with Xcode, or `jvmTest` and the Android unit tests elsewhere. Say which targets did not run.
