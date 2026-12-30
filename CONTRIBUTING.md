# Contributing

Report a problem or an idea in the [issues](https://github.com/ahrsmnk/codebase-checkup/issues). A pull request is welcome. For a large change, open an issue first. Contributions have the same [MIT license](LICENSE) as the project.

## Use a local copy

Clone the repository, and install the plugin from its folder:

```bash
claude plugin marketplace add ./codebase-checkup
```

```bash
claude plugin install codebase-checkup@codebase-checkup
```

A local copy is read in place, so a new session or `/reload-plugins` is enough after a change. Users of the GitHub version get a change only when `version` in `.claude-plugin/plugin.json` is higher than before.

## Check a change

```bash
npm test
```

```bash
npm run validate
```

## Add a checklist

You do not have to register a stack. A project with an unknown stack gets the area checklists and the official documentation. A stack file adds the known traps of one technology.

- **New stack**: add one file, `skills/codebase-checkup/checklists/stacks/<name>.md`. The first lines say when it applies:

  ```markdown
  ---
  detect: Cargo.toml
  ---
  ```

- **New area**: add one file, `skills/codebase-checkup/checklists/areas/<name>.md`, with `prefix` (2 to 5 capital letters), `label` (the full name for the report), and `scopes`. Then name the area in step 4 of `skills/codebase-checkup/SKILL.md`, so that a reviewer gets it.

- **New standard**: add one file, `skills/codebase-checkup/checklists/standards/<name>.md`, with `label`, `detect`, `edition`, and `checked` (the day when you compared it with the official text). It needs a table under `## Requirements` with the official ID of each requirement that code can show, and a list under `## Questions for the owner`. Write the questions in your own words: the text of many standards is protected. Then add the name to `argument-hint` in `SKILL.md`. The check of the report reads the IDs from this file.

A question that makes sense in most languages belongs in an **area** file, so that each project gets it. A **stack** file has only what is special for that technology: the names of the functions to search for, traps that other languages do not have, and shared risks that cannot happen there.

Write questions that can be answered from the code. Write no version numbers: they become old. Only the header of a standard has its edition.

## Measure the checklists

`evals/samples/` has small projects with 8 or 9 planted defects each, and correct code that looks wrong. Do not use their code. The answers are in `evals/answers/`, and they are not in the copy that the audit gets.

| Sample | Stack |
| :--- | :--- |
| `go-orders` | Go, `net/http`, SQLite |
| `node-bookings` | Node.js, TypeScript, Fastify |
| `python-invoices` | Python, FastAPI, SQLAlchemy |
| `deploy-tickets` | Docker, Kubernetes, GitHub Actions |
| `health-diary` | Privacy: a website and its server in Node.js |
| `event-tickets` | MySQL, MongoDB, Redis, RabbitMQ, with Node.js |
| `support-assistant` | AI features: a chat with tools, and a service that sorts mails |
| `meeting-notes` | AI features: cost, and the examples that test a prompt |
| `parcel-desk` | AI tool setup: rules, skills, hooks, permissions, and a pipeline with an assistant |
| `library-fronts` | Vue, Angular, SvelteKit: 3 websites of a library |
| `clinic-visits` | Compliance readiness: visit notes and card payments, for PCI DSS, HIPAA, and GDPR. It has no score yet |
| `sealed-records` | Cryptography: records that must stay secret for 30 years. It has no score yet |
| `react-native-wallet` | React Native, Expo |

```bash
npm run evaluate -- run go-orders
```

This starts a **real audit that costs money**. A number after the sample, for example `10`, is an optional limit in dollars for each audit. An audit that reaches its limit stops without a score, and its real cost can be a little higher than the limit. After the audit, the command prints the cost, the models that were used, the defects that were found and missed, the false findings, and all other findings. Read the other findings by hand: they can be real. The score compares places and words, so also check a surprising result by hand.

First scores, from 2026-12-26 to 2026-12-28 with Claude Opus 5.6. Each row is one run, so another run can differ:

| Sample | Audit | Found | False | Cost |
| :--- | :--- | ---: | ---: | ---: |
| `go-orders` | full | 8 of 8 | 0 | $4.24 |
| `node-bookings` | full | 8 of 8 | 0 | $4.54 |
| `node-bookings` | full, `thorough` | 8 of 8 | 0 | $8.92 |
| `python-invoices` | full | 8 of 8 | 0 | $4.63 |
| `react-native-wallet` | full | 8 of 8 | 0 | $5.82 |
| `deploy-tickets` | full | 8 of 8 | 0 | $4.46 |
| `health-diary` | full | 8 of 8 | 0 | $4.24 |
| `event-tickets` | full | 8 of 8 | 0 | $6.43 |
| `support-assistant` | full | 8 of 8 | 0 | $4.94 |
| `meeting-notes` | full | 8 of 8 | 0 | $5.25 |
| `parcel-desk` | `ai-setup` | 9 of 9 | 0 | $3.50 |
| `library-fronts` | full | 9 of 9 | 0 | $5.75 |
| `go-orders` | `flow "create an order"` | 3 of 3 | 0 | $2.65 |
| `go-orders` | `changes` | 3 of 3 | 0 | $2.27 |
| `react-native-wallet` | `flow "send money"` | 3 of 3 | 0 | $3.43 |

The samples are small, and their defects are clear. A full score here does not mean that an audit finds each defect of a large project.

All these scores are older than version 2.5.0. They do not include the questions about risky patterns, the area Cryptography, or the check of compliance readiness.

Two audits of the same sample can have different scores. These options show how much:

| Option | What it does |
| :--- | :--- |
| `--runs 3` | Runs the audit 3 times, one after the other. The default is 1 |
| `--thorough` | Runs each audit in the mode `thorough`: 3 independent reviews of the code |
| `--part flow` | Runs a small audit, and scores only the defects in its part. The parts are in the file with the answers. For a part with `before`, the sample gets 2 commits, and the second one brings the defects |

```bash
npm run evaluate -- run go-orders 10 --runs 3 --thorough
```

The limit is **for each audit**: here the largest total is about $30, and the command prints it before it starts. With 2 or more runs, a summary shows the lowest and the highest score, how many runs found each defect, the false findings, and the total cost. If one run fails, the others still count, and the command ends with an error.

To score a report that exists, use `npm run evaluate -- score go-orders <audit folder>`.

A new sample needs a folder in `evals/samples/` and a file with the same name in `evals/answers/`. The README of the sample must say the rules that its defects break, and must not name a defect.

## Folders

| Path | Content |
| :--- | :--- |
| `evals/` | Sample projects, their answers, and the score |
| `skills/codebase-checkup/SKILL.md` | The steps of the audit |
| `skills/codebase-checkup/reference/` | Measurements, evidence and severity, report format, writing rules, re-audit, small audit, AI tool setup, secrets in git, compliance readiness |
| `skills/codebase-checkup/checklists/` | Questions for each area and stack, and the requirements of each standard |
| `skills/codebase-checkup/scripts/` | The safe copy, the number of agents that fit the computer, the secrets in git, the changes since an audit, the support dates, the check of the report, the files to share |
| `agents/` | The reviewer and the skeptic |
