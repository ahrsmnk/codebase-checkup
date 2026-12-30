# Re-audit

Start this only after the reviews and the skeptics are finished. A reader of the old findings looks only where the old audit looked.

1. Read the previous findings, decisions, and plan in the output folder. Keep their IDs and their file names, also when they differ from `report.md`. Read the mode of the previous audit in the first lines of its `README.md`. Without a mode, it was `standard`.
2. **Check each old finding in the code of today**, not in its status text. Use one of these: `Closed`, `Partly`, `Open`, `Not needed` (an owner decision or a removed feature). Write one line of evidence. Mark each row where the recorded status was wrong. For more than 25 old findings, give them to 1 or 2 skeptics in groups.
3. Match the new findings with the old ones. The same cause keeps the old ID. A new cause gets the next free number of its prefix. Never use a number again.
4. Respect confirmed decisions of the owner. Report a finding against one only when the facts behind the decision changed, and say which fact.
5. For each new finding that is high or critical, look for it in the commit of the previous audit (`git show <old commit>:<path>`). Say if it was already there. This shows the difference between a worse project and a deeper audit.
6. Repeat the measurements of the previous audit with the same commands, so that the numbers can be compared.
7. Bring the text of each finding that is still open to the form and the limits of `report.md`. Keep its ID, its file, and its facts. Add the standard scores to security findings that have none. If the old report has no `DETAILS.md`, make it, and write the new `README.md` in the current form. Give each open task of the plan the columns of `report.md`. The field **Found by** is only for this audit: write the new number, or remove the field.
8. Move the old summary to `history/<date>-summary.md`. Do not delete old findings.
9. Write `COMPARISON.md`: the result in 3 to 5 sentences, the measurements before and after, the status of each old finding with evidence, the new findings that are old defects, and what this comparison did not check. If the two audits had different modes, name both in the result: a difference can come from the mode and not from the project.

## Compliance readiness

If a `COMPLIANCE.md` exists in the output folder, or if this run checks a standard, also do "Re-audit" in `compliance.md`. If this run is a full audit with a standard, and the folder `compliance/` exists, treat that folder as a small audit below, and compare its `COMPLIANCE.md` too. Without a standard, leave the folder as it is.

## Small audits

The folders `flow-*` and `changes-*` in the output folder are small audits. If there is no previous full audit, do only this part of the file:

1. Check each of their open findings as in step 2 above. Move the open ones to the files of this audit, with their ID, and give each a task. If 2 audits have the same cause, keep the older ID.
2. Take their decisions too. A table "Old findings in the changed code" is a hint, not a proof: check the code of today.
3. Move each folder to `history/`. In `COMPARISON.md`, or in `DETAILS.md` when there is no comparison, name them, and say how many of their findings are closed and open.

## What the review missed

If a previous finding is in the old audit and your reviewers did not find it, and it is still open, it stays in the report. Count these: the number shows what the review missed.
