This repo is public. Never write secrets (keys, tokens, passwords) or real client data into files, commits, issues, or PRs. Use made-up examples.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on ntontischris/dmsfinal, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### CI

Keep it light. Screen change: show the owner, get a yes, build it, and put a short "what to check" list in the PR; the owner checks and merges. Tests only for money, permissions (who sees what) and state rules, before or after the code. Written design and plan only for big changes to the database or money. Small PRs, merged every day or two; no stacks. Draft PR first; the owner marks it ready and merges. No e2e tests for now. Tests must not depend on today's date. See `docs/agents/ci.md`.

### Domain docs

Single-context: root `CONTEXT.md` + `docs/adr/`, plus the relevant `docs/blueprint/` chapters. See `docs/agents/domain.md`.
