<!-- ⚠️ READ BEFORE SUBMITTING
  Every PR must be linked to an issue with the "status:approved" label.
  PRs without an approved linked issue will be automatically rejected by CI.
  See CONTRIBUTING.md for the complete workflow.
-->

## 🔗 Linked Issue

Closes #

<!-- Replace the # above with the issue number, e.g.: Closes #42 -->

Use a closing keyword (Closes, Fixes, Resolves) followed by the issue number to close an approved issue on merge; use Refs followed by the number for a non-closing link. References must be visible and well-formed for an issue in this base repo; malformed, cross-repo, or ambiguous references are rejected.

---

## 🏷️ PR Type

What type of change does this PR introduce?

- [ ] `type:bug` — Bug fix (non-breaking change that fixes an issue)
- [ ] `type:feature` — New feature (non-breaking change that adds functionality)
- [ ] `type:docs` — Documentation only
- [ ] `type:refactor` — Code refactor (no functional changes)
- [ ] `type:chore` — Build, CI, or tooling changes
- [ ] `type:breaking-change` — Breaking change (fix or feature that changes existing behavior)

---

## 📝 Summary

<!-- Provide a clear and concise description of what this PR does and why. -->

---

## 📂 Changes

| File / Area | What Changed |
|-------------|--------------|
| `path/to/file` | Brief description |

---

## 🤖 AI Assistance

Select exactly one option. Do not check both.

- [ ] **None** — No material AI assistance was used.
- [ ] **Material assistance used** — Complete all applicable disclosure fields below.

**Tool/model (if known):**

**Material scope:**

**Verification performed:**

Trivial formatting, spelling, minor autocomplete, search/navigation, and non-substantive mechanical transformations do not need to be itemized. See [AI_POLICY.md](https://github.com/ipproyectosysoluciones/rutapulso/blob/main/AI_POLICY.md) (to be created) for canonical policy.

---

## 🧪 Test Plan

**Unit Tests**
```bash
pnpm test
```

**Type Check**
```bash
pnpm typecheck
```

**Lint**
```bash
pnpm lint
```

**Build**
```bash
pnpm build
```

**E2E Tests** (Playwright - Frontend)
```bash
cd apps/frontend && pnpm test:e2e
```

**Backend Go Tests**
```bash
cd apps/backend-go && go test -race ./...
```

- [ ] Unit tests pass (`pnpm test`)
- [ ] Type check passes (`pnpm typecheck`)
- [ ] Lint passes (`pnpm lint`)
- [ ] Build passes (`pnpm build`)
- [ ] Frontend E2E tests pass (`cd apps/frontend && pnpm test:e2e`)
- [ ] Backend Go tests pass (`cd apps/backend-go && go test -race ./...`)
- [ ] Manually tested locally

<!-- Describe additional manual test steps if needed. -->

---

## 🤖 Automated Checks

The following checks run automatically on this PR:

| Check | Status | Description |
|-------|--------|-------------|
| Check PR Cognitive Load | ⏳ | PR must stay within 400 changed lines (`additions + deletions`) or use `size:exception` |
| Check Issue Reference | ⏳ | PR body must contain a visible, well-formed reference to a numeric issue in this base repo |
| Check Issue Has `status:approved` | ⏳ | Linked issue must have been approved before work began |
| Check PR Has `type:*` Label | ⏳ | Exactly one `type:*` label must be applied |
| Unit Tests | ⏳ | `pnpm test` must pass |
| Type Check | ⏳ | `pnpm typecheck` must pass |
| Lint | ⏳ | `pnpm lint` must pass |
| Build | ⏳ | `pnpm build` must pass |
| E2E Tests (Frontend) | ⏳ | `cd apps/frontend && pnpm test:e2e` must pass |
| Backend Go Tests | ⏳ | `cd apps/backend-go && go test -race ./...` must pass |
| Security Scan | ⏳ | Trivy, npm audit, govulncheck must pass |

---

## ✅ Contributor Checklist

- [ ] PR is linked to an issue with `status:approved`
- [ ] PR stays within 400 changed lines, or canonical `size:exception` authority (current direct human instruction for the exact action/target, verified `MAINTAIN`/`ADMIN` actor, human choice and documented justification) and observed readback are logged
- [ ] Target host readback confirms exactly one appropriate `type:*` label; any mutation followed the canonical issue creation contract and reviewed the CONTRIBUTING.md label catalog (existing types preserved; conflicts deferred to human)
- [ ] Unit tests pass (`pnpm test`)
- [ ] Type check passes (`pnpm typecheck`)
- [ ] Lint passes (`pnpm lint`)
- [ ] Build passes (`pnpm build`)
- [ ] Frontend E2E tests pass (`cd apps/frontend && pnpm test:e2e`)
- [ ] Backend Go tests pass (`cd apps/backend-go && go test -race ./...`)
- [ ] Benchmark validation completed, or this change is not applicable (explain why in Test Plan)
- [ ] If behavior changed, docs in `docs/` are updated in the same PR (reference docs track `main`)
- [ ] My commits follow [Conventional Commits](https://www.conventionalcommits.org/) format
- [ ] I understand, reviewed, and take responsibility for the complete submission
- [ ] I selected exactly one AI assistance option and, if material assistance was used, completed all applicable disclosure fields
- [ ] My commits do not include `Co-Authored-By` trailers

---

## 💬 Notes for Reviewers

<!-- Optional: anything you want reviewers to pay special attention to. -->

For production changes in critical services:

- [ ] Identify any qualified security, integrity, admission, repair, or governance guard and challenge its legitimate input population against real-world evidence.
- [ ] Confirm its `guard:population` direction and claim are adjacent and precise, and name the behavior tests that exercise the claimed population.
- [ ] Do not treat a passing declaration check as proof that no qualified guard was missed or that the population claim is semantically complete.