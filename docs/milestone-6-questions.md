# M6 — Final Questions & Answers

## Q1. Why do we need both Local Execution and CI Execution?

Local Execution provides flexibility and fast feedback. QA engineers select specific tests, validate local code changes, develop and debug automation, analyze failure evidence and investigate defects.

CI Execution provides a standardized, reproducible environment. QA engineers trigger or schedule regression, monitor results, investigate failures and assess release readiness. Once triggered, cloud CI runs independently of the local machine. Scheduled execution is designed to work with the Portal and PC shut down because configuration is stored in GitHub and the cloud scheduler initiates execution. Automatic end-to-end scheduling remains unvalidated.

Together they enable flexible day-to-day testing and consistent continuous quality validation.

## Q2. Why do we need scheduled regression testing when CI is already triggered automatically by pushes and pull requests? How do they complement each other?

Push/PR CI provides rapid feedback on code changes and helps prevent defects from entering main. Scheduled regression validates quality even without code changes and can reveal dependency, environment and time-related problems, depending on the environment tested. A layered strategy uses fast PR checks, broader post-merge regression and comprehensive off-peak scheduled testing to balance coverage, cost and development velocity. This is an enterprise strategy recommendation; the current project uses the same five core tests.

## Q3. How does the QA Portal integrate with GitHub Actions? How does it use the GitHub REST API to trigger workflows and retrieve execution status, test results, and artifacts?

The Portal is the orchestration and management layer; GitHub Actions is the execution engine. The Backend POSTs a workflow dispatch request using the Dispatch PAT. GitHub executes the predefined workflow, generates structured results and uploads artifacts. The Backend uses GET requests with the Read PAT to retrieve runs, status, conclusions and artifacts, processes structured results and displays history, test-level results and report links. Dispatch acceptance alone is not proof of execution success.

## Q4. Why do we use separate Read, Dispatch, and Schedule tokens? What are their responsibilities, permissions, and storage mechanisms? How are they different from GITHUB_TOKEN?

Separate PATs implement least privilege: Read (Actions: Read) retrieves runs and artifacts; Dispatch (Actions: Read and Write) triggers workflows; Schedule (Variables: Read and Write) reads and updates the fixed schedule variable. Store PATs in Windows Credential Manager, not source code. PATs authenticate the external local Backend. GitHub automatically issues a job-scoped GITHUB_TOKEN; the scheduler uses its Actions write permission to dispatch Core QA CI independently of the Portal.

## Workflow reference

```mermaid
flowchart TD
 A[QA Portal UI] --> B[Portal Backend]
 B -->|POST / Dispatch PAT| C[GitHub REST API]
 C --> D[Core QA CI on GitHub Runner]
 D --> E[Static, Unit/Integration, Playwright Core]
 E --> F[Structured Results and Artifacts]
 B -->|GET / Read PAT| G[GitHub run and artifact APIs]
 F --> G
 G --> B
 B --> H[Portal CI History and Results]
```

Local: QA selects tests -> Backend starts local Playwright -> local AUT -> reports/evidence -> Backend -> Portal history and bug review.

Cloud manual: Portal -> Backend -> GitHub REST API -> Core QA CI on main -> artifacts -> Backend -> Portal.

Cloud scheduled (design): Portal saves repository variable using Schedule PAT -> GitHub hourly cron independently triggers scheduler -> match local hour/day -> if due dispatch Core QA CI using GITHUB_TOKEN -> same cloud results path.

Core mode executes TC-001–005; TC-006 is an intentional failure for diagnostic evidence validation, not ordinary core regression. Local Run Selected/Run All use current local code; cloud uses checked-in main. See [M6.3 acceptance](milestone-6-3-recurring-cloud-schedule.md) for limitations.
