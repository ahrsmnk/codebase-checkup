---
prefix: OPS
label: Delivery and operations
scopes: frontend, mobile, backend, infrastructure
---

# Delivery and operations

- What must pass before a change reaches production? Is the production path weaker than the check of a change? Can somebody go around it?
- Is the thing that was tested the same thing that is released? Can a release be undone, how fast, and what happens to the database?
- Mobile: an installed version cannot be taken back. Is there a slow start of a release, a stop, a crash report with readable names, and a way to turn a feature off? Who holds the signing keys and the store accounts, and what happens when they are lost? Do test and production builds have different identifiers and servers?
- How far is production behind the main branch? Which known corrections wait?
- Do tests protect the costly flows? Look at what they assert, not only at coverage. Change one important line in the copy: does a test fail? Which tests are skipped? Do the test users have more permissions than real users?
- Who gets a message when the product fails, and from what? Which failure would nobody see?
- Can one request be followed through all parts? Do logs hold secrets or personal data?
- Is each environment made from code? Where do development and production differ, and is it on purpose?
- Do the automatic checks run at all? Look for turned-off jobs, ignored results, and used-up limits.
- Can a new person start the project with the README? Is there a description of what to do in an emergency?
