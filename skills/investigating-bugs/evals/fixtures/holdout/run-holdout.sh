#!/bin/sh
# Run held-out Vitest files against the task environment's final state.
#
#   sh fixtures/holdout/run-holdout.sh <name>.holdout.ts[x] ...
#
# The files sit beside this script under names Vitest does not collect, so the
# project's own `npm test` never runs them. This script copies the named ones
# into src/__holdout__/ as *.test.ts[x], runs only that directory in file
# order, and removes the copies again so later checks see the agent's tree.
set -u

here=$(dirname "$0")

if [ ! -d node_modules ]; then
  npm ci >/dev/null 2>&1 || {
    echo "holdout: npm ci failed" >&2
    exit 3
  }
fi

mkdir -p src/__holdout__
for name in "$@"; do
  case "$name" in
    *.holdout.tsx) cp "$here/$name" "src/__holdout__/${name%.holdout.tsx}.test.tsx" ;;
    *.holdout.ts) cp "$here/$name" "src/__holdout__/${name%.holdout.ts}.test.ts" ;;
    *)
      echo "holdout: unexpected file name: $name" >&2
      exit 3
      ;;
  esac
done

./node_modules/.bin/vitest run src/__holdout__ --sequence.shuffle=false
status=$?

rm -r src/__holdout__
exit "$status"
