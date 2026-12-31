#!/bin/bash
# pr-precheck.sh - Run this before creating any PR
# Validates all PR rules before creation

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
# Handle empty TOTAL (no changes)
if [ -z "$TOTAL" ] || [ "$TOTAL" = "" ]; then
  TOTAL=0
fi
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