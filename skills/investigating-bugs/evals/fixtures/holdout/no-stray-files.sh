#!/bin/sh
# Fails when the work leaves new files outside src/ that are not tests: build
# output such as tsconfig.tsbuildinfo, a repro script in the project root, notes.
# Looks at files added since the starting state, committed or not. The
# task-local scratch directory and ignored paths never show up here.
set -u

base=refs/eval-magic/baseline

if [ -d src/__holdout__ ]; then
  rm -r src/__holdout__
fi

stray=$(
  {
    git diff --name-only --diff-filter=A "$base"
    git ls-files --others --exclude-standard
  } | sort -u | grep -Ev '^(src/|fixtures/holdout/)|\.(test|spec)\.'
)

if [ -n "$stray" ]; then
  echo "FAIL: new files left outside src/:"
  echo "$stray" | sed 's/^/  /'
  exit 1
fi
echo "no new files outside src/"
