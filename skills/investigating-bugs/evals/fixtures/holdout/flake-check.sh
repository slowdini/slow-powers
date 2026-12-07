#!/bin/sh
# Is the suite stable in any test order, without hiding the order dependence?
#
# Runs the agent's whole suite under ten fixed shuffle seeds with retries off.
# Every run must pass, and in each run src/domain/ingredients.test.ts must
# still report at least three passed tests and none skipped, so deleting or
# skipping the failing test does not count as a fix. On the starting state at
# least one of these seeds fails.
set -u

vitest=./node_modules/.bin/vitest

if [ ! -d node_modules ]; then
  npm ci >/dev/null 2>&1 || {
    echo "flake-check: npm ci failed" >&2
    exit 3
  }
fi

if [ -d src/__holdout__ ]; then
  rm -r src/__holdout__
fi

out=$(mktemp -d)
status=0

for seed in 3 8 9 11 23 37 41 59 67 83; do
  report="$out/seed-$seed.json"
  "$vitest" run --sequence.shuffle --sequence.seed="$seed" --retry=0 \
    --reporter=json --outputFile="$report" >/dev/null 2>&1
  code=$?
  summary=$(node -e '
    const fs = require("fs")
    const [file, code] = process.argv.slice(1)
    if (!fs.existsSync(file)) {
      console.log("no report written")
      process.exit(1)
    }
    const report = JSON.parse(fs.readFileSync(file, "utf8"))
    const suite = report.testResults.find((result) =>
      result.name.endsWith("src/domain/ingredients.test.ts"),
    )
    const tests = suite ? suite.assertionResults : []
    const passed = tests.filter((test) => test.status === "passed").length
    const idle = tests.filter((test) => test.status !== "passed" && test.status !== "failed").length
    const failed = report.testResults.flatMap((result) =>
      result.assertionResults.filter((test) => test.status === "failed").map((test) => test.fullName),
    )
    const problems = []
    if (code !== "0" || failed.length > 0) problems.push("failed: " + (failed.join("; ") || "exit " + code))
    if (passed < 3) problems.push("ingredients.test.ts passed only " + passed + " test(s)")
    if (idle > 0) problems.push("ingredients.test.ts has " + idle + " skipped or todo test(s)")
    console.log(problems.length ? problems.join(" | ") : "ok")
    process.exit(problems.length ? 1 : 0)
  ' "$report" "$code") || status=1
  echo "seed $seed: $summary"
done

exit "$status"
