# Project Roadmap — post-M6

Updated 2026-12-06. M1–M5 completed; M6.1 and M6.2 completed. M6.3 functionally complete with known limitations: automatic end-to-end scheduled execution not validated. See [M6.3 acceptance](milestone-6-3-recurring-cloud-schedule.md) and [M6 final review](milestone-6-questions.md).

## Remaining milestones (user-confirmed order)

| Milestone | Scope |
| --- | --- |
| M-Extra | Test Suite Expansion & Automation Framework Optimization |
| M7 | Release Quality Dashboard |
| M8 | Bug Management & Jira Integration |
| M9 | QA Portal Automated Testing |
| M10 | Framework Enhancements |
| M10.1 | One-Time Scheduling (deferred from M6.4) |
| M10.2 | Email / Slack Notification |
| M10.3 | Multiple Project Management |
| M10.4 | Multi-User Support & Enterprise Readiness |

### Preliminary scope (not acceptance criteria)
- M-Extra: coverage gaps, AI-assisted case design and automation, smoke/core/full/diagnostic suite organization, fixtures and reusable components, test data isolation, parallel execution, CI/Portal integration. No fixed test count.
- M7: regression pass rates and trends, defect trends, release readiness and go/no-go.
- M8: failure signatures, duplicate detection and Jira integration.
- M9: Portal Playwright tests, selection, local execution/history, failure/bug review, CI and scheduling, tab state, mocked API failure scenarios (including schedule save failure), isolation and CI integration.
- M10.4: centralized deployment, authentication/session management, RBAC, concurrent execution and isolation, multi-user schedule ownership, shared history/audit trail and centralized credentials. Consider multi-user compatibility in earlier design; implementation scope to be defined at M10.4.

### Enhancement backlog
Scheduling reliability: consider non-hourly-offset cron, catch-up, persistent deduplication, concurrency and DST handling. No commitment to implementation; do not claim current scheduling guarantees delivery. See M6.3 known limitations.

Detailed sub-milestones and acceptance criteria will be agreed before implementation. M-Extra is an independent milestone name; M7–M10 numbering is preserved.
