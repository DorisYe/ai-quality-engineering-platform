# M6.1 — CI Test Results Integration

## Goal

Extend the existing QA Portal to show cloud CI execution information while keeping local execution history and M4 bug-review/evidence functionality unchanged. QA Portal is **not** a DevOps dashboard; only Playwright test execution status and links to evidence are relevant.

## Implementation stage A — CI history and execution states (IMPLEMENTED, PRIMARY PATH VERIFIED)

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

- [ ] Local `check:static` PASS. — **CI-first**
- [ ] Local `test:unit-integration` PASS; new `ci-runs.test.cjs` included. — **CI-first**
- [ ] Local `test:core` PASS, TC-001–TC-005. — **CI-first**
- [x] New branch's GitHub Actions three quality gates PASS.
- [ ] With no token and repository public, CI section loads GitHub Actions history and Local Runs continues working. — **Partial: anonymous history observed; local regression later confirmed**
- [ ] CI section lists correct GitHub run number, branch, trigger and status; rate-limit/API errors are safe and understandable. — **Partial: history visible; individual error cases not manually verified**
- [x] Select an actual green CI run: Playwright PASSED appears.
- [ ] Select an earlier static-check negative failure: Playwright NOT RUN appears, with failed prerequisite named. — **Not verified**
- [ ] GitHub Run / Artifacts link opens the corresponding GitHub run page. — **Not verified**
- [ ] Existing local Run History, HTML report, Bug Draft and Human Review still work. — **Partial: later local history and bug review regression passed; HTML link not separately reconfirmed**

## Stage B — per-Test Case results (IMPLEMENTED, CI ARTIFACT VERIFIED)

GitHub Actions REST workflow/job metadata does **not** provide individual Playwright test case results. The M6.1 workflow now sets `QA_RUN_JSON=ci-results/playwright.json` for Playwright's existing conditional JSON Reporter, and the step `Prepare Playwright CI test case results` runs `scripts/ci-test-summary.js` to create `ci-results/summary.json`. GitHub Actions uploads that small file as artifact `ci-test-case-results`, with 7-day retention, on successful or failed Playwright runs when a report exists.

The QA Portal API `GET /api/ci/runs/:id/test-results` fetches that artifact on demand, enforces strict ZIP/JSON size bounds, and returns only **TC IDs, test titles, pass/fail/flaky/skipped statuses, durations and short failure descriptions**. The Portal shows Total/Passed/Failed and a per-case table. The original HTML report, trace, video and screenshots remain accessible through the GitHub run page.

**Important:** Runs created **before** this change have no `ci-test-case-results` artifact. Display `Structured test results are unavailable or have expired`; do **not** infer five passes from a green CI run. If Static / Unit gates fail before Playwright runs, display `Tests Not Run` without zeroing case counts. Failed Playwright runs should still attempt to upload JSON summaries through `always()`.

### M6.1-B acceptance checklist

- [ ] `npm.cmd run check:static` PASS, including `portal/ci-results.js` and `scripts/ci-test-summary.js`. — **CI-first**
- [ ] `npm.cmd run test:unit-integration` PASS; `tests/ci-test-results.test.cjs` validates status mapping, ZIP decoding and error cases. — **CI-first**
- [ ] `npm.cmd run test:core` PASS (TC-001–TC-005, port 3100 free). — **CI-first**
- [x] GitHub Actions `Core QA CI` on `feature/m6-1-ci-test-results` is green and uploads artifact `ci-test-case-results`.
- [x] In QA Portal CI Execution History, expand the **newest green** branch run; see accurate total and individual TC-001–TC-005 PASS statuses and durations.
- [ ] Expand an older run without `ci-test-case-results` and verify a clear unavailable message rather than invented case outcomes. — **Not verified**
- [ ] Inspect a known pre-Playwright Static Gate negative run; its Playwright status is `NOT RUN`, without false test counts. — **Not verified**
- [ ] Verify CI report/artifact links work, and previous Local Execution History, Bug Draft, Human Review and Evidence continue functioning. — **Partial: local workflows later passed; links not separately verified**
- [ ] Optional controlled-defect CI run: verify TC-006 FAILED with short failure reason and its GitHub failure artifacts when intentionally dispatched. — **Optional, not verified**
- [ ] Verify a missing/expired artifact or GitHub API rate limit results in a user-friendly message. Do not disclose tokens or raw repository credentials. — **Not verified**

**Final status: ACCEPTED — primary path; see reconciliation below.**

## Roadmap

M6.2 Manual GitHub Actions execution; M6.3 Recurring Schedule; One-Time Schedule deferred to M10.1. M7 Release Quality Dashboard remains separate.

**Final status: CLOSED / ACCEPTED — PR #8 merged.**


## M6.1-A UI refinement — pending local acceptance

The following fixes have been committed to `portal/public/index.html`:

1. Sticky left navigation on desktop (with normal, non-sticky responsive behavior on narrow screens).
2. History areas labelled **Local Execution History** and **CI Execution History**.
3. The former unused `Run details` badge is replaced by a working `Refresh Local` button.
4. `Refresh CI` sorts newest runs first, preserves existing content until the response is ready, and positions the viewport at the first/newest CI entry.
5. CI run entries now start **collapsed**; clicking their header toggles open/closed. Detail requests load on demand, not eagerly for all twenty runs. A manually expanded run stays expanded after refresh if it is still present.

### UI acceptance checks

- [ ] Scroll below the Test Execution panel on desktop; the left navigation stays visible. — **Superseded by PR #12 tab navigation**
- [ ] Verify both Local / CI history headings and sidebar links target the correct sections. — **Superseded by PR #12 tab navigation**
- [ ] Run a local test, click `Refresh Local`, and check status/history updates without affecting CI. — **Not verified**
- [ ] Scroll near the bottom of CI history; click `Refresh CI`; the viewport moves to the **latest CI record** at the top. — **Superseded by PR #12 tab navigation**
- [ ] Verify CI entries are collapsed on first load and each expands/collapses on click. — **Partial: newest run expansion confirmed; default collapse not individually confirmed**
- [ ] Expand one entry, then another; only one CI detail should remain open. — **Not verified**
- [ ] Expand a CI run and click refresh; an existing expanded run should remain open if still returned. — **Not verified**
- [ ] Verify CI data remains read-only and local Test Case / Bug Review functionality is unchanged. — **Partial: local workflow regression confirmed; separate read-only check not documented**
- [ ] Run `npm.cmd run check:static`, `npm.cmd run test:unit-integration`, `npm.cmd run test:core` after pulling the changes. — **CI-first**

**UI status: primary path accepted; old navigation superseded by PR #12.**

## GitHub API authentication and error messages — December 2026

A **public repository** can be read anonymously but GitHub applies lower unauthenticated API limits. For reliable CI Execution History, use a **fine-grained Personal Access Token with read-only scope**, configured only in the local QA Portal backend.

### GitHub token creation

1. Open GitHub **Settings → Developer settings → Personal access tokens → Fine-grained tokens** and select **Generate new token**.
2. Resource owner: your GitHub account. Repository access: **Only select repositories** → `DorisYe/ai-quality-engineering-platform`.
3. Repository permissions: **Actions → Read-only** (Metadata Read is automatically included). Do not grant Write, Workflows, or Administration permissions. Choose an expiration date.
4. Generate and copy the token privately. **Never send the token in chat, commit it, or paste it into the browser UI**.

### Windows PowerShell setup

In the terminal where QA Portal will start:

```powershell
# Pull the updated code while QA Portal is stopped.
git pull origin feature/m6-1-ci-test-results

# Prompt for the token without echoing it in the terminal.
$secureToken = Read-Host "GitHub Read-only Token" -AsSecureString
$env:GITHUB_TOKEN = [System.Net.NetworkCredential]::new("", $secureToken).Password
Remove-Variable secureToken

npm.cmd run portal
```

Then visit `http://127.0.0.1:3200` and select **Refresh CI**. The environment variable lasts for that PowerShell process and its child processes. On a new PowerShell session, configure it again. To clear it after stopping the portal, use `Remove-Item Env:GITHUB_TOKEN`. Do not save it in repository files, PowerShell profiles, or other unencrypted locations.

### Distinct error states

- **Rate Limited**: a 403 with `x-ratelimit-remaining: 0`, or a 429; shows a retry time where GitHub provides an appropriate header. Do not repeatedly refresh before that time.
- **Authentication Failed**: 401; verify token validity/expiration.
- **Access Denied**: other 403s; verify the repository and Actions Read permissions.
- **Not Found**: 404; verify workflow/repository visibility.
- **GitHub Unavailable**: other HTTP errors.

GitHub headers are inspected by the **backend only**. Errors do not expose raw token or authorization headers. The API errors are classified with unit tests; final runtime validation is still required.

### Acceptance checks

- [x] `Core QA CI` succeeds on branch with updated error classifier.
- [x] Using a valid read-only token, **Refresh CI** loads runs.
- [ ] No token is displayed in browser, DevTools API response, commit, or UI. — **Not verified: no separate DevTools/commit audit**
- [x] Unit tests `tests/ci-api-errors.test.cjs` PASS, including 401/403/404/429/503 scenarios.
- [x] Existing local Execution History remains unaffected.

## Persistent Windows Credential Manager integration — December 2026

**Status: ACCEPTED — owner-confirmed Windows runtime verification (2026-12-03).**

The Portal automatically checks for GitHub API credentials in the following order:

1. Existing `GITHUB_TOKEN` environment variable (useful for temporary overrides).
2. Windows Credential Manager generic credential `QA-Portal/GitHub-Actions-ReadOnly` via `scripts/github-credential.ps1 -Action read` (Windows only).
3. Anonymous public GitHub API access if no credential is available.

The local Node.js process starts a short-lived PowerShell child process to read the credential. The token moves through a local stdout pipe into backend process memory; it is **not** stored in repository files, sent to the browser, or included in process command arguments. The secret remains accessible to processes operating with the same Windows user credentials, so protect that account. Windows Credential Manager encrypts secrets at rest but cannot protect against a compromised local user account. For CI runners on Ubuntu the credential-loading step is skipped; existing unit tests use a simulated Windows token loader.

### First-time setup (one time only)

1. Create a fine-grained GitHub PAT scoped to `DorisYe/ai-quality-engineering-platform` with **Actions: Read-only**. Do not grant Write.
2. Stop the QA Portal, fetch the latest M6.1 branch and in the project root run:

```powershell
git pull origin feature/m6-1-ci-test-results

powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\github-credential.ps1 -Action save
```

3. When prompted, paste the PAT. Input is masked and the token is saved in **Windows Credential Manager**, not in the repo.
4. Start QA Portal as usual:

```powershell
npm.cmd run portal
```

Future Portal starts on the **same Windows account** require only `npm.cmd run portal`. You do not need to repeat the save command unless you replace or renew the token.

### Replace or remove token

Re-run the same `-Action save` command to replace the stored token. To remove it:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\github-credential.ps1 -Action delete
```

If a previous PowerShell session still has `GITHUB_TOKEN` configured, it takes priority. Clear it for this session before starting the Portal:

```powershell
Remove-Item Env:GITHUB_TOKEN -ErrorAction SilentlyContinue
npm.cmd run portal
```

### Acceptance

- [x] Run `-Action save` on Windows and see the confirmation message (do not paste token or logs containing token into chat).
- [x] Start Portal in a **new** PowerShell session with no `GITHUB_TOKEN` variable.
- [ ] CI Execution History loads via stored credential; Refresh works; no secret appears in browser UI / API responses. — **Partial: history and refresh confirmed; separate secret exposure audit not documented**
- [x] Stop and restart Portal in another new shell: no credential prompts and CI History still works.
- [x] Existing GitHub Actions CI green, including `tests/github-credential.test.cjs` and the static syntax gate.
- [ ] Optional: test delete and replacement behavior with a new/rotated token. — **Optional, not verified**

**Note:** This PowerShell/Credential Manager integration cannot be fully accepted on GitHub's Ubuntu runner. The above Windows acceptance must be confirmed locally.

## Credential Manager acceptance record — 2026-12-03

**ACCEPTED (owner-confirmed).** The project owner confirmed that all five requested Credential Manager acceptance steps passed:

- The GitHub Actions read-only token was saved successfully to Windows Credential Manager.
- QA Portal launched in a newly opened PowerShell session without manually supplying `GITHUB_TOKEN`.
- CI Execution History loaded and Refresh CI / available Test Case Results worked.
- Starting Portal again did not require entering the token.
- The latest GitHub Actions Core QA CI was green.

These are owner-reported checks, not an independent reproduction on the user's Windows computer. No token value was requested, recorded, or committed. Optional credential deletion/rotation testing remains optional. The broader M6.1 feature acceptance (including all historical/negative-case UI checks) remains separate and should not be inferred solely from these five checks.


## M6.1 Final CI evidence and handoff — 2026-12-03

**GitHub workflow confirmation:** Core QA CI run [#57](https://github.com/DorisYe/ai-quality-engineering-platform/actions/runs/47200798985) on branch commit `ce1516c6dd5cc913e1646e1c9f93c576f1606552` completed **SUCCESS**.

The GitHub Actions job records independently confirm:

- Static syntax checks — **PASS**.
- Node.js unit/integration tests — **PASS**.
- Playwright core regression (TC-001–TC-005) — **PASS**.
- Prepare Playwright CI test case results — **PASS**.
- Upload structured CI test case results — **PASS**.
- Upload Playwright HTML Report — **PASS**.
- Expected-failure TC-006 step — **SKIPPED** in normal core CI mode, as designed.

The artifact listing includes **`ci-test-case-results`** (artifact ID `15772133044`) and **`playwright-html-report`** (artifact ID `15772287763`), both unexpired as checked on 2026-12-03.

**User-confirmed:** Windows Credential Manager setup, repeat Portal startup without token re-entry, CI history/refresh, and availability of Test Case Results all passed on the user's machine.

**Boundaries of this verification:** The Actions job and artifact listings validate workflow behavior, but do not independently establish the contents of every per-case JSON row in the browser. Pre-Playwright negative UI states, prior-run artifact expiration and controlled-defect browser display were not newly reproduced as part of this final check. They have documented handling and automated logic/tests, and remain optional regression scenarios rather than blocking the confirmed normal-path implementation. A full M6.1 acceptance should not be represented as independent browser testing of these cases.

**Handoff status: READY FOR PR REVIEW / MERGE, subject to any outstanding owner visual checks.** The branch is ahead of main; avoid starting M6.2 changes on this branch.

## Final owner acceptance — 2026-12-03

**M6.1 ACCEPTED.** The project owner confirmed in the QA Portal browser that the newest CI Run expands successfully and displays all five core test cases (TC-001–TC-005) with PASS statuses and durations. Previously, the owner confirmed successful Windows Credential Manager setup, restart without token re-entry, CI History and CI Results visibility.

**CI evidence:** GitHub Actions push run #58 and pull_request run #59 for the preceding branch revision both completed successfully. This acceptance note is documentary and does not change the implementation.

Remaining edge-condition exercises (expired artifact, manually induced pre-Playwright failure, TC-006 controlled defect visualization) are non-blocking future regression cases and not claims of owner-tested success.

**Final status: M6.1 CLOSED / ACCEPTED — PR #8 merged into main.**

## Checklist reconciliation — 2026-12-06

History messages 496, 505, 514 and 520 establish anonymous history, CI-first acceptance, all five requested credential setup checks and five visible core case results. CI #57 and #58–59 support automated checks; negative UI and security audit assertions are not inferred from normal-path acceptance.

Checked = documented PASS (owner confirmation or successful required CI). Unchecked annotations distinguish partial, not verified, optional, CI-first (local repetition waived), superseded, or deferred checks. Historical checkout instructions are retained as historical records; current setup uses `main` and the root README. No new runtime tests were executed for this reconciliation.
