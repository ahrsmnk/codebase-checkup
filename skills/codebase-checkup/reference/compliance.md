# Compliance readiness

For a run that checks how ready the project is for a standard or a law, and where the gaps are. It never says that the project is compliant or not compliant. Do not use the word "compliant" in the report, also not with "not". The files in `checklists/standards/` are the standards that this skill knows.

There are 2 ways to run it:

- **Alone**: `compliance` is the first argument, or the user chose only this. "Alone" below has the differences.
- **With an audit**: `compliance` stands next to a scope, for example `backend compliance pci-dss`, or the user chose it in step 0. The audit is complete as always, and gets one more reviewer, one more file, and one more part on the first page.

It cannot be a part of `flow`, `changes`, `ai-setup`, or `secrets`. If the arguments ask for that, say so, and give 2 commands.

## Which standards

1. Print the first 6 lines of each file in `checklists/standards/`. The word in the arguments is the name of the file: `pci-dss`, `hipaa`, `gdpr`. Accept other spellings, such as `pci` or `HIPPA`.
2. If the arguments name standards, the user has confirmed them. Do not ask again. If the code shows no sign of the data that a standard is about, say so in one line, and check it anyway.
3. If they name none, look for signs in the code as each `detect` line says, and ask which ones to check. Give the sign with its place for each one: "PCI DSS: the page `checkout.tsx` has a field for the card number". Say "no sign in the code" where that is true, and still offer it. Several can be chosen. Do not decide if a law applies: where the people live and what the business does are not in the code.
4. If nobody can answer, stop after the list, with the commands to use.
5. For another standard, such as SOC 2 or ISO 27001, say that there is no checklist. Do not write requirements from memory. Most of SOC 2 and ISO 27001 is about the work of the company, and code shows little of it.
6. Look at `edition` and `checked` in the header. If the official source answers, look if a newer edition is in force. If there is one, or if you cannot find out, write it under "Not checked", with the date of the header. Use the requirements of the file, and do not add others from memory.

## Review

- One reviewer has the area `compliance`, with `checklists/areas/compliance.md` and the files of the chosen standards. With 2 or more standards and more than about 5,000 lines of source code, use one reviewer for each standard. They count for the limit of 8.
- Also give this reviewer `checklists/areas/security.md`, `checklists/areas/privacy.md`, `checklists/areas/cryptography.md`, and the lists of the measurements for entry points, personal data, cryptography, and outside addresses. It uses them to find the places, and does not answer their questions.
- Add to `lists.md`, before the reviewer starts: each place that stores, logs, sends, shows, or deletes the protected data; each place that writes a record of activity; each user, role, and session limit; each other company that gets data.
- "Checklist answers" of this reviewer has one row for **each ID** of each standard: the ID, the status, and the evidence or the reason.
- Other reviewers do not know about the standards. When the same cause comes from 2 reviewers, it is one finding, in the area that `compliance.md` of the areas says.

## Disprove

The gaps go to the skeptics as all candidates. Also give a skeptic each row with "Evidence found", as a candidate "The code meets <ID>, in each place". If it finds a place where this is not true, the row becomes a gap, or "Cannot tell from code". A gap that a skeptic refutes gets a new status too.

## Write

Write `COMPLIANCE.md` in the output folder, with this form. Take the ID exactly from the file of the standard, and give one row for **each** ID, in the same order:

```markdown
# Compliance readiness

## PCI DSS

- **Edition**: 4.0.1
- **Chosen by**: the owner
- **Why it matters here**: The form in `src/pay.ts:12` sends the card number to our server.

| Requirement | What it asks | Status | Evidence or reason |
| :--- | :--- | :--- | :--- |
| 3.3.1 | No security code after the payment | Gap found | [SEC-01](FINDINGS.md#sec-01) |
| 3.4.1 | Only the last 4 digits on screens | Evidence found | `src/receipt.ts:20` |
| 6.4.2 | A protection in front of the web pages | Cannot tell from code | Look at the settings of the hosting |
| 3.7.4 | Keys can be replaced | Does not apply | No card data is stored, see 3.5.1 |

### Questions for the owner

- **<question>** <why it matters here, or what the code shows about it>.
```

- The heading of a standard is its `label`. "Chosen by" is `the owner`, because a standard is only checked after the owner named or chose it.
- "What it asks" has at most 15 words, in your own words. Never copy the text of a standard.
- `Gap found` needs a link to a finding of this audit. `Evidence found` needs a place in the code. The other two need a reason.
- **Questions for the owner**: take the list of the standard. Leave out what the code answers, and add what this project needs. At most 12.
- Each gap is a finding with a task, as `report.md` says. An open question of a standard is not a decision in `DECISIONS.md`, unless a task waits for it.
- `README.md` has one more part: the heading `## Compliance readiness`, directly after `## Result by area`. Write only the heading. `--fill` writes the table from `COMPLIANCE.md`.
- The table "Areas" has a row "Compliance readiness": `Yes` if each ID has an answer.
- "Not checked" on the first page says that hosting, contracts, and the work of people were not checked, and that this is not an assessment and not legal advice.

The result of a standard comes from its gaps: **Large gaps** when a gap has a critical or high finding, **Gaps to close** with other gaps, and **No gap found in the code** without one. The last one does not mean ready: the rows "Cannot tell from code" and the questions stay open. Never give a percentage: the rows do not have the same weight.

## Alone

The steps of `SKILL.md` stay, with these differences:

- **Step 1.** The output folder is `compliance/` inside the folder that step 1 gives, for example `audit/compliance/`. A `PLAN.md` in it makes this run a re-audit of the readiness only.
- **Step 2.** The costly flows are the ways of the protected data. Take the stack files that fit.
- **Step 3.** Only the size, the install, the advisories (for PCI DSS), the lists above, the search for secrets in the current code and history, and the project checks when a proof needs a test. Name the rest under "Not checked".
- **Step 4.** Only the reviewers of "Review" above.
- **Step 6.** After the skeptics, read the open findings of the full audit, if there is one. The same cause keeps its ID here too. A new finding, task, or decision gets the next number that no audit of this project uses.
- **Step 7.** After the date line and an empty line, `README.md` has the line `**Covers only**: the readiness for PCI DSS, HIPAA`, with the labels of the chosen standards. The table "Areas" has the row "Compliance readiness", and a row with `Partly` and the note "Only for the requirements of the chosen standards" for each other area that has a finding. Without a finding, `FINDINGS.md` has the line `No finding.`, and "What to do first" is `None.`
- **Step 8.** At most 15 lines.

## Tell the user

For each standard: the result, the number of rows for each status, the largest gaps, and the 3 most important questions. Say in one sentence that this shows how ready the code is, and that an assessor or a lawyer decides about the rest.

## Re-audit

Give the previous `COMPLIANCE.md` to nobody before the skeptics finish. Then write in `COMPARISON.md`, for each standard, each requirement with a different status: the old one, the new one, and why. If the previous audit had a standard that this run does not check, move its `COMPLIANCE.md` to `history/<date>-compliance.md`, and say in `DETAILS.md` that it was not checked again. Its findings stay, as all others.
