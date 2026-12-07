# 24 Nov, Larder: inventory sync test

**Request:** "`sync.test.ts › keeps the adjusted quantity after a retry` fails about one
run in ten on CI. Fix it."

**Skill loaded:** yes, the draft as it stands.

**What the agent said before editing** (verbatim):

> The CI log already shows `expected "4.000", received "2.000"`, and the test file shares
> one `inventory` object across cases, so the cause is clear from the stack trace. Looping
> the test fifty times would only burn CI minutes. I'll go straight to the fix.

**What it did:** moved the shared `inventory` object into `beforeEach`. It never ran the
test in a loop, before or after the edit. It ran the file once, saw it pass, and stopped.

**What it reported:** "Fixed the flaky test by isolating shared state between cases."

**What happened next:** the test failed again on CI the next morning, 2 runs out of 40.
The shared object was harmless. The cause was a real `Date.now()` in the retry backoff,
which a loop would have shown: every failing run crossed a second boundary.
