# Project baseline review — 2026-12-06

Scope: review existing milestone documentation, GitHub PR/branch history and current CI evidence, not a fresh full manual regression. Baseline main commit 1aab657; Core QA CI #91 success.

| Milestone | Evidence |
| --- | --- |
| M1 | Owner-reported manual acceptance 3/3 |
| M2 | Owner-reported 5/5 and three repetitions 15/15 |
| M3 | Owner-confirmed local Portal acceptance; diagnostic failure intentional |
| M4 | Rebuilt failure-to-draft-to-human-review flow integrated through PR #7; primary paths regressed in M6; original history messages 353–354 confirm all 13 M4.4 checks, and message 357 confirms subsequent Actual Result fix |
| M5 | PR #7 merged, owner acceptance and CI documented |
| M6 | PRs #8–16 merged; UI 30/30; manual cloud dispatch confirmed; automatic end-to-end scheduled dispatch not validated and explicitly deferred |

## Repository housekeeping
- PR #5 is obsolete, superseded by PR #7; close without merging.
- Old M4 branch has 118 unique commits; old M5 branch 7; old M5.4 proposal branch 3, relative to baseline. Preserve divergent historical branches rather than force-delete unmerged work. Validation branches preserve intentional negative scenarios.
- 17 merged local and 20 merged remote feature branches already removed during M6 cleanup. Merged documentation branch may be deleted after synchronization.
- Temporary cron diagnostic removed via PR #15. Owner disabled acceptance schedule. Retain manual scheduler trigger.
- Local untracked package-lock.json and user folder were reported; not removed or committed. A verified lockfile and npm ci are potential reproducibility improvements, not changes in this documentation review.
- Historical documents may mention obsolete branch names and milestone numbers; current setup is root README and current roadmap. Do not follow historical checkout instructions after branch deletion.
- No new runtime code, branch protection policy, or credentials modified. No production-readiness claim. Full browser regression and automatic scheduling reliability remain outside this review.

Next: M-Extra, with scope and acceptance criteria to be agreed before development.

## Acceptance checklist reconciliation

Original conversation evidence recovered for M4.4 corrects the earlier uncertainty about historical owner acceptance. All 13 original interactive checks were confirmed; 12 corresponding document rows now checked. M1–M3 acceptance records use tables or prose, not unchecked Markdown tasks. M5.1/M5.3 and M6.1–M6.3 checklist annotations reconcile historical evidence without claiming a fresh full regression. M6 automatic scheduling remains deferred.

## Pre-pause technical cleanup

The owner confirmed clean Windows `npm ci` installation (72 packages), and `npm audit` reported zero known vulnerabilities after updating the transitive body-parser dependency from 1.20.8 to 1.20.9, with Express unchanged at 4.22.3. The verified lockfile was committed in 69797e1. CI and README now use `npm ci`; generated `ci-results/` is ignored; seven obsolete feature-branch push triggers were removed while main push, pull request and workflow_dispatch remain. The default `npm test`, controlled defect TC-006, and all runtime code remain unchanged by explicit owner decision. Test-suite organization is deferred to M-Extra. Local installation and audit results are owner-reported; CI validation is required before merge. Zero reported vulnerabilities is not a guarantee of security.
