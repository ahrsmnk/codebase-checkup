# Report

## Files

| File | Content |
| :--- | :--- |
| `README.md` | Summary, baseline, priorities, counts, not checked, refuted |
| `FINDINGS.md` | All findings, in the order of their prefix. Above 40 findings, use one `FINDINGS-<PREFIX>.md` for each prefix |
| `DECISIONS.md` | Decisions of the owner, `D-01` and up. Status: `Confirmed`, `Proposed`, or `Open` |
| `PLAN.md` | The only plan: phases and tasks, `T-100` and up |
| `COMPARISON.md`, `history/` | Only after a re-audit |

One finding has one ID and one place. Other files link to it. The language is plain, short English, or the language of the existing documents.

## Prefixes

The `prefix` line of each area checklist gives the prefix. Number from `01` in the order of severity.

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

Each finding has exactly these fields. Later statuses are `Partly`, `Resolved (<change>)`, and `Accepted (D-xx)`.

## `README.md`

1. Project, date, commit, scope, related repositories with their commits, and the method in 2 sentences.
2. **Summary**: the largest risks first, in words that an owner who does not read code can use. At most 5.
3. **Priorities**: each quality attribute with its priority and reason. Then the costly flows.
4. **Counts**: the exact table from `check-report.mjs <output folder> --counts`. Do not type it yourself.
5. **Critical and high findings**, with a link and the task.
6. **Measured baseline**: a table with the value and the command.
7. **Not checked**: areas, tools, environments, stacks without a checklist, and commands that failed. Never leave it empty.
8. **Refuted** and **Already decided**: each candidate that a skeptic refuted, or that a confirmed decision accepts, with the reason in one line.
9. The severity scale, and the rules: change a status when the fix merges, do not delete findings.

## `DECISIONS.md`

Only questions that the owner must answer: business rules, accepted risks, money, vendors, and the removal of features. For each: the question, the options, your recommendation, and what waits for it.

## `PLAN.md`

- Phases in this order when they apply: urgent (fixed dates and active loss), safety net (tests, checks, monitoring), security and correctness, reliability, upgrades, architecture.
- A table with the task, the title, the findings, the size (S: up to half a day, M: 1 to 2 days, L: 3 to 5 days, XL: more), what it depends on, and the status.
- For each task a section `### T-xxx` with the steps and a line **Done when** that can be checked.
- One task is one change that can be reviewed. Small findings with the same files can share a task.
- Each open finding has a task. Each task has a finding or a decision.
