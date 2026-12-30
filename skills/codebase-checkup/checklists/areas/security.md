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

## Risky patterns
Ask these in each language. The stack file names the functions, and the list of risky patterns has the places. For a language with no stack file, find the names in its official documentation.
- **Passwords**: is each password stored with a slow hash that is made for passwords (Argon2, scrypt, bcrypt, PBKDF2), with a cost that its current guidance accepts? A fast hash such as MD5 or SHA-256 is a defect also with a salt. A fast hash of a long random token is correct.
- **Random values**: does a token, a code, a password, or an ID that nobody may guess come from the secure generator of the platform?
- **Escaping**: does own code that escapes or removes characters handle each occurrence, the escape character itself, and the result after one pass? Is there a function of the platform or the library for it?
- **Addresses**: does a check of a host, an origin, or a URL compare the full parsed host? Look for a dot without an escape, a pattern without a start and an end, and `contains`, `startsWith`, or `endsWith` on the text.
- **Regular expressions**: can a long text from outside make one slow? Look for repeats that can match the same characters, and for the limit of the length. Does the engine of this language go back at all?
- **Text that becomes HTML**: does text from the API, the address, a form field, or **the page itself** (`textContent`, an attribute) go into HTML without escaping?
- **Protection that is turned off**: security headers, the content policy, the frame protection, the CSRF check, the escaping of templates, the check of certificates. Is there a reason, and does something else protect it?

## Secrets and data
- Are there secrets in the repository, its history, images, build output, logs, or client code?
- Which secrets, tokens, and passwords go to logs, error reports, URLs, or other companies? The area `privacy` asks the same for personal data.
- Encryption, keys, signatures, and TLS are in the area `cryptography`. Passwords and random values stay here.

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
