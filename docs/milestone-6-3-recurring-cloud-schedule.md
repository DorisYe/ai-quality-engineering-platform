# M6.3 — Recurring Scheduled Cloud Execution

## Goal

Configure a single recurring cloud Core QA regression schedule from the local QA Portal without requiring the PC or Portal to remain open. Reuse M6.2's established GitHub Actions Core QA CI `workflow_dispatch` and M6.1 CI Execution History.

## Implementation

- Feature branch: `feature/m6-3-recurring-cloud-schedule`, created from merged M6.2 `main`.
- Portal: **Recurring Cloud Schedule** section with Enabled toggle, Daily / Weekdays / Weekly, Toronto local hour (00:00–23:00), and weekly day selection. Confirmation before saving. Disabled by default.
- Persistent configuration: GitHub repository variable `QA_RECURRING_SCHEDULE`. Only one recurring schedule per repository in M6.3.
- Portal API: `GET /api/ci/schedule` and `PUT /api/ci/schedule`. Input is strongly validated and only GitHub's fixed QA schedule variable is writable from this endpoint; it cannot change arbitrary repository variables.
- GitHub Actions workflow: `.github/workflows/recurring-cloud-tests.yml` checks once per hour (`0 * * * *`). At the matching Toronto-local hour and day, it uses the workflow's own `GITHUB_TOKEN` (`actions: write`) to request `core-qa-ci.yml` on `main` with `test_mode=core`. The real Playwright suite runs in **Core QA CI**, not inside the lightweight scheduler.
- Original manual Cloud Execution, Local Execution History, M4 Bug Review, and CI result artifacts remain unchanged.
- A separate token scoped to Repository **Variables: Read and Write** allows only schedule configuration from the Portal. It is not the M6.1 read-only token or M6.2 Actions Write dispatch token.
- No scheduler is activated until this workflow is merged into default `main`. Without a repository variable or when `enabled:false`, it does not dispatch the core suite.

### Execution timing caveats

GitHub's scheduled workflows are **best effort**: start times can be delayed or some scheduled events can be skipped. The scheduler is configured for minute **00 UTC** each hour, aligning its nominal check with the Portal's `HH:00 America/Toronto` setting. GitHub scheduling/queue delay still applies. On-the-hour scheduling may increase delay or skipped events because of platform load; there is no exact-time guarantee. If the scheduler is delayed beyond the intended local hour, the run may be missed. The code uses `America/Toronto` via `Intl.DateTimeFormat` to handle Eastern Daylight/Summer Time changes without changing the saved hour. There is no guaranteed delivery or catch-up mechanism in M6.3.

The scheduler workflow uses GitHub Actions `concurrency` to serialize active scheduler jobs. Its single hourly cron limits ordinary duplicate submissions, but it is not a permanent cross-workflow distributed lock. A manual run and scheduled run can overlap. Do not interpret the scheduler's green status as a passed Playwright run; check the separately triggered **Core QA CI** run in Portal.

## One-time Windows setup

1. Create a **separate** fine-grained PAT at https://github.com/settings/personal-access-tokens/new, limited to `DorisYe/ai-quality-engineering-platform`, with **Repository permissions → Variables: Read and Write**. Only Metadata Read is automatically required beyond that; do not grant Contents / Workflows / Administration permissions.
2. After switching to the feature branch, save it privately to Windows Credential Manager:

```powershell
git fetch origin
git switch --track origin/feature/m6-3-recurring-cloud-schedule

powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\github-credential.ps1 -Action save -Scope Schedule
npm.cmd run portal
```

3. In **Recurring Cloud Schedule**, choose the desired frequency, hour and optional weekday. Leave **Enabled** off until ready. Save configuration to GitHub, then enable and save again when acceptance is complete.
4. Future starts need only `npm.cmd run portal`. The schedule remains stored and GitHub will keep checking it even while your PC is off.

To replace/clear the scheduling PAT, use the same credential helper with `-Scope Schedule` and `-Action save` / `-Action delete`. Revoking the PAT at GitHub is a separate action.

## Acceptance

- [ ] `Core QA CI` on M6.3 feature branch passes Static, Unit/Integration and Playwright core.
- [ ] New `tests/recurring-schedule.test.cjs` passes: Daily, Weekdays, Weekly, Toronto DST, invalid config, disabled config, GitHub variable creation/edit.
- [ ] Without the Schedule PAT, saving returns a clear configuration error; existing M6.1/M6.2 tokens still work independently.
- [ ] Save disabled schedule: it loads back from GitHub after Portal/browser restart.
- [ ] Modify to Daily, Weekdays or Weekly: all input values round-trip accurately; invalid inputs are rejected backend-side.
- [ ] Disable schedule and confirm no intentional scheduled Core Tests are dispatched from the scheduler.
- [ ] After PR merge to `main`, enable a matching hour near the next scheduled GitHub check for controlled end-to-end verification; the scheduler starts a normal **workflow_dispatch** Core QA CI run.
- [ ] CI Execution History reflects that Core QA CI run and its individual TC-001–TC-005 Results/Artifacts.
- [ ] Verify the actual scheduled run on GitHub rather than assuming it occurred from the Portal save confirmation.
- [ ] Local Run Selected/Run All, Bug Draft, Human Review and M6.2 manual cloud trigger still work.

**Status:** Original implementation merged via PR #10 (286c28d); CI #74–77 passed. On-hour timing adjustment pending validation. Actual scheduled execution remains pending. Keep the schedule disabled until the timing adjustment is merged and controlled end-to-end verification begins.

## M6 Question Bank

M6.3 key conceptual questions (GitHub scheduler vs local Task Scheduler, DST behavior, scheduled vs manual CI, credentials and best-effort timing) should be added to `docs/milestone-6-questions.md` for final M6 review.

## Pre-merge acceptance record — 2026-12-03

- User confirmed branch setup, schedule PAT configuration, and Step 4 (6/6): Portal startup, schedule controls, disabled Daily 09:00 save, no permission error, and refresh persistence.
- Step 5 (5/5): GitHub variable exists and matches Portal; Weekdays and Weekly round-trip; Portal restart persistence.
- Step 6 (9/9): static checks, unit/integration, core Playwright 5/5, Local Run Selected, Local Run All (TC-006 expected failure), Bug Draft/Human Review, manual cloud trigger, CI Execution History, disabled schedule.
- GitHub Push Core QA CI #74: success (a83052684d70ef4f0a65f4860742498ea9f5c816).
- Not independently confirmed in the user acceptance report: negative PAT/invalid-input manual cases, exact new unit-test counts, and actual scheduled dispatch. These are not marked as verified here.
- M6.3 questions will be reviewed together with M6.4 in the M6 Final Question Bank.

## On-hour timing adjustment

User approved replacing the deliberate 13-minute offset with `0 * * * *`. Preserve hourly frequency, existing configuration, credentials, and dispatch logic. Verify CI, Portal timing notice, and actual post-merge automatic dispatch at the selected local hour; record actual timing without treating exact-minute execution as a requirement. Disable the schedule after the controlled test.
