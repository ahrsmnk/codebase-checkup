---
prefix: SEC
label: Security
scopes: frontend, mobile, backend, infrastructure
---

# Security

Name the attacker, the input, and what the attacker gets. Without these 3, it is hygiene (low) or nothing.

## Identity and session
- Where do tokens and session data live, who can read them, and how long are they valid? Can the server revoke them?
- Does sign-out end the session on the server and remove all local data?
- Which limits exist for wrong passwords, PINs, and one-time codes? Per user, per address, or none? "No limit found" is a finding, also when the limit can be in the infrastructure: then use the proof `Verify`.
- What happens when a lock, a sign-out, or a token refresh fails half way?

## Access
- List all entry points (endpoints, consumers, jobs, pages, webhooks). Which ones need no identity? Is each one public on purpose?
- Does each entry point check the permission, and also that the record belongs to the caller or the tenant? Try the ID of another tenant.
- Are there checks that exist only in the user interface?
- Compare similar entry points. The one that differs from its neighbors is often the defect.

## Input and output
- Follow data from outside to queries, commands, file paths, URLs that the server calls, HTML, templates, and deserialization.
- Are uploads limited in type, size, and place? Who can read them, and with which link?
- Are webhooks checked for the sender, for age, and for a repeat?

## Secrets and data
- Are there secrets in the repository, its history, images, build output, logs, or client code?
- Which secrets, tokens, and passwords go to logs, error reports, URLs, or other companies? The area `privacy` asks the same for personal data.
- Is old or weak cryptography used for passwords, signatures, or tokens?

## Browser and third parties
- Which outside scripts run, with which version and integrity check, and next to which data?
- Which security headers are active, where are they set, and does a content policy only report?
- Can data from the API become a link or HTML that runs code?

## Mobile app
- The app is in the hands of the attacker: each key, address, and check in it can be read and changed. Which secret or rule depends on the app alone?
- Which private data is on the device: storage, database, logs, screenshots of the app switcher, clipboard, backups, keyboard cache? Is it protected with the storage of the platform for secrets?
- Which other apps, links, and web pages can call the app? Can a link start an action, choose a server, or steal the answer of a sign-in? Does the sign-in use the system browser and PKCE?
- Does biometric sign-in unlock a key, or does it only return "true"?
- Is the connection checked in each build? Report missing certificate pinning, root detection, or obfuscation only when the threat of this project needs it.

## Supply chain
- Are actions, images, modules, and packages pinned? Which ones run with secrets or with write access?
- Can a change from outside (a fork, a branch) run code with secrets?
