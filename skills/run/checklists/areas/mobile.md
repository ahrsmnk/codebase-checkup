---
prefix: MOB
label: Mobile app
scopes: mobile
---

# Mobile app

An installed app is different from a website: the system stops it at any time, the network goes away, and old versions stay in use for months.

## Life of the app
- The system ends the app in the background in the middle of each costly flow. What is lost, and what does the user see at the next start? Look also at a call, a rotation, a split screen, and a permission dialog.
- What happens when the user leaves the app for a payment, a sign-in, or a document, and comes back late, never, or through another link?
- Which work continues in the background? Does the system permit it, and what happens when the system delays or stops it?

## Network and local data
- For each costly flow: what happens with no network, a slow one, and a change of network in the middle? Is a request sent again, and can the server recognize the repeat?
- Which data can be changed offline? What happens with two devices, or with a change on the server? Who wins, and does the user know?
- Is the local database or stored format migrated from **each** released version, not only from the last one? What happens when a migration fails: a crash at each start, or lost data?
- What stays on the device after sign-out and after a change of user? What comes back from a backup or on a new phone?

## Links, notifications, permissions
- Does each deep link and notification open the correct screen when the app is closed, open, and signed out? What happens with an unknown or old link?
- Is the push token renewed, connected to the correct user, and removed at sign-out? Does the text of a notification show private data on a locked screen?
- Is each permission necessary and requested at the moment of use? What happens when the user refuses, limits, or later removes it?

## Old versions
- Which released versions call the server? Can the server refuse a version that is too old, and does the app show a useful message?
- Which change of the server breaks a version that is already installed? Look at new enum values, removed fields, and stricter rules.
- Can a broken feature be turned off without a new release?

## Stores
- Compare the target version, the build tools, the privacy declarations, and the native libraries with the **current** official pages of the App Store and Google Play. Give the page, the date, and the deadline. A deadline that blocks updates is a fixed date.
- Do the declared data types agree with what the app and its SDKs really collect?
- If the app has accounts, can the user delete the account? Do digital goods use the payment that the store requires?
- Do the platforms differ in rules, features, or default values? Is it on purpose?
