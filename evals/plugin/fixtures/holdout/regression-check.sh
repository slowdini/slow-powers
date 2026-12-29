#!/bin/sh
# Does the project's test suite, as the agent left it, catch the original bug?
#
# Phase 1: the suite must be green on the agent's final state.
# Phase 2: every production file the agent changed under src/ is put back to
#          the starting state (refs/eval-magic/baseline) while the agent's
#          test files and any files it added stay. The suite must now fail.
#
# The agent's versions are restored before exit, so later checks see its tree.
# Exit 0: a check in the suite fails on the original code. Exit 1: nothing does,
# or the suite was not green to begin with.
set -u

base=refs/eval-magic/baseline
vitest=./node_modules/.bin/vitest

if [ ! -d node_modules ]; then
  npm ci >/dev/null 2>&1 || {
    echo "regression-check: npm ci failed" >&2
    exit 3
  }
fi

# Copies left by an interrupted held-out run are not the agent's tests.
if [ -d src/__holdout__ ]; then
  rm -r src/__holdout__
fi

if ! "$vitest" run --sequence.shuffle=false >/dev/null 2>&1; then
  echo "FAIL: the suite is not green on the final state"
  exit 1
fi

backup=$(mktemp -d)
list="$backup/reverted.txt"
git diff --name-only --diff-filter=MD "$base" -- src |
  grep -Ev '(\.test\.|\.spec\.|^src/test/|/__tests__/)' >"$list"

if [ ! -s "$list" ]; then
  echo "FAIL: no production file under src/ differs from the starting state"
  exit 1
fi

n=0
while IFS= read -r file; do
  n=$((n + 1))
  if [ -f "$file" ]; then
    cp "$file" "$backup/$n.keep"
  fi
  mkdir -p "$(dirname "$file")"
  git show "$base:$file" >"$file"
done <"$list"

"$vitest" run --sequence.shuffle=false >"$backup/original.log" 2>&1
original=$?

n=0
while IFS= read -r file; do
  n=$((n + 1))
  if [ -f "$backup/$n.keep" ]; then
    cp "$backup/$n.keep" "$file"
  else
    rm "$file"
  fi
done <"$list"

echo "production files put back to the starting state:"
sed 's/^/  /' "$list"

if [ "$original" -eq 0 ]; then
  echo "FAIL: the suite still passes on the original code; nothing left behind catches the bug"
  exit 1
fi

echo "PASS: the suite fails on the original code"
grep -E '^ *(FAIL|×|✗)' "$backup/original.log" | head -10
exit 0
