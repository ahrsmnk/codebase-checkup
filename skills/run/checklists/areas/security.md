---
prefix: SEC
scopes: frontend, backend, infrastructure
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
- Which personal data goes to logs, error reports, URLs, or other companies?
- Is old or weak cryptography used for passwords, signatures, or tokens?

## Browser and third parties
- Which outside scripts run, with which version and integrity check, and next to which data?
- Which security headers are active, where are they set, and does a content policy only report?
- Can data from the API become a link or HTML that runs code?

## Supply chain
- Are actions, images, modules, and packages pinned? Which ones run with secrets or with write access?
- Can a change from outside (a fork, a branch) run code with secrets?
