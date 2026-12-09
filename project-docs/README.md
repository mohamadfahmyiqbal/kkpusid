# Project Documentation Template

A documentation-first starter kit for software projects. Replace every `[placeholder]` before implementation. Delete sections that are explicitly out of scope; do not leave fictional requirements.

## Source-of-truth order

1. `01_PROJECT_RULES.md` — operating constraints and conflict policy.
2. `02_PRD.md` — product scope and business goals.
3. `03_FSD.md` — observable functional behaviour and business rules.
4. `04_TSD.md` — architecture and implementation constraints.
5. `05_ERD.md` — data model and migrations.
6. `06_API_SPEC.md` — external API contract.
7. `07_UI_UX_SPEC.md` — interaction and visual contract.
8. `08_TEST_PLAN.md` — acceptance and quality strategy.
9. `09_BACKLOG.md` — active delivery state.
10. `10_DEV_LOG.md` — verified engineering history.
11. `11_CHANGELOG.md` — released changes.
12. `12_CODING_STANDARDS.md` — code conventions.
13. `13_TASK_BREAKDOWN.md` — complete delivery roadmap.
14. `HANDOFF.md` — current-session continuity.

`00_AI_AGENT_START_PROMPT.md` tells a new AI agent how to use the set.

## Operating model

- Requirements, decisions, contracts, and current work state are distinct documents. Keep them distinct.
- A conflict is a blocker: record it in `09_BACKLOG.md` and `HANDOFF.md`; do not choose silently.
- Complete one coherent task at a time. A completed task has implementation evidence, verification evidence, backlog state, a development-log entry, and an appropriate changelog update.
- Add only project-specific detail. This template deliberately does not prescribe a stack, architecture, or workflow tool.

## Bootstrap sequence

1. Fill `01` through `08`; agree on scope and acceptance criteria.
2. Populate `13_TASK_BREAKDOWN.md`, then create actionable tasks in `09_BACKLOG.md`.
3. Set the baseline version and initial `Unreleased` section in `11_CHANGELOG.md`.
4. Record the project baseline in `10_DEV_LOG.md` and `HANDOFF.md`.
5. Give the starting-agent prompt to each new implementation agent.
