---
detect: package.json with "react-native" or "expo"
---

# React Native and Expo

Use `react-typescript.md` too, without its items for the DOM, routes, and the web build. If the team wrote native code in `ios/` or `android/`, use those files for that code.

- **Life cycle**: effects that expect a new mount when a screen gets the focus again, listeners of `AppState`, links, and notifications that are not removed, timers in the background.
- **Navigation**: parameters from a deep link that are used without a check, a protected screen that is reachable through a link or the back button after sign-out, objects in parameters that become old.
- **Storage**: tokens in `AsyncStorage` or an MMKV store without encryption, a persisted store without a version and a migration, a query cache on disk that stays after sign-out.
- **Bundle**: each `EXPO_PUBLIC_` value, `extra` of the app configuration, and text in the JavaScript is public. Look for private keys there.
- **Updates over the air** (EAS Update, CodePush, or similar): is the runtime version correct, so that new JavaScript does not reach an old native build? Are updates signed? Is there a rollback and a slow start? Is the service still supported?
- **Native side**: modules that do not support the architecture of the installed version, changes in `ios/` or `android/` that the next prebuild deletes, patches of packages, versions of Expo packages that do not fit the SDK.
- **Lists and images**: `ScrollView` with long data, rows that render again for each key, images without a size limit.
- **Animation and input**: heavy work in the JavaScript thread during a gesture, a keyboard that covers the field or the button, the back button of Android.
- **Platforms**: `Platform.OS` with one branch only, shadows, dates, fonts, and `Intl` that differ between the engines.
- **Errors**: a promise that fails without a report, a crash tool without source maps or native symbols.
- **Tests**: native modules that are replaced with mocks that always succeed.
- **Commands**: the scripts in `package.json`, `npx --no-install expo-doctor` and `npx --no-install expo install --check` when they are installed, the audit command of the package manager. Install with `--ignore-scripts`. Never `eas build`, `eas update`, or `eas submit`.
