---
detect: pubspec.yaml with the flutter SDK
---

# Flutter and Dart

If the team wrote native code in `ios/` or `android/`, use those files for that code.

- **Life cycle**: `BuildContext` after an `await` without a `mounted` check, `setState` after `dispose`, controllers, subscriptions, and timers that are not closed, no state restoration in long forms.
- **Build**: a `Future` or `Stream` that is made in `build` (it starts again at each build), heavy work in `build`, large parts that build again for a small change, missing keys in lists that move.
- **State** (Riverpod, Bloc, Provider, GetX): state that stays after sign-out, a provider that is disposed during work, events that run in parallel, a late answer that replaces a new one, a state that is changed in place so that nobody sees it.
- **Async**: a `Future` that nobody waits for, `catch (_)`, errors outside `FlutterError.onError` and `PlatformDispatcher.onError`, long parsing on the main isolate.
- **Types**: `dynamic`, `as`, `!`, and `late` on data from outside, `fromJson` that fails for one unknown value, generated code that is older than its source.
- **Numbers and time**: `double` for money, integers above 2^53 on the web, `DateTime.parse` without a zone, a mix of local time and UTC, `DateFormat` without a locale.
- **Storage**: tokens in `shared_preferences`, a local database (`sqflite`, Drift, Hive, Isar) without encryption where it matters, without migrations, or without maintenance.
- **Native side**: platform channels without error handling, plugins that support only one platform or have no release for a long time.
- **Random values**: `Random()` for a token or a key. `Random.secure()` is correct.
- **Network**: `badCertificateCallback` that returns true, `dio` interceptors that write tokens to the log or refresh a token in parallel, no timeouts.
- **Configuration**: values from `--dart-define` and `.env` assets are in the app and public.
- **Lists and images**: `ListView(children:)` with long data, images that are decoded larger than they are shown.
- **Commands**: `flutter pub get --enforce-lockfile`, `flutter analyze`, `flutter test --coverage`, `dart pub outdated`. Set `PUB_CACHE` to a folder in the work folder. Scan `pubspec.lock` with `osv-scanner`. Never `flutter build ipa` with signing, and no publish.
