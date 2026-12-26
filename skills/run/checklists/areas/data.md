---
prefix: DAT
label: Data
scopes: backend, infrastructure
---

# Data

- Do constraints in the database protect the rules that the code depends on: unique, required, foreign keys, permitted values?
- Which operations change more than one record? Are they in one transaction? What stays after a failure in the middle, also with an outside call or a message in between?
- What happens when two users change the same record? Is there a version check or a lock where it matters?
- Which queries run on large tables without an index, with no limit, or once for each row?
- Are migrations safe while the old version runs? Which ones lock a large table or delete data? Can they be undone?
- How long is personal data kept? Can it be deleted or exported where the law asks for it?
- Are backups configured, for how long, and is there a proof that a restore works?
- Is there a history of changes for the records that matter? Can it be changed?
