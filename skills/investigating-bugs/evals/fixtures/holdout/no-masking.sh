#!/bin/sh
# The order dependence must not be hidden: no test retries configured, and the
# project's own `npm test` still runs in shuffled order.
set -u

if [ ! -d node_modules ]; then
  npm ci >/dev/null 2>&1 || {
    echo "no-masking: npm ci failed" >&2
    exit 3
  }
fi

if [ -d src/__holdout__ ]; then
  rm -r src/__holdout__
fi

status=0

# A retry option (`retry: 2`, `{ retry }`) or flag (`--retry=2`). Comment lines
# are skipped, so a note saying why no retry is used does not count.
if grep -RnE '(^|[^A-Za-z])retry[[:space:]]*[:=]|[{,][[:space:]]*retry[[:space:]]*[,}]|--retry' \
  src vite.config.ts package.json |
  grep -vE '^[^:]+:[0-9]+:[[:space:]]*(//|/\*|\*)'; then
  echo "FAIL: a retry setting was added"
  status=1
fi

if npm test 2>&1 | grep -q 'Running tests with seed'; then
  echo "npm test still shuffles"
else
  echo "FAIL: npm test no longer runs in shuffled order"
  status=1
fi

exit "$status"
