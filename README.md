# project-audit

A Claude Code plugin that audits a project: a frontend, a mobile app, a backend, infrastructure, or all of them together. It covers architecture, correctness, security, privacy, AI features, data, reliability, performance, usability, delivery, cost, and outdated or vulnerable versions.

It finds the stack by itself. These technologies have their own checklist:

| Part | Technologies |
| :--- | :--- |
| Frontend | React with TypeScript, Vue and Nuxt, Angular, Svelte and SvelteKit |
| Mobile, native | iOS (Swift, SwiftUI, UIKit), Android (Kotlin, Java, Compose, Views) |
| Mobile, cross-platform | React Native and Expo, Flutter, Kotlin Multiplatform, Ionic with Capacitor or Cordova |
| Backend | .NET, Go, Node.js with TypeScript (Express, Koa, Fastify, NestJS, Hono, tRPC, GraphQL, Next.js, Nuxt), Python (Django, FastAPI, Flask) |
| Data stores and queues | PostgreSQL, MySQL and MariaDB, MongoDB, Redis and Valkey, Kafka, RabbitMQ, SQS |
| Infrastructure | Terraform on AWS |
| Containers and pipelines | Docker and Compose, Kubernetes with Helm or Kustomize, GitHub Actions |

Other technologies get the area checklists and their official documentation.

Each finding has evidence, and a second agent tries to refute each critical, high, and medium finding. The run changes no product code: it writes only its own documents in `audit/`.

## Install

### For you, in all projects

```bash
claude plugin marketplace add tony-science/project-audit
```

```bash
claude plugin install project-audit@project-audit
```

This is enough for most people. The command is then available in each project.

### For one project and its team

Run this in the folder of the project:

```bash
claude plugin marketplace add tony-science/project-audit --scope project
```

```bash
claude plugin install project-audit@project-audit --scope project
```

This writes to `.claude/settings.json` of the project. Commit that file, and your team gets the plugin too. If the repository is private, each person needs access to it with their own Git sign-in.

### Update

```bash
claude plugin marketplace update project-audit
```

```bash
claude plugin update project-audit@project-audit
```

Then start a new session. Users get a change only when `version` in `.claude-plugin/plugin.json` is higher than before.

### From a local copy, to change the plugin

Use the path of the folder in place of `tony-science/project-audit`. A local copy is read in place, so a new session or `/reload-plugins` is enough after a change.

You need Git and Node.js 20.11 or later. These tools are optional, and the audit uses them when they are installed: `osv-scanner`, `gitleaks`, `semgrep`, `trivy`, `tflint`, `hadolint`, `actionlint`, `zizmor`, `kubeconform`, `govulncheck`, `pip-audit`. The build and tests of a mobile app need its own tools: Xcode on macOS, the Android SDK, or Flutter. Without them, the audit reads the code and lists the rest under "Not checked". Docker helps when the tests of a backend start their own database.

## Run

Open Claude Code in the project and type one of these. Only you can start the skill, because a run is long and costs tokens.

| Command | What it does |
| :--- | :--- |
| `/project-audit:run` | Looks at the project, suggests which audits to run, asks for the mode, and waits for your choice. **Start here if you are not sure** |
| `/project-audit:run frontend` | Only this frontend |
| `/project-audit:run frontend ../api` | The frontend, and its connection with the API. **Recommended**: the most expensive defects are often between the two |
| `/project-audit:run mobile` | Only this mobile app, native or cross-platform |
| `/project-audit:run mobile ../api` | The mobile app, and its connection with the API |
| `/project-audit:run backend` | Only this backend |
| `/project-audit:run infrastructure` | Only the infrastructure code |
| `/project-audit:run backend thorough` | The same audit with 3 independent reviews of the code, then the findings are merged. It uses many more tokens. See [One review or three](#one-review-or-three) |
| `/project-audit:run flow "create an order"` | Only this flow, from the first input to the stored result. See [A smaller audit](#a-smaller-audit) |
| `/project-audit:run changes` | Only the code that changed since the last audit, and what depends on it |
| `/project-audit:run changes since main` | Only the changes of this branch. You can also name a tag or a commit |
| `/project-audit:run report` | Makes the files to share again from an audit that exists, for example after you changed a status. Add `pdf` for a PDF. For a smaller audit, add the name of its folder |
| `/project-audit:run ai-setup` | The rules, skills, hooks, and permissions for coding assistants, see [AI tool setup](#ai-tool-setup) |
| `/project-audit:run all ../api ../platform` | The current project, the 2 others, and what lies between them. The report is in the current project |

You can add a goal in your own words, with or without a type. Say what worries you, where to look harder, or what you must decide:

```text
/project-audit:run backend we launch in March, I worry about refunds
```

The audit turns the goal into questions, looks harder there, and answers them at the top of the report. It still reports the other defects that it finds.

Commit your work first. The audit reads the last commit, not your open changes.

Without a window, for example in a script, name the scope. Without one, the run only prints its suggestion and ends:

```bash
CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0 claude -p "/project-audit:run backend" --permission-mode auto --output-format json < /dev/null
```

This is a `standard` run. For the other mode, write `thorough` in the command: `"/project-audit:run backend thorough"`.

The variable is necessary. Without it, `claude -p` stops the agents 10 minutes after the last answer, and the audit is not complete.

### One review or three

| Mode | What it does | Reviewers |
| :--- | :--- | :--- |
| `standard` (default) | One review of the code | 2 to 8 |
| `thorough` | 3 independent reviews of the code, then the findings are merged. No set of reviewers knows about the others | 6 to 24 |

Two reviews of the same code do not always find the same defects. `thorough` is made to miss fewer of them. Only the review is repeated: the copy, the measurements, and the report are made once. Other agents then try to refute the critical, high, and medium findings, as in `standard`. A finding from only one set stays if they cannot refute it. The report says how many sets found each one.

**`thorough` starts about 3 times as many reviewers, so expect much higher token use.** Use it when a missed defect is expensive: money, health data, or safety. For other projects, start with `standard`.

**`thorough` found more in a larger project, and nothing more in a very small one.** One audit of a Go API with about 12,800 lines gave these numbers:

| | 3 reviews together | One review, on average |
| :--- | ---: | ---: |
| Medium findings | 11 | 9.3 |
| All findings of the reviewers | 38 | 25.7 |

No review found a critical or high defect there. The estimated cost was $47.86. One review of the same code would cost about $22: this is an estimate, not a measurement. In a sample with about 300 lines, both modes found all 8 planted defects, for $4.54 and $8.92.

This is one real project and one run, so your numbers can differ.

Write `thorough` directly after the scope, before your goal. Without a scope, the audit asks for the mode together with the other questions. With a scope and without `thorough`, the run is `standard` and does not ask.

### A smaller audit

A full audit of a large project takes long. Use a smaller one between two full audits:

| Audit | Use it when |
| :--- | :--- |
| `flow "<name>"` | One flow worries you, or you just built it |
| `changes` | A full audit exists, and you want to check the work after it |
| `changes since <commit, tag, or branch>` | You want to check one branch or one release |

**It is not a full audit**, and its report says so on the first page. It checks nothing outside of its part: a project with a good small audit can still have a critical defect. Start with a full audit when there is none.

The result goes to its own folder, `audit/flow-<name>/` or `audit/changes-<date>-<commit>/`, with the same files as a full audit. The files of the full audit do not change. For `changes`, `DETAILS.md` also says which old findings in the changed code are fixed. The next full audit takes over the findings that are still open.

`changes` without a start needs a full audit. A smaller `changes` audit moves the start forward, so the next one checks only newer work.

## Result

| File in `audit/` | Content |
| :--- | :--- |
| **`REPORT.md`** | **The file to share with your team or the person who is responsible.** It stands alone, with a list of contents |
| `SUMMARY.md` | A short version without places in the code, for people outside of the team |
| `README.md` | The first page: the overall risk, the answer to your goal, the result of each area, the largest risks, what to do first and what happens without it, the total effort, your decisions, numbers, and improvements |
| `FINDINGS.md` | All findings: `SEC-01`, `COR-01`, and so on. A long list has one file for each prefix |
| `DECISIONS.md` | Questions that only the owner can answer: `D-01` |
| `PLAN.md` | Phases and tasks: `T-100`. Each has a size, the time for one person, and the time for one coding agent |
| `DETAILS.md` | The areas that were checked, measurements, all that was not checked, and what was refuted |

`REPORT.md` has the same structure each time:

1. **Result**: the overall risk, the answer to your goal, and a result for each area
2. **Risks and next steps**: what can happen, what to do first, the time, and your decisions
3. **List of findings**: one table with severity and score
4. **Findings in detail**, for each area
5. **Plan**
6. **Decisions**
7. **Scope and scores**: what was checked, what was not, and what the scores mean

Each finding is critical, high, medium, or low. Security findings also have the public standards: a **CVSS 3.1** score from 0 to 10 and a **CWE** type. A known vulnerability in a package has its **CVE** ID. CVSS is only for security, so other findings have no number.

A script makes `REPORT.md` and `SUMMARY.md` from the other files. Change the other files, not these two. Both describe open problems, so read them before you share them. The PDF needs Chrome, Chromium, or Edge.

The text is short on purpose. It follows the main ideas of ASD-STE100 (Simplified Technical English), and a script checks the length of the first page, of each finding, and of the sentences in them.

The copy of the code, the measurements, and the proof tests are in `~/.cache/project-audit/`. The audit deletes nothing there. Delete old folders by hand.

## Re-audit

Use the same command again. If `audit/PLAN.md` exists, the run is a re-audit. It reviews the code first without the old findings. Then it checks each old finding in the code of today and writes `COMPARISON.md`: closed, still open, and new. If the two audits had different modes, it says so, because a difference can come from the mode.

Keep the status of findings and decisions up to date between audits. A decision with the status `Confirmed` is respected.

## Privacy

The area **Privacy** compares what the product does with personal data with what it promises: which data it collects, which other companies get it, if a "no" has an effect, how long data stays, and if "delete my account" removes everything. For a mobile app, it also compares the declarations for the stores with the code.

The report has a table of all personal data that the audit found: where it is stored, who else gets it, how long it stays, and if it is deleted with the account. The audit gives facts and risks from the code. **It is not a legal opinion**, and it does not say if you follow a law such as the GDPR.

## AI features

If the product calls a language model, the area **AI features** checks what the code permits when the model does the wrong thing: instructions in foreign text, tools with too many rights, rules that are only in the prompt, answers that are used without a check, private data for the provider, and cost without a limit.

It also looks for a waste of tokens: the same work done again, a cache that never helps, inputs that are too large, and jobs that could use a cheaper way. The report has a table with each call of a model and its way to save. Without your real numbers of use, an amount is an estimate. For the examples that test a prompt (evals), it checks if they test the real prompt and if they can fail.

It does not judge the quality of the answers, and it never calls the provider.

## AI tool setup

```text
/project-audit:run ai-setup
```

This small audit does not check your product. It checks the files that tell a coding assistant how to work in your repository: rules (`CLAUDE.md`, `AGENTS.md`), skills, hooks, permissions, servers for tools, and pipelines that start an assistant. It looks for guards that do not block, rights that are too wide, commands that a stranger can start, secrets, rules that are wrong or disagree, and long texts that cost tokens in each session. The report is in `audit/ai-setup/`.

It is not part of `all`. Claude Code has its own checklist. For other tools, the audit uses their documentation. It cannot see the settings of each person or of your company.

## Safety

- Reviewers work on a copy of the committed files. `.env` files, private keys, Terraform state, saved plans, and `tfvars` files are not in the copy.
- No live system, cloud account, or real database is contacted. Public package names and versions go to registries, advisory sources, and endoflife.date.
- Versions and support dates come from these sources, never from the memory of the model. No answer means "not checked".
- At the end, a script proves that the repositories are unchanged outside of the audit documents.
- These limits are instructions and a copy, not a sandbox. The audit runs the tests and the build of the project on your computer. Use it only on code that you trust.

## Add a checklist

You do not have to register a stack. A project with an unknown stack gets the area checklists and the official documentation. A stack file adds the known traps of one technology.

- **New stack**: add one file, `skills/run/checklists/stacks/<name>.md`. The first lines say when it applies:

  ```markdown
  ---
  detect: Cargo.toml
  ---
  ```

- **New area**: add one file, `skills/run/checklists/areas/<name>.md`, with `prefix` (2 to 5 capital letters), `label` (the full name for the report), and `scopes`. Then name the area in step 4 of `skills/run/SKILL.md`, so that a reviewer gets it.

Write questions that can be answered from the code. Write no version numbers: they become old.

## Work on the plugin

```bash
npm test
```

```bash
npm run validate
```

### Measure the checklists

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

| Path | Content |
| :--- | :--- |
| `evals/` | Sample projects, their answers, and the score |
| `skills/run/SKILL.md` | The steps of the audit |
| `skills/run/reference/` | Measurements, evidence and severity, report format, writing rules, re-audit, small audit |
| `skills/run/checklists/` | Questions for each area and stack |
| `skills/run/scripts/` | The safe copy, the changes since an audit, the support dates, the check of the report, the files to share |
| `agents/` | The reviewer and the skeptic |

## Time and cost

Measured on 2026-12-26 and 2026-12-27 with Claude Opus 5.6, at list prices. The mode is `standard` if the table names no other:

| Run | Time | Cost |
| :--- | ---: | ---: |
| Sample service with 30 lines, first audit | 11 minutes | $2.28 |
| The same service, re-audit | 14 minutes | $3.89 |
| Sample `node-bookings` with about 300 lines: 2 reviewers, 2 skeptics | 15 minutes | $4.54 |
| The same sample, `thorough`: 6 reviewers, 2 skeptics | 16 minutes | $8.92 |
| Sample `go-orders` with about 400 lines | 13 minutes | $4.24 |
| The same sample, `flow "create an order"`: 1 reviewer, 1 skeptic | 11 minutes | $2.65 |
| The same sample, `changes` with 2 changed files | 7 minutes | $2.27 |
| Sample `deploy-tickets`: a container file, manifests, and 5 pipelines | 15 minutes | $4.46 |
| Go API with about 12,800 lines, `thorough`: 12 reviewers, 3 skeptics | 40 minutes | $47.86 |
| Frontend with 44,000 lines and its API: 6 reviewers, 4 skeptics | 45 minutes | $41.74 |
