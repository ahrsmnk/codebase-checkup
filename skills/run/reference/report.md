# Report

## Files

| File | Content |
| :--- | :--- |
| `README.md` | The first page: the goal and its answer, risks, what to do first, effort, decisions, counts |
| `FINDINGS.md` | All findings, in the order of their prefix. Above 40 findings, use one `FINDINGS-<PREFIX>.md` for each prefix |
| `DECISIONS.md` | Decisions of the owner, `D-01` and up. Status: `Confirmed`, `Proposed`, or `Open` |
| `PLAN.md` | The only plan: phases and tasks, `T-100` and up |
| `DETAILS.md` | Priorities, measurements, all that was not checked, refuted candidates, method |
| `REPORT.md`, `SUMMARY.md` | Made by `build-report.mjs` from the other files, to share. Never edit them |
| `COMPARISON.md`, `history/` | Only after a re-audit |

One finding has one ID and one place. Other files link to it. Write as `writing.md` says. The language is English, or the language of the existing documents. The headings, the field names, and the proof names stay in English, because `check-report.mjs` reads them.

## Prefixes

The `prefix` line of each area checklist gives the prefix. Number from `01` in the order of severity. The `label` line gives the full name of the area. Use the full name in each heading, table, and text. The prefix is only a part of an ID.

## `FINDINGS.md`

```markdown
## SEC-01

**Short title** — HIGH

- **Status**: Open
- **Proof**: Code
- **Evidence**: `src/session.ts:12` ...
- **Effect**: ...
- **Fix**: ...
- **Task**: T-201
```

Put the findings of one area under a heading with its full name, for example `# Security`. Each finding has exactly these fields. Later statuses are `Partly`, `Resolved (<change>)`, and `Accepted (D-xx)`.

Limits, without code and links: the title 15 words, **Evidence** 80, **Effect** 50, **Fix** 50. If a fix needs more, put the steps in its task. If the evidence has many places, give the 3 most important ones and the count, and put the full list in `DETAILS.md`.

## `README.md`

The first page. The owner reads only this page, so it must be enough to decide what to do next. At most 750 words. Use exactly these headings, in this order. If a part is empty, write "None." All parts except "Improvements" also go to `SUMMARY.md`, for people outside of the team. Do not name files or lines there, and say what can happen, not how to attack it.

```markdown
# Audit of <project>

<date>, commit <commit>, scope <scope>. Related: <name> at <commit>. [Details](DETAILS.md)

## Goal and answer
**Goal**: <the goal of the owner in one sentence, or "General audit">
- **<question from the goal>** <the answer in 1 or 2 sentences, with links to the findings>

## Largest risks
1. **<what can happen, in words for a person who does not read code>** <effect in one sentence>. [SEC-01](FINDINGS.md#sec-01)

## What to do first
| Action | If you do not do it | Size | One person | One coding agent |
| :--- | :--- | :--- | :--- | :--- |
| **<action>** [T-100](PLAN.md) | <what happens, to whom, and how easily> | S | 1 to 4 hours | 5 to 10 minutes |

## Effort

## Decisions for you
- **<question>** Recommendation: <option>. [D-01](DECISIONS.md)

## Counts

## Not checked

## Improvements
- **<change>** <what gets better, and where>.
```

- **Goal and answer**: answer each question of the goal, also when the answer is good. Use one of these: a problem with its findings; "No problem found" with what was checked; "Not checked" with the reason. Never write "no problem" for a part that nobody checked. For a general audit, give the overall result in 1 or 2 sentences.
- **Largest risks**: at most 5. Do not list a low finding here.
- **What to do first**: at most 5 actions, in the order to do them. Each one is a task of the plan. Prefer an action that removes a large risk with a small change. The second column is the cost of not fixing it, in at most 25 words: the effect from the findings, in words for the owner. Use a number only if the audit measured it or the project states it.
- **Effort**: the exact text from `check-report.mjs <output folder> --effort`. Do not type it yourself.
- **Decisions for you**: at most 5, the ones that stop other work first.
- **Counts**: the exact table from `check-report.mjs <output folder> --counts`. Do not type it yourself.
- **Not checked**: at most 5 lines with the most important gaps. Never leave it empty. The full list is in `DETAILS.md`.
- **Improvements**: at most 5 changes that are useful but are not defects, for example a missing type of test or a simpler structure. Each one needs a place in this project and a benefit. They have no ID, no severity, and no task, and they are not in the counts. A defect without proof does not go here: it is a finding with the proof `Verify`.

## `DETAILS.md`

For the person who does the work or wants to check the audit. Use the bold words as headings. The full list "Not checked" also goes to `REPORT.md`.

1. The method in 2 sentences, the severity scale, and the rules: change a status when the fix merges, do not delete findings.
2. **Priorities**: each quality attribute with its priority and reason. Then the costly flows.
3. **Critical and high findings**: a table with a link and the task.
4. **Measured baseline**: a table with the value and the command.
5. **Not checked**: under a heading `## Not checked`, the full list of areas, tools, environments, stacks without a checklist, and commands that failed.
6. **Refuted** and **Already decided**: each candidate that a skeptic refuted, or that a confirmed decision accepts, with the reason in one line.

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

`build-report.mjs <output folder>` makes both. `--pdf` also makes a PDF of each.

- `REPORT.md` stands alone: the first page, all open findings with the most severe first, the table of the plan, the decisions, and all that was not checked. It is for the team and for the person who is responsible.
- `SUMMARY.md` is the first page without links and improvements. It is for people who do not see the code.

The script stops when a text has a path of this computer, for example the work folder. Put such paths only in `DETAILS.md`, outside of "Not checked".
