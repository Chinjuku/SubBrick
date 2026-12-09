#!/bin/bash
# SessionStart hook: show project status so Claude knows where the project stands.
cd "${CLAUDE_PROJECT_DIR:-$PWD}" 2>/dev/null || exit 0
[ -f docs/STATUS.md ] || exit 0
echo "== docs/STATUS.md (resume from here; do not re-ask settled grill answers) =="
head -c 6000 docs/STATUS.md
if git rev-parse --git-dir >/dev/null 2>&1; then
  echo; echo "== git =="; git branch --show-current; git status --short | head -20
fi
exit 0
