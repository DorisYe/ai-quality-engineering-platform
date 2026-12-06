# M6.2 — Manual Cloud Test Execution

## Scope

Allow the QA Portal running locally on Windows to request GitHub Actions **Core QA CI** manually, without leaving the Portal. Keep the M6.1 Local / CI histories and Playwright test reports intact. Scheduling (M6.3/M6.4) and arbitrary test/branch selection are out of scope.

### Design

- **UI:** `Cloud Test Execution` area with `Run Core Tests on GitHub` button and confirmation. Status text shows either GitHub acceptance or an actionable error.
- **Backend:** `POST /api/ci/dispatch`, **empty JSON body only**, localhost-origin protected, fixed `main` branch and `core` mode. The client cannot supply workflow, branch or mode.
- **GitHub REST API:** `POST /repos/DorisYe/ai-quality-engineering-platform/actions/workflows/core-qa-ci.yml/dispatches`. A successful GitHub API response is **204 Accepted without a run ID**; the Portal must not claim the tests have started or passed merely because a dispatch was accepted.
- **Duplicate prevention:** while submitting plus a 20-second in-process cooldown after an accepted request. Reloading Portal or restarting the backend resets that cooldown, so it is not a durable concurrency lock.
- **Permissions:** A separate **fine-grained Actions: Read and Write** Personal Access Token is used **only for dispatch**. The existing M6.1 `Actions: Read-only` credential remains unchanged for CI History.
- **Server-side security:** Token never appears in frontend HTML, request body, URL, API response, or version-control files. Local origin check applies to the POST, and the Workflow fixed input is core (TC-001–TC-005).

## One-time setup on Windows

1. Open [GitHub fine-grained PAT creation](https://github.com/settings/personal-access-tokens/new).
2. Set Resource owner to **DorisYe** and Repository access to **Only select repositories → ai-quality-engineering-platform**.
3. Give **Actions: Read and Write** permission and no unrelated write permissions. A separate token is strongly preferred: do not modify or replace the read-only M6.1 token.
4. From the project directory, after pulling `feature/m6-2-manual-ci-execution`, execute:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\github-credential.ps1 -Action save -Scope Dispatch
```

This prompts privately for the write-scoped PAT and saves it under **QA-Portal/GitHub-Actions-Dispatch**, separate from **QA-Portal/GitHub-Actions-ReadOnly**.

5. Start the QA Portal as usual:

```powershell
npm.cmd run portal
```

On a fresh PowerShell session, the stored Dispatch credential loads automatically. For CI/local testing on other platforms, `GITHUB_DISPATCH_TOKEN` is supported as an optional server environment variable; do not store it in Git or client code.

**Revoke/replace:** Re-run the save command for replacement. To delete this dispatch token locally, run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\github-credential.ps1 -Action delete -Scope Dispatch
```

Revoking the corresponding fine-grained PAT on GitHub is a separate operation.

## Acceptance

- [x] Branch GitHub Actions Core QA CI PASS (static syntax, unit/integration, Playwright Core).
- [x] New `tests/ci-dispatch.test.cjs` PASS; tests use stubbed network responses and **do not dispatch an actual run**.
- [x] Existing M6.1 read-only credential remains valid and CI History displays prior runs.
- [ ] Without a Dispatch token, clicking the Cloud Run button yields an actionable setup error and creates **no** run. — **Not verified**
- [ ] With the separate Dispatch PAT stored, clicking `Run Core Tests on GitHub` shows a confirmation dialog; **Cancel** creates no run. — **Partial: confirmation flow accepted; Cancel/no-run not separately verified**
- [x] Clicking Confirm returns a GitHub-accepted message (not a fabricated run ID); refreshing CI History reveals a **workflow_dispatch** run on **main**.
- [ ] Rapid repeated click cannot start another request within 20 seconds. Test results/HTML artifacts are available after the new run finishes. — **Partial: resulting CI and artifacts confirmed; rapid-click cooldown not separately verified**
- [ ] Token is absent from browser DevTools responses, requests and repository files. — **Not verified: no separate DevTools/repository secret audit**
- [x] Local Runs, Bug Drafts and Human Review unchanged.

**Final status: CLOSED / ACCEPTED — PR #9 merged; primary path confirmed.**

## Owner acceptance record — 2026-12-03

The project owner confirmed **M6.2 UI and manual cloud execution acceptance succeeded**. This includes the ability to trigger cloud core tests from the Portal using the separate dispatch credential and see the resulting CI execution flow. Confirmation is owner-reported, not an independent reproduction of the Windows browser environment.

The branch Core QA CI run [#64](https://github.com/DorisYe/ai-quality-engineering-platform/actions/runs/47202997367) was independently checked and completed **SUCCESS** (branch SHA `1a9e45ae0e30caa659bc21928a074e1d75cdf931`). The final documentation update will generate another CI run.

**M6.2 acceptance: owner-confirmed primary path PASS.** Negative edge-case UI exercises not separately demonstrated remain recorded in the checklist and are not claimed as individually tested. PR #9 merged after push CI #67 and PR CI #68 passed.

The key conceptual question about **Local vs Cloud execution, test coverage, main vs working-tree code, and Quality Gates** has been recorded in `docs/milestone-6-questions.md` for the final M6 review.

## Checklist reconciliation — 2026-12-06

Original history messages 523–528 and 530: owner confirmed M6.2 acceptance; CI #64, #67 and #68 passed; subsequent M6.3 and PR #12 regression confirmed local and cloud primary paths. Negative edge cases remain distinct.

Checked = documented PASS (owner confirmation or successful required CI). Unchecked annotations distinguish partial, not verified, optional, CI-first (local repetition waived), superseded, or deferred checks. Historical checkout instructions are retained as historical records; current setup uses `main` and the root README. No new runtime tests were executed for this reconciliation.
