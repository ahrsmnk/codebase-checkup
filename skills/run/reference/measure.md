# Measure

Run what fits the stack. Run it in the copy, never in the original project. A number in the report must come from here or from a proof.

## Order

1. **Size**: source files, lines without generated files, the 10 largest source files.
2. **Dependencies**: install from the lock file with install scripts turned off where the package manager can do that. If the install fails, use the lock file only and say so.
3. **Project checks**: the commands that the project itself has for lint, types, build, and unit tests, with coverage when it exists. Use dummy values for variables that the build needs. Do not run tests that need a live service. Say which ones you left out.
4. **Outdated packages**: the outdated command of the package manager. Count the packages that are 1 or more major versions behind.
5. **Advisories**: the audit command of the package manager. Separate runtime and development packages. If `osv-scanner` is installed, use it too.
6. **Abandoned packages**: for each direct runtime dependency with no recent release, read its last release date and its deprecation text from the registry.
7. **End of life**: the language, the runtime, the framework, the database, and the base images:

   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/check-versions.mjs" nodejs=<version> dotnet=<version> postgresql=<version>
   ```

   The names are the product names of endoflife.date. Compare the versions in CI, in container files, in version files, and in the infrastructure code. A difference between them is a finding.
8. **Secrets**: if `gitleaks` is installed, run it on the original repository with `--redact`, so that it also reads the history. Report the rule, the file, and the commit. Never report the value.
9. **Static analysis**: only tools that are installed, with telemetry turned off (for `semgrep`: `--metrics=off`). A tool result is a candidate, not a finding.
10. **Infrastructure**: format and lint checks, and a configuration scan on the files. No plan, no refresh, no state, no cloud credentials.
11. **Time and change**: from the git log of the original project: the age of the last release tag, commits after it, and the files that change most often.

## Rules

- Write the command, the date, and the result. Save the full output in the work folder.
- A missing tool is not a problem of the project. Do not install tools on the computer. List what a missing tool would have checked under "Not checked".
- A command that takes more than 10 minutes: stop it, and say so.
- Say where a reported advisory is used: in the runtime, in the build, or not at all. An advisory in code that is never reached is not a high finding.
