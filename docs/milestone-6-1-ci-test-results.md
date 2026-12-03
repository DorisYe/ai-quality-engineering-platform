# M6.1 — CI Test Results Integration

## Goal

Extend the existing QA Portal to show cloud CI execution information while keeping local execution history and M4 bug-review/evidence functionality unchanged. QA Portal is **not** a DevOps dashboard; only Playwright test execution status and links to evidence are relevant.

## Implementation stage A — CI history and execution states (IMPLEMENTED, UNVERIFIED)

- Branch: `feature/m6-1-ci-test-results` (from accepted `main`).
- Server-side GitHub Actions read-only adapter: `portal/ci-runs.js`.
- `GET /api/ci/runs`: recent 20 workflow runs; metadata, status, branch, short SHA and GitHub run URL.
- `GET /api/ci/runs/:id`: read GitHub job steps and determine whether Playwright **passed**, **failed**, is **running**, or was **not run** due to an earlier pipeline failure.
- Portal Execution History adds an independent **GitHub Actions · CI Runs** section and manual Refresh. Local execution history is untouched.
- Public repository: no token required for CI history API reads (subject to unauthenticated GitHub API rate limits). For private repositories or higher rate limits, a read-only `GITHUB_TOKEN` may be used **only by the Portal backend**. Token must not be hardcoded, uploaded to Git, or entered into the browser.

## Configuration (Windows PowerShell)

For the **public** repository, you do not need to create a token. From the project root:

```powershell
git fetch origin
git switch --track origin/feature/m6-1-ci-test-results
npm.cmd install
npm.cmd run check:static
npm.cmd run test:unit-integration
npm.cmd run test:core

# No token is needed for public repository access.
npm.cmd run portal
```

Open `http://127.0.0.1:3200`, scroll to Execution History > GitHub Actions · CI Runs.

If tracking the branch already, use `git switch feature/m6-1-ci-test-results` and `git pull`. Run Playwright tests with port 3100 free.

## Acceptance stage A

- [ ] Local `check:static` PASS.
- [ ] Local `test:unit-integration` PASS; new `ci-runs.test.cjs` included.
- [ ] Local `test:core` PASS, TC-001–TC-005.
- [ ] New branch's GitHub Actions three quality gates PASS.
- [ ] With no token and repository public, CI section loads GitHub Actions history and Local Runs continues working.
- [ ] CI section lists correct GitHub run number, branch, trigger and status; rate-limit/API errors are safe and understandable.
- [ ] Select an actual green CI run: Playwright PASSED appears.
- [ ] Select an earlier static-check negative failure: Playwright NOT RUN appears, with failed prerequisite named.
- [ ] GitHub Run / Artifacts link opens correct private run (may require browser GitHub login).
- [ ] Existing local Run History, HTML report, Bug Draft and Human Review still work.

## Stage B — per-Test Case results (NEXT, NOT YET IMPLEMENTED)

The GitHub Actions REST run/job API does **not** return the individual Playwright case outcomes. Current M5 workflow uploads only HTML report/evidence, so **stage A must not invent TC-001–TC-005 Pass/Fail counts** from the workflow status. Stage B will output a structured Playwright JSON report and expose authenticated, server-side artifact parsing for per-test status and failure details. Review privacy/retention; existing artifacts have 7-day retention. Keep simple *Tests Not Run* when the pipeline aborts before Playwright.

## Roadmap

M6.2 Manual GitHub Actions execution; M6.3 Recurring Schedule; M6.4 One-Time Schedule. M7 Release Quality Dashboard remains separate.

**Status: IN PROGRESS — stage A code committed but acceptance pending.**
