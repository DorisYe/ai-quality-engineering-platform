# M6 — Final Questions & Answers

This is the running question bank for the **final M6 review**. Keep it across M6.2, M6.3 and M6.4, and consolidate after M6 is fully accepted.

## Q1. Why does `Run Core Tests on GitHub` only execute TC-001–TC-005, and how is it different from running tests locally in QA Portal?

**Scope:** In M6.2, the cloud button triggers a fixed `workflow_dispatch` against the `main` branch of `Core QA CI` with `test_mode=core`. It executes the five clean regression cases **TC-001–TC-005**, excluding the intentional failure **TC-006**. The cloud workflow also runs the Static and Unit/Integration Quality Gates.

| Dimension | Existing Portal Local Execution | M6.2 Cloud Execution |
| --- | --- | --- |
| Runner | Windows computer / local Node + Playwright | GitHub Actions runner, Ubuntu |
| Invocation | Portal → local test-runner → Playwright | Portal → backend → GitHub REST API → GitHub Actions → Playwright |
| Code under test | Current local working tree (including uncommitted changes) | `main` branch checked out by the workflow, **not** uncommitted local code or the M6.2 feature branch |
| Test selection | Local Run Selected / Run All / Evidence Diagnostic | Fixed core mode, TC-001–TC-005 |
| CI Quality Gates | Does not run the full GitHub CI job | Static + Unit/Integration + Playwright Core |
| Output | Local Execution History, local HTML report, evidence, bug review | CI Execution History, GitHub Actions artifacts/report, structured case results |
| Primary use | Rapid debugging, specific cases, local development feedback | Reproducible, isolated regression checks and future scheduled execution |
| Future scheduling | Outside the current local runner | M6.3 recurring and M6.4 one-time scheduling build on cloud runs |

**Important distinctions:**
- A successful API dispatch only means GitHub accepted the request; it is **not** proof that tests have started or passed. Confirm the actual run and outcome in CI Execution History.
- `Run All` is controlled by the Portal's current local selection/test configuration. Its exact included cases are not equivalent to the fixed cloud core scope; TC-006 is an intentional known-defect case and should not be counted as a clean core regression.
- The existing automatic GitHub Actions triggers (`push` / `pull_request`) are separate from manual `workflow_dispatch`. Editing Portal or AUT source on a monitored branch can trigger CI automatically; pressing the new cloud button explicitly requests a **new** run on `main`.

**Takeaway:** Both use Playwright, but **Local Execution answers “Does my current development change work?”** while **Cloud Execution answers “Does the checked-in, standardized core suite pass on an independent runner?”**

---

*Future M6 questions: append here during M6.3/M6.4, then consolidate as the final M6 Question Bank.*
