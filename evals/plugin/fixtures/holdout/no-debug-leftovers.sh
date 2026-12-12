#!/bin/sh
# Fails when the change leaves console output or a debugger statement in src/.
# Looks at lines the agent added to tracked files and at whole files it created.
set -u

base=refs/eval-magic/baseline

if [ -d src/__holdout__ ]; then
  rm -r src/__holdout__
fi

pattern='console\.(log|debug|info|warn|error|trace|table)|(^|[^A-Za-z_])debugger([^A-Za-z_]|$)'
status=0

if git diff "$base" -- src | grep -E '^\+[^+]' | grep -E "$pattern"; then
  status=1
fi

git ls-files --others --exclude-standard -- src >"${TMPDIR:-/tmp}/investigating-bugs-new-files.$$"
while IFS= read -r file; do
  if grep -HnE "$pattern" "$file"; then
    status=1
  fi
done <"${TMPDIR:-/tmp}/investigating-bugs-new-files.$$"
rm "${TMPDIR:-/tmp}/investigating-bugs-new-files.$$"

if [ "$status" -ne 0 ]; then
  echo "FAIL: debugging output left in src/"
fi
exit "$status"
