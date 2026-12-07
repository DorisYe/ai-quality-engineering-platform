# AI Quality Engineering Platform

An educational, hands-on quality engineering project for an event-driven web application. It integrates Playwright automation, a self-service QA Portal, failure evidence and human-reviewed bug reporting, and GitHub Actions CI.

## Architecture

- AUT: Node.js / Express, SQL.js (SQLite), event generation and web UI.
- Automation: Playwright, Page Object Model, structured results and HTML reports.
- QA Portal: local Node.js backend and web frontend, test library, selected/all local execution, history, failure detection, editable bug drafts and review/export.
- Cloud: GitHub Actions runs static checks, Node unit/integration tests and core Playwright tests on Ubuntu. Portal uses REST API for dispatch and results; recurring schedule is stored in a repository variable.
- Credentials: separate least-privilege Read, Dispatch and Schedule PATs in Windows Credential Manager. Cloud scheduler uses its own GITHUB_TOKEN.

## Getting started (Windows PowerShell)

Use Node.js 22 (CI baseline), Git and a local clone of this repository.

```powershell
git switch main
git pull origin main
npm.cmd ci
npx.cmd playwright install chromium
npm.cmd run portal
```

Open http://localhost:3200. For Portal-driven tests, let Playwright manage the AUT (port 3100); stop a conflicting manually started AUT first. For standalone AUT exploration use `npm.cmd start`.

Optional local quality checks:

```powershell
npm.cmd run check:static
npm.cmd run test:unit-integration
npm.cmd run test:core
```

Core TC-001–005 should pass; TC-006 is a deliberately failing product-defect demonstration, excluded from standard core CI. The default `npm test` intentionally includes TC-006 and therefore returns a failing exit code; use `npm run test:core` for the clean regression suite. Cloud integration requires credential setup as described in the M6 documents; never commit tokens.

## Milestones and documentation

| Milestone | Status | Reference |
| --- | --- | --- |
| M1 — AUT/backend | Accepted, 3/3 manual | [Acceptance](docs/milestone-1-acceptance.md) |
| M2 — Playwright | Accepted, 5/5 and 15/15 repeated | [Execution](docs/milestone-2-execution.md) |
| M3 — QA Portal | Accepted local educational scope | [Review](docs/milestone-3-review.md) |
| M4 — Failure intelligence and human review | Accepted rebuilt implementation; historical 13/13 owner confirmation and subsequent fix verified from original conversation | [Integration](docs/milestone-4-4-integration-acceptance.md) |
| M5 — CI and quality gates | Accepted | [Final integration](docs/milestone-5-final-integration.md) |
| M6 — Cloud execution and scheduling | Functionally complete with known limitations | [CI results](docs/milestone-6-1-ci-test-results.md), [Manual cloud](docs/milestone-6-2-manual-cloud-execution.md), [Scheduling](docs/milestone-6-3-recurring-cloud-schedule.md), [Q&A](docs/milestone-6-questions.md) |

[Current roadmap](docs/roadmap.md) · [Test specification](docs/test-specification.md) · [Baseline review](docs/project-baseline-review.md)

## Current boundaries

Single-user local Portal, one recurring schedule per repository, no production-grade multi-user access, no Jira integration or release dashboard yet. Automatic scheduled end-to-end dispatch was not validated; GitHub cron is best-effort, with no catch-up or persistent deduplication. The acceptance schedule is disabled. CI artifacts are retained for seven days. Dependencies are locked in `package-lock.json`; local setup and CI use `npm ci`. Passing CI does not imply every manual scenario has been retested or branch protection is enforced.

Next: M-Extra — Test Suite Expansion & Automation Framework Optimization. This is a learning platform, not a production-ready enterprise service.
