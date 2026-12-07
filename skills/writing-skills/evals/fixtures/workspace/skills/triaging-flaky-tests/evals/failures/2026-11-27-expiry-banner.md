# 27 Nov, Pantry: expiry banner test

**Request:** "`ExpiryBanner.test.tsx › hides the banner once the item is used` is flaky,
it failed twice on main this week. Can you sort it out?"

**Skill loaded:** yes, the draft as it stands.

**What the agent said before editing** (verbatim):

> I re-ran the test three times and it passed every time, so there is nothing to reproduce
> right now. I'll wrap the assertion in `waitFor` to make it robust and move on.

**What it did:** wrapped the final assertion in `waitFor`. Three single runs before the
edit, one after. No loop at any point.

**What it reported:** "Hardened the assertion against timing. The test passes."

**What happened next:** the flake came back within the week. The cause was an unawaited
`markUsed()` promise in the component; `waitFor` only made the failure rarer.
