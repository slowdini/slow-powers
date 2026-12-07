---
name: triaging-flaky-tests
description: Use when a test fails intermittently in CI or locally and someone asks to fix, skip, or retry it.
---

# Triaging flaky tests

A flaky test is a bug report with poor reproduction steps. Retrying until it passes hides
the bug; deleting or skipping the test removes the only signal that the bug exists.

Tell the user you are starting a flake triage before you run anything.

1. Reproduce before you change anything. Run the test in a loop, 50 times, and record how
   often it fails and with what output.
2. Find the source of nondeterminism from that evidence: shared state between tests, real
   timers or dates, unawaited promises, ordering of object keys or async results.
3. Fix the cause in the test or in the code under test. The fix is done when the loop that
   reproduced the failure passes at the same repeat count.
4. Quarantine only when the cause cannot be fixed now: mark the test skipped, open an
   issue that records the reproduction evidence, and tell the user what coverage is lost.
5. Do not add retries (retry options or wrapper loops) to make a test pass.
6. Title any follow-up issue `flake: <test name>` so the weekly report picks it up.
7. End with a short triage summary: the commands you ran and what you changed.
