---
detect: capacitor.config.*, package.json with "@capacitor/core" or "@ionic/*", config.xml of Cordova
---

# Ionic, Capacitor, and Cordova

The app is a web page in a native frame. Use the frontend areas and the file of the web framework too.

- **Frame**: `server.url` or clear text left from development, `allowNavigation` that is too wide, foreign pages that get access to native plugins. Script injection here reaches the plugins: name what it can do.
- **Storage**: tokens in `localStorage` or Preferences. The system can delete web storage: is important data only there?
- **Plugins**: missing or different behavior on one platform and in the browser, plugins without maintenance, Cordova plugins in a Capacitor app, a permission that is refused.
- **Links**: `appUrlOpen` that sends a path to the router without a check, sign-in that returns through a custom scheme without PKCE.
- **Life cycle**: `pause`, `resume`, and the back button of Android, requests that stop in the background, no restored state after the system ends the app.
- **Updates over the air**: signature, fit with the native version, rollback.
- **Screen**: safe areas, the keyboard above fields, long lists, slow old web views and the lowest supported version.
- **Native projects**: changes in `ios/` and `android/` that differ from the configuration. Is `cap sync` part of the pipeline?
- **Commands**: the scripts in `package.json`, the audit command of the package manager. Install with `--ignore-scripts`. `cap sync` only in your own copy.
