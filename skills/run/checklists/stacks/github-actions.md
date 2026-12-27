---
detect: .github/workflows/*.yml, action.yml
---

# GitHub Actions

First make a table of all workflows: the event, who can start it, the permissions of the token, the secrets, and the runner. The events that a person without write access can start are the entrance of an attacker: `pull_request_target`, `issue_comment`, `issues`, `discussion`, `workflow_run`, and `fork`.

- **Code from outside with rights**: a workflow with secrets or a write token that gets the code of a pull request and then runs it (`head.sha`, `head.ref`, `refs/pull/...`, `gh pr checkout`, `git fetch`, an artifact of another run). An install, a build, a test, or a configuration file is enough to run code. The protection in `actions/checkout` does not cover all events and ways, and an old pinned version does not have it. Look for `allow-unsafe-pr-checkout`.
- **Who can start it**: a command in a comment without a check of the author. A check of the author, but the code can change between the approval and the checkout: use the commit that was approved. A label as approval that stays after a new commit.
- **Text as code**: `${{ }}` in `run:` or in the `script:` of `actions/github-script` with a title, a body, a branch name, a commit message, or an input. Correct is an environment variable, in quotes. The same is true inside composite actions and reusable workflows.
- **Not a defect**: `pull_request` from a fork has a read-only token and no secrets, so it can run that code. `pull_request_target` that never gets or runs code of the pull request is safe. A self-hosted runner changes both.
- **Rights of the token**: no `permissions` block (the default of the repository can be write), `write-all`, or a right for the whole workflow that one job needs. `id-token: write` in a job that runs code from outside.
- **Actions of others**: a tag or a branch in place of the full commit. Is there a lock file for the actions, or something that updates the pins? Docker images and reusable workflows count too.
- **Secrets**: a secret for all workflows that belongs in an environment with approval, `secrets: inherit`, a secret in a command line or an artifact, a long-lived cloud key where OIDC is possible. The trust rule in the cloud must name the repository and the branch or environment.
- **Release**: can a run start a release when the tests failed or were skipped (`needs`, `if: always()`, `continue-on-error`)? Does the release use the same commit and the same image that was tested? Can 2 releases run at the same time (`concurrency`), and can `cancel-in-progress` stop one in the middle? Does the job wait for the result of the deployment, and what happens after a failure?
- **Green without a check**: tests that a `paths` filter leaves out, a pipe that hides an exit code (`shell: bash` sets `pipefail`, the default shell does not), a matrix that leaves out a supported version, a required check that is skipped and counts as good.
- **Cache and artifacts**: a cache that an untrusted run can write and a release reads. Private data in artifacts of a public repository.
- **Runners**: a self-hosted runner for a public repository, or one that keeps files between runs. No `timeout-minutes`.
- **Schedules**: a job that must run each day, and nobody sees when it stops. GitHub turns schedules off in public repositories without activity.
- **Settings outside of the files**: protected branches, required reviews, the default rights of the token, environments, and event policies are not in the repository. Use `Verify`, and say where the owner finds the setting.
- **Commands**: `actionlint` and `zizmor --offline` if they are installed. Do not start a workflow, and do not call the GitHub API with the account of the user.
