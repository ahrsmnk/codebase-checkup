---
detect: *.xcodeproj, *.xcworkspace, Package.swift with an iOS platform, Podfile. In a cross-platform app, only for native code that the team wrote
---

# iOS (Swift, SwiftUI, UIKit)

- **Concurrency**: changes of the interface outside the main actor, `Task` that nobody cancels, `@unchecked Sendable`, `nonisolated(unsafe)`, an actor whose state changes across an `await`, a continuation that is resumed 0 or 2 times, a semaphore that blocks a thread of the pool.
- **Memory**: closures, timers, delegates, and subscriptions that keep `self`.
- **SwiftUI**: `@ObservedObject` or `@State` with the wrong owner, state that is reset because the identity of a view changes, `onAppear` or `.task` that runs again and loads or sends 2 times, heavy work in `body`.
- **Crashes**: `!`, `try!`, `as!`, `fatalError`, an index without a check, on data that comes from outside.
- **Numbers and time**: `Double` for money, `Decimal` that is made from a floating-point literal, `DateFormatter` with a fixed format and no `en_US_POSIX` locale, `Calendar.current` where the zone or the calendar matters.
- **Decoding**: one unknown enum value or missing field that makes a full list fail. `try?` that hides it.
- **Storage**: tokens in `UserDefaults` or files, Keychain accessibility that is too wide, Keychain items that survive a new installation, files without data protection, private files in the backup, Core Data or SwiftData used from a wrong context, missing migrations.
- **Network**: exceptions in App Transport Security, a trust callback that accepts each certificate, private answers in `URLCache`.
- **Platform**: checks of universal links and URL schemes, `WKWebView` with script handlers and foreign pages, the pasteboard, app groups and extensions, entitlements that are not used, usage texts, `PrivacyInfo.xcprivacy`.
- **Build**: secrets in `Info.plist`, `.xcconfig`, or code (all of them are in the app), debug menus and test servers in the release configuration, a missing `Package.resolved` or `Podfile.lock`, script phases that download.
- **Commands** (only on macOS with Xcode): `xcodebuild -list`, then `build` and `test` for a simulator that exists, with `-derivedDataPath` in the work folder and `CODE_SIGNING_ALLOWED=NO`. For a plain package: `swift build`, `swift test`. `swiftlint` if it is installed. Never sign, archive, or upload.
