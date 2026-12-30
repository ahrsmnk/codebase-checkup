# Measure

Run what fits the stack. Run it in the copy, never in the original project. A number in the report must come from here or from a proof.

## Order

1. **Size**: source files, lines without generated files, the 10 largest source files.
2. **Dependencies**: install from the lock file with install scripts turned off where the package manager can do that. Put package caches and virtual environments in the work folder, not in the project or the system. If the install fails, use the lock file only and say so.
3. **Project checks**: the commands that the project itself has for lint, types, build, and unit tests, with coverage when it exists. Use dummy values for variables that the build needs. Do not run tests that need a live service. Say which ones you left out. For a mobile app, unit tests can use a simulator that already exists on the computer. Do not start the app itself: it contacts its server. Many iOS test targets start the app as their host: run these only when the server address in that build is a dummy. No signing, no upload, no device of the user.
4. **Outdated packages**: the outdated command of the package manager. Count the packages that are 1 or more major versions behind.
5. **Advisories**: the audit command of the package manager. Separate runtime and development packages. If `osv-scanner` is installed, use it too.
6. **Abandoned packages**: for each direct runtime dependency with no recent release, read its last release date and its deprecation text from the registry.
7. **End of life**: the language, the runtime, the framework, the database, and the base images:

   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/check-versions.mjs" nodejs=<version> dotnet=<version> go=<version> python=<version> postgresql=<version>
   ```

   The names are the product names of endoflife.date. It also has, for example, `django`, `nestjs`, `express`, `nextjs`, `react-native`, `ionic`, `kotlin`, `gradle`, `android`, and `ios`. For a product that it does not know (such as Flutter, Swift, Xcode, Expo, FastAPI, or Flask), use the official release page and give its address, or write "not checked". Compare the versions in CI, in container files, in version files, and in the infrastructure code. A difference between them is a finding.
8. **Secrets**: in each full audit, also search the git history of each repository that the audit covers. Read "Search" and "Judge" in `secrets.md`. If `gitleaks` is not installed, do not stop: write on the first page, under "Not checked", that the history was not searched, with the command that installs it.
9. **Static analysis**: only tools that are installed, with telemetry turned off (for `semgrep`: `--metrics=off`). A tool result is a candidate, not a finding.
10. **Infrastructure**: format and lint checks, and a configuration scan on the files. No plan, no refresh, no state, no cloud credentials. No request to a cluster, no push of an image, and no start of a pipeline. For Helm and Kustomize, save the rendered manifests of each environment in `<work folder>/measurements/`, and give them to the reviewers.
11. **Time and change**: from the git log of the original project: the age of the last release tag, commits after it, and the files that change most often.

12. **Complete lists** for the reviewers, in `<work folder>/measurements/lists.md`, with the file and the line of each row. Make them with a search, not from memory:
    - each use of the current date or time in product code (`new Date()`, `getFullYear`, `DateTime.Now`, `UtcNow`, `time.Now()`, `datetime.now`, `timezone.now`, `LocalDate.now`, `System.currentTimeMillis`, `Date()`, `Date.now`, `now()`), without logs and tests;
    - each request of the costly flows, with the permission or role that the server asks for, when the server is in the copy;
    - each form that edits a saved record;
    - each place that calculates an amount, a rate, a fee, or a limit;
    - for `privacy`: each field with personal data in schemas, forms, and requests, and each script, SDK, and outside address that the product sends data to, with the moment when it starts;
    - for `ai`: each call of a model, with the sources of text in its prompt, its tools, the place where the answer goes, and what starts it. Search for the packages and the addresses of the providers. Also the examples that test a prompt, and the numbers of use in the project;
    - each entry point that needs no identity;
    - for `security`: the risky patterns, in each language of the product code. These are the places that hash or compare a password, make a random value, escape or remove characters by hand, check a host, an origin, or a URL, use a regular expression on text from outside, write HTML without the escaping of the framework, or turn off a protection. The names are in the stack files. Leave out tests and generated code. Uses with the same harmless purpose, such as a random color, can be one row with all their places. For a pattern with no place, write the search and "none";
    - for `cryptography`: each use in product code, configuration, and infrastructure code: encryption, signatures, MACs, hashes, keys that the code makes or loads, tokens that are signed, certificates, and settings of TLS (versions, groups, cipher suites). For each, the algorithm, the key size, and the mode, as far as the line shows it. Also the packages for cryptography, with their versions. Search for the names of the algorithms (`aes`, `rsa`, `ecdsa`, `ed25519`, `x25519`, `sha1`, `md5`, `hmac`, `hs256`, `rs256`, `es256`) and for the module of the platform. Leave out tests and generated code. Add 2 facts from official pages, with the address and the date: the current dates when the plan of NIST ends RSA and elliptic curves (start at `https://csrc.nist.gov/projects/post-quantum-cryptography`), and if the installed version of the runtime, the TLS library, and the proxy has a hybrid exchange of keys on by default. If no source answers, write "not checked";
    - for pipelines: each workflow with its events, who can start it, its token rights, its secrets, and its runner;
    - for a mobile app: each permission, each deep link and exported component, each place that stores data on the device, and each SDK of another company.

    Give each list to the reviewer of its area. A reviewer answers each row: a finding, correct, or not checked.

## Rules

- Run one build, type check, lint, or test suite at a time, with the limits of "Heavy commands" in `method.md`. Do not group them in parallel, also not for several apps or packages of one repository. For a tool that starts the tasks of many packages, set its limit to 1: for example `turbo run test --concurrency=1`, `nx run-many -t test --parallel=1`, `pnpm -r --workspace-concurrency=1 test`.
- Finish these commands before the first reviewer starts. Small commands, such as a search or a request to a registry, can run in parallel.
- Write the command, the date, and the result. Save the full output in the work folder.
- A missing tool is not a problem of the project. Do not install tools on the computer. The only exception is `gitleaks`, after the user said yes. List what a missing tool would have checked under "Not checked".
- A command that takes more than 10 minutes: stop it, and say so.
- Say where a reported advisory is used: in the runtime, in the build, or not at all. An advisory in code that is never reached is not a high finding.
