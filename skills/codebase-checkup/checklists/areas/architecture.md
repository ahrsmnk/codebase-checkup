---
prefix: ARC
label: Architecture
scopes: frontend, mobile, backend, infrastructure
---

# Architecture and code quality

Report structure only when it makes a real change slow or dangerous. Name that change.

- Which pattern does the project say that it uses? Where does the code do something else? Count both.
- In which direction do dependencies go? Is there a circle, or a layer that is skipped? Does a shared part know a specific one?
- Where is the same state, rule, or calculation kept in more than one place? Which one is correct?
- Which files are the largest and also change the most? What do they mix?
- Where do types lie: casts, `any`, suppressed warnings, optional fields that are never empty?
- Which functions are too long to understand and test? Count the ones above 200 lines.
- Which code is not used: files, exports, endpoints, flags, settings, resources?
- Is there a layer, an interface, or a pattern with only one use that nobody needs?
- Can the costly logic be tested without the framework, the network, and the database?
- Can one part be changed, released, and undone alone? Which parts must always be released together?
- Do the documents agree with the code: README, diagrams, rules, decisions?
