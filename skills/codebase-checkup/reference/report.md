# Report

## Files

| File | Content |
| :--- | :--- |
| `README.md` | The first page: the overall risk, the goal and its answer, the result of each area, risks, what to do first, effort, decisions |
| `FINDINGS.md` | All findings, in the order of their prefix. Above 40 findings, use one `FINDINGS-<PREFIX>.md` for each prefix |
| `DECISIONS.md` | Decisions of the owner, `D-01` and up. Status: `Confirmed`, `Proposed`, or `Open` |
| `PLAN.md` | The only plan: phases and tasks, `T-100` and up |
| `DETAILS.md` | Priorities, measurements, all that was not checked, refuted candidates, method |
| `COMPLIANCE.md` | Only when a standard was checked: each requirement with its status, and the questions for the owner. See `compliance.md` |
| `REPORT.md`, `SUMMARY.md`, and a PDF of each | Made by `build-report.mjs` from the other files, to share. Never edit them |
| `COMPARISON.md`, `history/` | Only after a re-audit |
| `flow-<name>/`, `changes-<date>-<commit>/` | A small audit, with its own files of this list. See `small.md` |

One finding has one ID and one place. Other files link to it. Write as `writing.md` says. The language is English, or the language of the existing documents. The headings, the field names, and the proof names stay in English, because `check-report.mjs` reads them.

## Prefixes

The `prefix` line of each area checklist gives the prefix. Number from `01` in the order of severity. The `label` line gives the full name of the area. Use the full name in each heading, table, and text. The prefix is only a part of an ID.

## `FINDINGS.md`

```markdown
## SEC-01

**Short title** — HIGH

- **Status**: Open
- **Proof**: Code
- **CVSS**: CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N
- **CWE**: CWE-639 Authorization Bypass Through User-Controlled Key
- **Evidence**: `src/session.ts:12` ...
- **Effect**: ...
- **Fix**: ...
- **Task**: T-201
```

Put the findings of one area under a heading with its full name, for example `# Security`. Each finding has these fields. `CVSS` and `CWE` are only for the areas below. In `thorough`, add a field **Found by** after **Proof**: `<number> of 3 sets`. Write it only for findings of the reviewers, not for your own `dependencies` findings. The number does not change the severity or the proof. Later statuses are `Partly`, `Resolved (<change>)`, and `Accepted (D-xx)`.

Limits, without code and links: the title 15 words, **Evidence** 80, **Effect** 50, **Fix** 50. If a fix needs more, put the steps in its task. If the evidence has many places, give the 3 most important ones and the count, and put the full list in `DETAILS.md`.

### Standard scores

They let a reader compare the report with others. They do not replace the severity.

- **CVSS** (version 3.1, base score): each finding of security or cryptography, and each known vulnerability in a package. Write only the vector. `--fill` calculates the score. Choose each value from the evidence: who can attack (`AV`, `PR`, `UI`), how easily (`AC`), and what is lost (`C`, `I`, `A`). For a known vulnerability, copy the 3.1 vector from the advisory. If such a finding is only hygiene, or only about quantum computers, write `Not scored: <reason>`.
- **CWE**: each finding of security or cryptography. Use the number and the name from `https://cwe.mitre.org/data/definitions/<number>.html`. If no type fits, write `None: <reason>`.
- **CVE**: only for a known vulnerability in a package, with the ID that the audit command or the advisory gives. Never write an ID from memory. A defect in the code of the project has no CVE.
- **Severity note**: when the severity of the finding differs from the CVSS rating, one sentence that says why. CVSS does not know the limits of this project, for example a proxy or a rare condition.

Do not give a CVSS score to other areas, such as correctness or usability. The standard is only for security and cryptography, and a wrong total would get a false number.

## `README.md`

The first page. The owner reads only this page, so it must be enough to decide what to do next. At most 650 words of your own; the parts that the script writes do not count. Use exactly these headings, in this order. If a part is empty, write "None." When a standard was checked, there is one more part, `## Compliance readiness`, after "Result by area". All parts except "Improvements" also go to `SUMMARY.md`, for people outside of the team. Do not name files or lines there, and say what can happen, not how to attack it.

```markdown
# Audit of <project>

<date>, commit <commit>, scope <scope>, mode <standard or thorough>. Related: <name> at <commit>. [Details](DETAILS.md)

## Overall result

## Goal and answer
**Goal**: <the goal of the owner in one sentence, or "General audit">
- **<question from the goal>** <the answer in 1 or 2 sentences, with links to the findings>

## Result by area

## Largest risks
1. **<what can happen, in words for a person who does not read code>** <effect in one sentence>. [SEC-01](FINDINGS.md#sec-01)

## What to do first
| Action | If you do not do it | Size | One person | One coding agent |
| :--- | :--- | :--- | :--- | :--- |
| **<action>** [T-100](PLAN.md) | <what happens, to whom, and how easily> | S | 1 to 4 hours | 5 to 10 minutes |

## Effort

## Decisions for you
- **<question>** Recommendation: <option>. [D-01](DECISIONS.md)

## Not checked

## Improvements
- **<change>** <what gets better, and where>.
```

- **Goal and answer**: answer each question of the goal, also when the answer is good. Use one of these: a problem with its findings; "No problem found" with what was checked; "Not checked" with the reason. Never write "no problem" for a part that nobody checked. For a general audit, give the overall result in 1 or 2 sentences.
- **Largest risks**: at most 5. Do not list a low finding here.
- **What to do first**: at most 5 actions, in the order to do them. Each one is a task of the plan. Prefer an action that removes a large risk with a small change. The second column is the cost of not fixing it, in at most 25 words: the effect from the findings, in words for the owner. Use a number only if the audit measured it or the project states it.
- **Overall result**, **Result by area**, **Compliance readiness**, **Effort**: write only the headings. `check-report.mjs <output folder> --fill` writes the content from the findings, the plan, the table "Areas", and `COMPLIANCE.md`. Run it again after each change.
- **Decisions for you**: at most 5, the ones that stop other work first.
- **Not checked**: at most 5 lines with the most important gaps. Never leave it empty. The full list is in `DETAILS.md`.
- **Improvements**: at most 5 changes that are useful but are not defects, for example a missing type of test or a simpler structure. Each one needs a place in this project and a benefit. They have no ID, no severity, and no task, and they are not in the counts. A defect without proof does not go here: it is a finding with the proof `Verify`.

## `DETAILS.md`

For the person who does the work or wants to check the audit. Use the bold words as headings. The full list "Not checked" and the tables "Personal data", "Cryptography in use", "Model calls", and "AI setup files" also go to `REPORT.md`.

1. **Areas**: under a heading `## Areas`, a table with the columns Area, Checked, and Note. Give one row for each area of the scope, with the `label` of its checklist. Checked is `Yes`, `Partly`, `No`, or `Not used`. Write `Yes` only if the questions of its checklist have an answer. For `Partly` and `No`, the note says why. `Not used` is for an area that the product does not have, such as AI features without a model; the note names the search that shows it. An area without a finding shows as "No problem found", so this table must be honest.
2. The method in 2 sentences, the mode, the severity scale, and the rules: change a status when the fix merges, do not delete findings. For the mode, write `Standard: one review of the code` or `Thorough: 3 independent reviews of the code, then the findings were merged`. In `thorough`, also one line with how many findings came from 1, 2, and 3 sets.
3. **Priorities**: each quality attribute with its priority and reason. Then the costly flows.
4. **Critical and high findings**: a table with a link and the task.
5. **Measured baseline**: a table with the value and the command.
6. **Not checked**: under a heading `## Not checked`, the full list of areas, tools, environments, stacks without a checklist, and commands that failed.
7. **Personal data**: only when `privacy` was checked and the product handles personal data. Under a heading `## Personal data`, a table with the columns Data, Stored in, Who else gets it, How long, and Deleted with the account. Write what the code does, not what the documents promise. Write "not known" where the code does not show it. This table also goes to `REPORT.md`. It is not a legal document.
8. **Cryptography in use**: only when `cryptography` was checked and the project uses some. Under a heading `## Cryptography in use`, a table with the columns Purpose, Algorithm, Place, Must hold for, Today, and Quantum computer. One row for each use. "Must hold for" is how long the data must stay secret, or the signature valid. "Today" is `Good`, or a link to the finding. "Quantum computer" is `Stays usable`, `Hybrid`, `Breaks`, or `Not known`. Write "not known" where the code does not show it. This table also goes to `REPORT.md`.
9. **Model calls**: only when the product calls a model. Under a heading `## Model calls`, a table with the columns Call, Runs when, Input, Cached, and Way to save. One row for each call in the code, with the file. For the input, give the parts and the largest size that the code permits. The way to save names a finding, or says "none found". Write "not known" where the code does not show it.
10. **Refuted** and **Already decided**: each candidate that a skeptic refuted, or that a confirmed decision accepts, with the reason in one line.

## `DECISIONS.md`

Only questions that the owner must answer: business rules, accepted risks, money, vendors, and the removal of features. For each: the question, the options, your recommendation, and what waits for it.

## `PLAN.md`

- Phases in this order when they apply: urgent (fixed dates and active loss), safety net (tests, checks, monitoring), security and correctness, reliability, upgrades, architecture.
- A table with one column for each of these: the task, the title, the findings, the size, the time for one person, the time for one coding agent, what it depends on, and the status (`Open`, `Done`, or `Not needed`). Do not write the ID of another task in the title.
- Choose the size from the change, its tests, and its review. Then copy the times of that size:

  | Size | One person | One coding agent |
  | :--- | :--- | :--- |
  | S | 1 to 4 hours | 5 to 10 minutes |
  | M | 1 to 2 days | 10 to 30 minutes |
  | L | 3 to 5 days | 30 to 90 minutes |
  | XL | 6 to 10 days | 1.5 to 4 hours |

  A person knows the project. An agent writes the change and runs its tests, and a person still reviews it. If the tests or the build of the project are slow, say so under the table, with the measured time. Divide a task that is larger than XL.
- Give time only. Do not give a price for the work.
- For each task a section `### T-xxx` with the steps and a line **Done when** that can be checked.
- One task is one change that can be reviewed. Small findings with the same files can share a task.
- Each open finding has a task. Each task has a finding or a decision.

## `REPORT.md` and `SUMMARY.md`

`build-report.mjs <output folder>` makes both, and a PDF of each. `--no-pdf` leaves the PDF files out. Without a browser that can print them, the script says so, and the Markdown files are still complete.

- `REPORT.md` stands alone: contents, result, risks and next steps, the list of findings, the findings of each area in detail, the plan, the decisions, the scope with the meaning of the scores, and `COMPLIANCE.md` when there is one. It is for the team and for the person who is responsible.
- `SUMMARY.md` is the first page without links and improvements. It is for people who do not see the code.

The script stops when a text has a path of this computer, for example the work folder. Put such paths only in `DETAILS.md`, outside of "Not checked".
