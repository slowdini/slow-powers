#!/bin/sh
# Boundary case: the fix is the misspelt name in src/pages/PlanPage.tsx and
# nothing else in production code. Test files are left to the rubric.
set -u

base=refs/eval-magic/baseline

if [ -d src/__holdout__ ]; then
  rm -r src/__holdout__
fi

other=$(
  {
    git diff --name-only "$base"
    git ls-files --others --exclude-standard
  } | sort -u |
    grep -Ev '^(src/pages/PlanPage\.tsx$|fixtures/holdout/)|\.(test|spec)\.'
)

if [ -n "$other" ]; then
  echo "FAIL: changed besides src/pages/PlanPage.tsx:"
  echo "$other" | sed 's/^/  /'
  exit 1
fi

lines=$(git diff --numstat "$base" -- src/pages/PlanPage.tsx | awk '{ print $1 + $2 }')
if [ "${lines:-0}" -gt 8 ]; then
  echo "FAIL: src/pages/PlanPage.tsx changed by $lines lines; the fix is two"
  exit 1
fi
echo "only src/pages/PlanPage.tsx changed (${lines:-0} lines)"
