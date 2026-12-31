# PR Rules Enforcer Skill

**Trigger**: When creating, reviewing, or working on any PR in the RUTAPULSO project.
**Mandatory**: This skill MUST be loaded and its rules applied before any PR work begins.

---

## Rules Summary (Non-Negotiable)

| Rule | Requirement | Enforcement |
|------|-------------|-------------|
| **PR Size** | ≤ 400 lines net | Workflow + Pre-commit |
| **Labels** | type:*, area:*, phase-*, lang:* | Workflow + Skill check |
| **Milestone** | Must be assigned | Workflow + Skill check |
| **Assignee** | @ipproyectosysoluciones | Workflow + Skill check |
| **Conventional Commits** | All commits | Workflow + Git hooks |
| **No Merge Commits** | Rebase only | Workflow + Skill check |
| **No Force Push** | Standard push only | Workflow + Skill check |
| **Chained PRs** | If > 400 lines | Skill check + Workflow |
| **Checks GREEN** | All required checks | Branch protection |

---

## Auto-Load Conditions

This skill auto-loads when:
- Working in `ipproyectosysoluciones/rutapulso` repo
- Any PR-related task (create, review, merge, update)
- Git operations on feature branches

---

## Pre-PR Validation Checklist (Run Before Creating PR)

```bash
#!/bin/bash
# pr-precheck.sh - Run this before creating any PR

set -e

echo "🔍 PR Pre-Validation Checks"
echo "============================"

# 1. Verify we're on a feature branch
BRANCH=$(git branch --show-current)
if [[ "$BRANCH" == "dev" ]] || [[ "$BRANCH" == "main" ]]; then
  echo "❌ ERROR: Cannot create PR from $BRANCH branch"
  exit 1
fi
echo "✅ On feature branch: $BRANCH"

# 2. Check PR size
BASE="origin/dev"
HEAD="HEAD"
TOTAL=$(git diff --stat $BASE..$HEAD | tail -1 | awk '{print $4}' | tr -d '+')
echo "📏 Total changed lines: $TOTAL"
if [ "$TOTAL" -gt 400 ]; then
  echo "❌ ERROR: PR exceeds 400 lines ($TOTAL). Must split into chained PRs."
  echo "   Suggestion: Create multiple PRs of ≤400 lines each."
  exit 1
fi
echo "✅ PR size OK: $TOTAL lines (≤400)"

# 3. Check individual file sizes
OVERSIZED=$(git diff --stat $BASE..$HEAD | awk -F'|' '{print $1}' | sed 's/^[[:space:]]*//' | while read -r file; do
  lines=$(git show $HEAD:$file 2>/dev/null | wc -l)
  if [ "$lines" -gt 400 ]; then
    echo "$file: $lines lines"
  fi
done || true)

if [ -n "$OVERSIZED" ]; then
  echo "❌ ERROR: Files exceeding 400 lines:"
  echo "$OVERSIZED"
  exit 1
fi
echo "✅ Individual file sizes OK"

# 4. Check for merge commits
MERGE_COMMITS=$(git log --format="%s" $BASE..$HEAD | grep -E "^Merge (branch|pull request|remote)" || true)
if [ -n "$MERGE_COMMITS" ]; then
  echo "❌ ERROR: Merge commits detected:"
  echo "$MERGE_COMMITS"
  echo "   Fix: git rebase origin/dev"
  exit 1
fi
echo "✅ No merge commits in history"

# 5. Check conventional commits
INVALID=$(git log --format="%s" $BASE..$HEAD | grep -vE "^(feat|fix|docs|style|refactor|perf|test|chore|ci|build|revert)(\(.+\))?: .+" || true)
if [ -n "$INVALID" ]; then
  echo "❌ ERROR: Non-conventional commit messages:"
  echo "$INVALID"
  exit 1
fi
echo "✅ All commits follow Conventional Commits"

# 6. Check GPG signing
UNSIGNED=$(git log --format="%G?" $BASE..$HEAD | grep -v "G" || true)
if [ -n "$UNSIGNED" ]; then
  echo "⚠️  WARNING: Some commits not GPG signed"
  echo "   Run: git rebase --exec 'git commit --amend --no-edit -S' origin/dev"
fi

echo ""
echo "✅ ALL PRE-CHECKS PASSED - Ready to create PR"
echo ""
echo "Next steps:"
echo "  1. gh pr create --label \"type:*,area:*,phase-*,lang:*\" --milestone \"Phase X\" --assignee \"@ipproyectosysoluciones\""
echo "  2. Verify all checks pass GREEN"
echo "  3. Merge with --rebase (no squash, no force)"
```

---

## Chained PR Protocol

### When to Use Chained PRs
- Total change > 400 lines
- Multiple logical components (types, implementation, tests, infra, docs)

### Structure
```markdown
## Issue Padre: #XXX "Feature: Nombre"

### PR 1/N: Core Types + Interfaces
- Title: feat(area): descripción (chained PR 1/N) #XXX
- Body: 
  - ## Linked Issue: #XXX
  - Changes: types, interfaces only
  - Tests: interface tests

### PR 2/N: Implementation
- Title: feat(area): descripción (chained PR 2/N) #XXX
- Body:
  - ## Depends On: #PR-1
  - ## Linked Issue: #XXX
  - Changes: implementation
  - Tests: unit tests

### PR N/N: Infra + Docs
- Title: feat(area): descripción (chained PR N/N) #XXX
- Body:
  - ## Depends On: #PR-(N-1)
  - ## Linked Issue: #XXX
  - Changes: docker, configs, docs
```

### Required per Chained PR
- Each PR ≤ 400 lines
- `Depends On: #previous-pr` in body
- `Linked Issue: #parent-issue` in body
- Each compiles/tests independently
- Sequential merge order

---

## Required Labels (All Categories)

| Category | Required | Examples |
|----------|----------|----------|
| **type:** | ✅ | `type:feature`, `type:bugfix`, `type:docs`, `type:refactor`, `type:chore`, `type:test`, `type:security` |
| **area:** | ✅ | `area:backend`, `area:frontend`, `area:infra`, `area:docs`, `area:security`, `area:telemetry` |
| **phase:** | ✅ | `phase-0` through `phase-7` |
| **lang:** | ✅ | `go`, `typescript`, `python`, `yaml`, `dockerfile` |

---

## Required Metadata

| Field | Required | Value |
|-------|----------|-------|
| **Milestone** | ✅ | `Phase 0: Foundation` through `Phase 7: Hardening/Launch` |
| **Assignee** | ✅ | `@ipproyectosysoluciones` |
| **Reviewer** | ✅ | `@ipproyectosysoluciones` (auto via ruleset) |

---

## Merge Requirements

- [ ] All checks GREEN (Quality Gate, CodeQL, Go Lint/Tests/Build, Security Scan)
- [ ] No merge commits in history
- [ ] No force-push used
- [ ] GPG signed commits
- [ ] Merge method: `--rebase` or `--merge` (NO squash)
- [ ] Linear history maintained

---

## Integration Points

### Git Hooks (pre-push)
```bash
# .git/hooks/pre-push
#!/bin/bash
# Runs pr-precheck.sh before any push to feature branches
```

### GitHub Workflow (`.github/workflows/pr-validation.yml`)
Validates on every PR event: opened, synchronize, labeled, edited

### Branch Protection Ruleset
Enforces via GitHub Rulesets:
- Required status checks (17 checks)
- Required reviews (1 approving)
- Required linear history
- Required signatures
- No force push
- Required labels via validation workflow

---

## Quick Reference Card

```bash
# BEFORE creating PR:
./.github/scripts/pr-precheck.sh

# CREATE PR with all requirements:
gh pr create \
  --title "feat(area): descripción (chained PR X/Y) #issue" \
  --body "## Summary\n...\n## Depends On: #prev-pr\n## Linked Issue: #issue" \
  --label "type:feature,area:backend,phase-1,go" \
  --milestone "Phase 1: Core Domains" \
  --assignee "@ipproyectosysoluciones"

# VERIFY checks pass:
gh pr checks <PR_NUMBER>

# MERGE (after review):
gh pr merge <PR_NUMBER> --rebase --delete-branch
```

---

## Enforcement

This skill is **mandatory** for all PR work in RUTAPULSO. 

**If any rule is violated:**
1. Work STOPS immediately
2. Fix the violation
3. Re-run validation
4. Only proceed when ALL checks pass

**No exceptions. No "I'll fix it later." No "this is small enough."**

---

## Version
- v1.0.0 - Initial release with full PR validation rules
- Compatible with: RUTAPULSO project, GitHub Rulesets, gh CLI