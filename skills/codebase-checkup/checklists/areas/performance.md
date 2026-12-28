---
prefix: PER
label: Performance
scopes: frontend, mobile, backend, infrastructure
---

# Performance

Measure first. Without a number, a finding here is low.

- Frontend: what does each entry page load, in bytes after compression? Which large libraries load where nobody uses them? Do pages load data one after the other that can load together? Which lists render without a limit?
- Mobile: what runs before the first screen? What blocks the main or JavaScript thread? What do the app size, images, polling, location, and background work cost the user? Start time, memory, and battery need a device: without one, use the proof `Verify`.
- Backend: which endpoint makes a query for each row, loads full tables, or returns lists with no limit? What blocks a thread? What is calculated again for each request?
- Caches: what is the key, does it hold the tenant and the user, how does an entry become invalid, and what occurs when it is empty?
- Does a check in the pipeline protect the size or the time? Does it measure what a user feels?
- Infrastructure: do sizes and scaling rules fit the load that the metrics or the code show? Are limits and scaling signals set?
