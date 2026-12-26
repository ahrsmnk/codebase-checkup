---
prefix: REL
label: Reliability
scopes: frontend, mobile, backend, infrastructure
---

# Reliability

- What happens to the user and to the data when each outside call is slow, fails, or gives a wrong answer? Is there a time limit, a repeat with a limit, and a clear message?
- Does a network error have the same effect as a refused sign-in?
- Which errors are caught and forgotten? Does the user see success after a failure? Is typed work lost?
- Which loops, polls, jobs, and consumers can run without an end, in parallel with themselves, or 2 times? Where do failed messages go, and who sees them?
- What happens at a stop or a deploy to running work?
- Which form or window loses input on a key (Escape in an open list inside a popup), a click outside, a reload, or an end of the session?
- Is each send action protected against a second click?
- What is the single point of failure? What is the effect of one instance, one zone, or one task?
- Do health checks show the real state? Do they stop a bad release?
- Which resources grow without a limit: memory, connections, logs, files, queues?
