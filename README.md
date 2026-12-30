<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
  <img src="assets/logo-light.svg" alt="A clipboard with a pulse line" width="130">
</picture>

# codebase-checkup

A full audit of your codebase, with evidence

[![License: MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)
[![Plugin for Claude Code](https://img.shields.io/badge/Plugin_for-Claude_Code-D97757)](https://code.claude.com/docs/en/discover-plugins)

</div>

A plugin for [Claude Code](https://code.claude.com/docs/en/overview) that audits a project: a frontend, a mobile app, a backend, infrastructure, or all of them together. You get one report with the defects, the evidence for each one, and a plan to fix them.

- **It covers** architecture, correctness, security, cryptography, privacy, AI features, data, reliability, performance, usability, delivery, cost, and outdated or vulnerable versions.
- **It can also check** the [readiness for PCI DSS, HIPAA, or GDPR](#compliance-readiness), the [secrets in the git history](#secrets-in-git), and the [setup for coding assistants](#ai-tool-setup).
- **It proves what it reports.** Each finding has evidence, and a second agent tries to refute each critical, high, and medium finding.
- **It changes no product code.** It writes only its own documents, in the folder `audit/` of your project.

**[See an example report](examples/report.md)** of a small booking service with planted defects.

## Quick start

You need:

- [Claude Code](https://code.claude.com/docs/en/setup), with a paid Claude plan or a Claude Console account. The free Claude plan does not include Claude Code.
- Git, and Node.js 20.11 or later.
- A project with at least one commit. The audit reads the last commit, not your open changes.

**1. Install the plugin.** Run these 2 commands in a terminal. You do not have to clone this repository.

```bash
claude plugin marketplace add ahrsmnk/codebase-checkup
```

```bash
claude plugin install codebase-checkup@codebase-checkup
```

A marketplace is a list of plugins in a Git repository. The first command adds the list of this repository to your Claude Code. The second one installs the plugin from it.

**2. Open Claude Code** in the folder of your project:

```bash
claude
```

**3. Type this command:**

```text
/codebase-checkup
```

It looks at your project, suggests which audits to run, and waits for your choice. Then read `audit/REPORT.pdf`, or `audit/REPORT.md` with the same content.

An audit starts only when you type this command. Claude never starts one by itself, also not when you write "audit my project" in a chat. If another skill has the same name, use the long form: `/codebase-checkup:codebase-checkup`.

> **An audit uses many tokens.** The full audits that were measured took about 10 to 45 minutes and cost from $2 to $48 at list prices. The size of the project makes the difference. With a Claude plan, an audit counts toward your usage limits. See [Time and cost](#time-and-cost), or start with [a smaller audit](#a-smaller-audit).

> **Use it only on code that you trust.** The audit runs the tests and the build of the project on your computer. See [Safety](#safety).

## Example

This is a part of the [example report](examples/report.md):

| ID | Finding | Area | Severity | CVSS |
| :--- | :--- | :--- | :--- | :--- |
| SEC-02 | Anybody can cancel each booking with a false refund message | Security | Critical | 8.2 |
| SEC-03 | A guest can change the dates, room, price, and status of a booking | Security | High | 7.1 |
| COR-02 | A stay over the change to summer time costs 1 night less | Correctness | High | n/a |

And this is one finding, without its table:

> #### SEC-03: A guest can change the dates, room, price, and status of a booking
>
> **What happens**: In the test, a guest paid 180.00 for 2 nights and changed the booking to 29 nights in another room, worth 8700.00. A guest can also set a refunded booking back to `confirmed`. The guest needs an own booking.
>
> **Where and why**: `src/app.ts:22` uses `z.looseObject`, which keeps unknown fields. `src/app.ts:65` merges them into the record. `src/store.ts:77-79` writes all 8 columns. `README.md:8` permits only the note and the number of people. No check for free nights runs.
>
> **How to fix it**: Use `z.strictObject` for the change. Write only `people` and `note` in the SQL statement.

## Supported technologies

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

## Run

Open Claude Code in the project and type one of these. Only you can start the skill, because a run is long and costs tokens.

| Command | What it does |
| :--- | :--- |
| `/codebase-checkup` | Looks at the project, suggests which audits to run, asks for the mode and for a compliance check, and waits for your choice. **Start here if you are not sure** |
| `/codebase-checkup frontend` | Only this frontend |
| `/codebase-checkup frontend ../api` | The frontend, and its connection with the API. **Recommended**: the most expensive defects are often between the two |
| `/codebase-checkup mobile` | Only this mobile app, native or cross-platform |
| `/codebase-checkup mobile ../api` | The mobile app, and its connection with the API |
| `/codebase-checkup backend` | Only this backend |
| `/codebase-checkup infrastructure` | Only the infrastructure code |
| `/codebase-checkup backend thorough` | The same audit with 3 independent reviews of the code, then the findings are merged. It uses many more tokens. See [One review or three](#one-review-or-three) |
| `/codebase-checkup flow "create an order"` | Only this flow, from the first input to the stored result. See [A smaller audit](#a-smaller-audit) |
| `/codebase-checkup changes` | Only the code that changed since the last audit, and what depends on it |
| `/codebase-checkup changes since main` | Only the changes of this branch. You can also name a tag or a commit |
| `/codebase-checkup report` | Makes the files to share again from an audit that exists, for example after you changed a status, or when the PDF is missing. Add `without pdf` for Markdown only. For a smaller audit, add the name of its folder |
| `/codebase-checkup ai-setup` | The rules, skills, hooks, and permissions for coding assistants, see [AI tool setup](#ai-tool-setup) |
| `/codebase-checkup secrets` | Passwords, keys, and tokens in the full git history, see [Secrets in git](#secrets-in-git) |
| `/codebase-checkup compliance hipaa` | How ready the code is for PCI DSS, HIPAA, or GDPR, and where the gaps are, see [Compliance readiness](#compliance-readiness) |
| `/codebase-checkup backend compliance pci-dss` | The audit of the backend, and the readiness for a standard |
| `/codebase-checkup all ../api ../platform` | The current project, the 2 others, and what lies between them. The report is in the current project |

You can also start in a folder that holds several repositories, see [Several repositories](#several-repositories).

You can add a goal in your own words, with or without a type. Say what worries you, where to look harder, or what you must decide:

```text
/codebase-checkup backend we launch in March, I worry about refunds
```

The audit turns the goal into questions, looks harder there, and answers them at the top of the report. It still reports the other defects that it finds.

Commit your work first. The audit reads the last commit, not your open changes.

Without a window, for example in a script, name the scope. Without one, the run only prints its suggestion and ends:

```bash
CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0 claude -p "/codebase-checkup backend" --permission-mode auto --output-format json < /dev/null
```

This is a `standard` run. For the other mode, write `thorough` in the command: `"/codebase-checkup backend thorough"`.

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

### Several repositories

For a product with a repository for each service, start Claude Code in the folder that holds them:

```text
~/work/shop
├── orders      (repository)
├── payments    (repository)
└── website     (repository)
```

`/codebase-checkup` finds the repositories up to 2 levels below, and suggests which ones to audit together. `/codebase-checkup all` audits them as one product, with the calls and messages between them. To take only some, name them: `/codebase-checkup backend ./orders ./payments`.

- One audit starts at most 8 reviewers in `standard`, also for many repositories. For repositories that do not belong together, run one audit for each. With more than 8, the audit asks which ones to take.
- The report is in `audit/` in the folder that holds them. This folder is usually not in git, so keep the report yourself.
- `changes` and `ai-setup` work for one repository at a time.

## Result

| File in `audit/` | Content |
| :--- | :--- |
| **`REPORT.md`** | **The file to share with your team or the person who is responsible.** It stands alone, with a list of contents |
| `SUMMARY.md` | A short version without places in the code, for people outside of the team |
| `REPORT.pdf`, `SUMMARY.pdf` | The same two files as PDF |
| `README.md` | The first page: the overall risk, the answer to your goal, the result of each area, the largest risks, what to do first and what happens without it, the total effort, your decisions, numbers, and improvements |
| `FINDINGS.md` | All findings: `SEC-01`, `COR-01`, and so on. A long list has one file for each prefix |
| `DECISIONS.md` | Questions that only the owner can answer: `D-01` |
| `PLAN.md` | Phases and tasks: `T-100`. Each has a size, the time for one person, and the time for one coding agent |
| `COMPLIANCE.md` | Only when you chose a standard: each requirement with its status, and the questions for you |
| `DETAILS.md` | The areas that were checked, measurements, all that was not checked, what was refuted, and the tables of personal data, cryptography, and model calls |
| `COMPARISON.md` | Only after a [re-audit](#re-audit): what is closed, still open, and new |

`REPORT.md` has the same structure each time:

1. **Result**: the overall risk, the answer to your goal, and a result for each area
2. **Risks and next steps**: what can happen, what to do first, the time, and your decisions
3. **List of findings**: one table with severity and score
4. **Findings in detail**, for each area
5. **Plan**
6. **Decisions**
7. **Scope and scores**: what was checked, what was not, and what the scores mean
8. **Compliance readiness**, only when you chose a standard

Each finding is critical, high, medium, or low. Findings of security and cryptography also have the public standards: a **CVSS 3.1** score from 0 to 10 and a **CWE** type. A known vulnerability in a package has its **CVE** ID. CVSS is only for security, so other findings have no number, and also not the ones about quantum computers.

A script makes `REPORT.md` and `SUMMARY.md` from the other files. Change the other files, not these two or their PDF files. Both describe open problems, so read them before you share them.

The PDF needs a browser that is built on Chromium. The script tries Chrome, Edge, Chromium, Brave, Vivaldi, and Opera (Opera not on Windows), one after the other, until one works. If none works, the audit says so and why, and the Markdown files are still complete. Then install one of them, or set `CHROME_PATH` to the program file of another one, and run `/codebase-checkup report`. This does not repeat the audit.

The text is short on purpose. It follows the main ideas of ASD-STE100 (Simplified Technical English), and a script checks the length of the first page, of each finding, and of the sentences in them.

The copy of the code, the measurements, and the proof tests are in `~/.cache/codebase-checkup/`. The audit deletes nothing there. Delete old folders by hand.

## Memory

The reviewers themselves use little memory, but each one can start a build or a test run of your project. Before the audit starts them, a script reads the free memory and the number of processor cores (macOS, Linux, Windows). It decides how many agents run at the same time, from 1 to 8. The others wait, so a computer with less free memory gets the same audit, but slower.

- The script keeps 20% of the memory free, at least 4 GB, and counts 4 GB for each agent. These numbers are estimates: a very large build can need more.
- Each agent runs one build or test at a time, with a limit on its workers, and must stop what it started.
- To use fewer agents, say so in the command: `/codebase-checkup backend at most 2 agents at the same time`.
- Close other programs before a large audit. More free memory means more agents at the same time.

These rules are instructions for the agents, and not a hard limit of the system.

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

These runs are older than the area [Cryptography](#cryptography) and the check of [compliance readiness](#compliance-readiness). No audit with one of them was measured yet. A compliance check adds at least 1 reviewer to an audit, so expect a higher cost.

## Safety

- Reviewers work on a copy of the committed files. `.env` files, private keys, Terraform state, saved plans, and `tfvars` files are not in the copy.
- No live system, cloud account, or real database is contacted. Public package names and versions go to registries, advisory sources, and endoflife.date. The agents also read public documentation, for example the official pages about a standard.
- Versions and support dates come from these sources, never from the memory of the model. No answer means "not checked".
- At the end, a script proves that the repositories are unchanged outside of the audit documents.
- These limits are instructions and a copy, not a sandbox. The audit runs the tests and the build of the project on your computer. Use it only on code that you trust.

## Re-audit

Use the same command again. If `audit/PLAN.md` exists, the run is a re-audit. It reviews the code first without the old findings. Then it checks each old finding in the code of today and writes `COMPARISON.md`: closed, still open, and new. If the two audits had different modes, it says so, because a difference can come from the mode.

Keep the status of findings and decisions up to date between audits. A decision with the status `Confirmed` is respected.

If you checked a standard before, name it again in the command. `COMPARISON.md` then also shows each requirement with a different status. Without the name, the readiness is not checked again.

## Security

The area **Security** checks who can sign in, what each person can reach, and what happens with input from outside. For each finding, it names the attacker, the input, and what the attacker gets.

Before the review, the audit makes a list of the places with a risky pattern, in each language of your product. A reviewer answers each place:

- passwords with a fast hash, and tokens or codes from a random generator that is not secure
- own code that escapes text, and text that becomes HTML
- checks of a host or a URL that a similar address can pass
- regular expressions that a long text can make slow
- protections that are turned off, for example the check of certificates

Encryption, keys, and signatures are in the area [Cryptography](#cryptography). Passwords and keys that somebody committed are in [Secrets in git](#secrets-in-git).

## Privacy

The area **Privacy** compares what the product does with personal data with what it promises: which data it collects, which other companies get it, if a "no" has an effect, how long data stays, and if "delete my account" removes everything. For a mobile app, it also compares the declarations for the stores with the code.

The report has a table of all personal data that the audit found: where it is stored, who else gets it, how long it stays, and if it is deleted with the account. The audit gives facts and risks from the code. **It is not a legal opinion**, and it does not say if you follow a law such as the GDPR. To see the gaps for the GDPR, use [Compliance readiness](#compliance-readiness).

## Cryptography

The area **Cryptography** lists what your project uses to encrypt, sign, and connect: the algorithm, the key size, the place in the code, and how long the data must stay secret. It answers 2 questions:

- **What is weak today?** For example a repeated nonce, encryption that does not notice a change, a short key, or a key that nobody can replace. These are normal findings with a score.
- **What must change for quantum computers?** RSA and elliptic curves will break when a large quantum computer exists, and somebody can record data today to read it later. These findings are medium or low, because no computer can do it today. The plan starts with connections, then stored data with a long life, then signatures. AES and SHA-256 can stay.

The report has a table with each use. The audit sends no request to your servers, so settings of a CDN, a load balancer, or a certificate that are not in the code are under "Not checked", with the way to look.

## AI features

If the product calls a language model, the area **AI features** checks what the code permits when the model does the wrong thing: instructions in foreign text, tools with too many rights, rules that are only in the prompt, answers that are used without a check, private data for the provider, and cost without a limit.

It also looks for a waste of tokens: the same work done again, a cache that never helps, inputs that are too large, and jobs that could use a cheaper way. The report has a table with each call of a model and its way to save. Without your real numbers of use, an amount is an estimate. For the examples that test a prompt (evals), it checks if they test the real prompt and if they can fail.

It does not judge the quality of the answers, and it never calls the provider.

## AI tool setup

```text
/codebase-checkup ai-setup
```

This small audit does not check your product. It checks the files that tell a coding assistant how to work in your repository: rules (`CLAUDE.md`, `AGENTS.md`), skills, hooks, permissions, servers for tools, and pipelines that start an assistant. It looks for guards that do not block, rights that are too wide, commands that a stranger can start, secrets, rules that are wrong or disagree, and long texts that cost tokens in each session. The report is in `audit/ai-setup/`.

It is not part of `all`. Claude Code has its own checklist. For other tools, the audit uses their documentation. It cannot see the settings of each person or of your company.

## Compliance readiness

```text
/codebase-checkup compliance pci-dss hipaa gdpr
```

This checks how ready your code is for a standard or a law, and where the gaps are. **It never says that you are compliant**, because a large part of each standard is about people, contracts, and hosting, and code does not show them.

| Name | Standard | Edition |
| :--- | :--- | :--- |
| `pci-dss` | PCI DSS, for card payments | 4.0.1 |
| `hipaa` | HIPAA, for health data in the USA | 45 CFR Part 164, the rules of today |
| `gdpr` | GDPR, for personal data in the European Union | Regulation (EU) 2016/679, the rules of today |

Name one or more. Without a name, the audit says what it saw in the code, and asks which ones to check. `/codebase-checkup` without a type always asks if you want this check too. Next to a type, it is added to that audit: `/codebase-checkup backend compliance pci-dss`. It cannot be a part of `flow`, `changes`, `ai-setup`, or `secrets`.

Each requirement gets one of these:

- **Gap found**, with the finding, its fix, and its task
- **Evidence found**, with the place in the code. A second agent tries to refute it
- **Cannot tell from code**, with the place where you can look
- **Does not apply**, with the reason

The report gives one result for each standard (large gaps, gaps to close, or no gap found in the code), and a list of questions that only you can answer. The checklists have the requirements that code can show, not the full text of a standard. PCI DSS has more requirements for service providers and card issuers, which are not in the list. An assessor or a lawyer decides about the rest.

The report of the check alone is in `audit/compliance/`. Added to another audit, it is the file `COMPLIANCE.md` in `audit/`, and a part of `REPORT.md`.

## Secrets in git

```text
/codebase-checkup secrets
```

This small audit looks for passwords, keys, and tokens in **all commits**, branches, and tags, not only in the files of today. A deleted file stays in the history. In a folder with several repositories, it searches all of them. It starts no reviewers. The report is in `audit/secrets/`.

It needs [`gitleaks`](https://github.com/gitleaks/gitleaks). If it is not installed, the audit asks before it installs it. A full audit makes the same search when `gitleaks` is there. If not, the report says that the history was not searched.

- The report never has the value of a secret, and the audit never tests if a secret works.
- Old pull requests stay on GitHub, but a clone does not have them. Write `/codebase-checkup secrets with pull requests` to search them too. This downloads them from your git host into the work folder.
- If it finds a real secret, replace it first at the service that made it. To delete it from the history does not help against copies that exist.

## More about the install

### For one project and its team

Run this in the folder of the project:

```bash
claude plugin marketplace add ahrsmnk/codebase-checkup --scope project
```

```bash
claude plugin install codebase-checkup@codebase-checkup --scope project
```

This writes to `.claude/settings.json` of the project. Commit that file, so that your team gets the plugin too.

### Optional tools

The audit uses these tools when they are installed: `gitleaks` (the audit `secrets` needs it), `osv-scanner`, `semgrep`, `trivy`, `tflint`, `hadolint`, `actionlint`, `zizmor`, `kubeconform`, `govulncheck`, `pip-audit`. The build and tests of a mobile app need its own tools: Xcode on macOS, the Android SDK, or Flutter. Without them, the audit reads the code and lists the rest under "Not checked". Docker helps when the tests of a backend start their own database.

### Update

Updates are not automatic. To turn them on, type `/plugin` in Claude Code, open the tab "Marketplaces", select `codebase-checkup`, and turn on auto-update. To update by hand:

```bash
claude plugin marketplace update codebase-checkup
```

```bash
claude plugin update codebase-checkup@codebase-checkup
```

Then start a new session.

### Uninstall

```bash
claude plugin uninstall codebase-checkup@codebase-checkup
```

```bash
claude plugin marketplace remove codebase-checkup
```

The working files of old audits stay in `~/.cache/codebase-checkup/`. Delete them by hand.

## Questions and contributions

Report a problem or an idea in the [issues](https://github.com/ahrsmnk/codebase-checkup/issues). Issues are public: do not paste a report about your own project there.

To add a checklist or change the plugin, read [CONTRIBUTING.md](CONTRIBUTING.md). It also has the scores of the audit on 11 of its 13 sample projects.

## License and author

[MIT](LICENSE). Made by [Tony](https://github.com/ahrsmnk).
