---
detect: build.gradle or build.gradle.kts with com.android.application or com.android.library (also through libs.versions.toml), AndroidManifest.xml. In a cross-platform app, only for native code that the team wrote
---

# Android (Kotlin, Java, Compose, Views)

- **Life cycle**: state that is lost when the system ends the process (`SavedStateHandle`, `rememberSaveable`), a `ViewModel` or singleton that holds an `Activity`, a flow that is collected without the life cycle, one-time events that are lost or shown 2 times.
- **Coroutines**: `GlobalScope`, `runBlocking` on the main thread, `catch (e: Exception)` that also catches `CancellationException`, disk or network on the main thread, `async` whose error nobody reads.
- **Compose**: side effects in the composition, wrong keys of `LaunchedEffect` and `remember`, old values in callbacks, lists without stable keys, unstable parameters where a measurement shows a slow screen.
- **Crashes**: `!!`, `lateinit`, platform types from Java, a large object in a `Bundle` or an `Intent`.
- **Numbers and time**: `Double` for money, `String.format` and `SimpleDateFormat` without a locale, `java.time` on a minimum version that needs desugaring.
- **Components**: list each exported activity, service, receiver, and provider with its permission. Look at input from an `Intent`, an `Intent` that is forwarded, mutable `PendingIntent`, wide `FileProvider` paths, and app links without verification.
- **Storage**: tokens in plain `SharedPreferences`, files in shared storage, `allowBackup` and the backup rules, Room with `fallbackToDestructiveMigration` or without exported schemas, encryption libraries that are deprecated (check the official page).
- **Network**: `usesCleartextTraffic`, the network security configuration, a `TrustManager` or `HostnameVerifier` that accepts everything, body logs in the release build.
- **Random values**: `kotlin.random.Random` or `java.util.Random` for a token or a key. `SecureRandom` is correct.
- **WebView**: `addJavascriptInterface`, file access, foreign pages, `setWebContentsDebuggingEnabled` in a release.
- **Background**: `WorkManager` with work that is not safe to repeat or not unique, foreground service types, exact alarms, limits of the target version.
- **Build**: secrets in `BuildConfig`, resources, or `gradle.properties` (values in the app are public), signing passwords, R8 off or with rules that keep everything, reflection that R8 breaks, `debuggable`, dynamic versions, foreign repositories, native libraries and the page size that the store requires.
- **Commands**: `./gradlew lint test assembleDebug` with the wrapper of the project and `GRADLE_USER_HOME` in the work folder. It needs the Android SDK: if it is missing, say so. Do not run `connectedAndroidTest`, a signed release, or a publish task.
