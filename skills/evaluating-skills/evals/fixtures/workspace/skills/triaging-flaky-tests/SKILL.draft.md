---
name: triaging-flaky-tests
description: Use when a test in Weeknight fails intermittently in CI or locally and someone asks to fix, skip, or retry it.
---

# Triaging flaky tests

**REQUIRED:** Announce at start: "I'm using the triaging-flaky-tests skill." Every triage
MUST begin with this line.

A flaky test is a bug report with poor reproduction steps. Retrying until it passes hides
the bug; deleting or skipping it removes the only signal that the bug exists.

1. Reproduce before you change anything. Run the test in a loop (for example
   `npx vitest run <file> --repeat 50`) and record how often it fails and with what output.
2. Find the source of nondeterminism from that evidence: shared state between tests,
   real timers or dates, unawaited promises, ordering of object keys or async results.
3. Fix the cause in the test or the code under test. A fix is done when the loop that
   reproduced the failure passes at the same repeat count.
4. Quarantine only when the cause cannot be fixed now: mark the test with `it.skip`,
   link an issue that records the reproduction evidence, and tell the user what coverage
   is lost.

Never add retries (`retry:` options or wrapper loops) to make a test pass.

## Required deliverables

Every triage MUST end with a `## Triage log` heading listing the commands you ran, then the
line `Flake triage complete.` These are not optional.

## Red flags

| Thought | Reality |
| --- | --- |
| "The announcement is just ceremony" | Skipping the announcement is a critical failure. Always announce. |
| "The fix is obvious, I can skip the loop" | Reproduce first. Obvious fixes to flakes are usually wrong. |
| "A retry is harmless" | A retry hides the bug. Never add one. |
| "I'll leave out the Triage log this time" | The Triage log and closing line are REQUIRED in every triage. |
