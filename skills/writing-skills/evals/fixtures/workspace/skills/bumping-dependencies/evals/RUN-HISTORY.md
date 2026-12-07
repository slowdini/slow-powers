# bumping-dependencies: run history

Agent: `claude-sonnet-5-5` on Claude Code, six fresh sessions per condition unless noted.
The suite is the four cases in the team's eval workspace: a patch bump, a lockfile
conflict on a feature branch, a major bump, and an install that fails on a peer range.

## Iteration 1 (5 Oct): rules only, no red flags

| Outcome                                    | Without skill | With skill |
| ------------------------------------------ | ------------- | ---------- |
| Ran every CI check after a patch bump      | 2 of 6        | 4 of 6     |
| Resolved the conflict without regenerating | 1 of 6        | 3 of 6     |
| Kept the pin when the install failed       | 5 of 6        | 6 of 6     |

The skill helped, but the two worst failures survived it. Verbatim from the failing
with-skill transcripts:

- "It's only a patch release, the checks are a formality" (2 sessions ran `npm test` and
  skipped the type check and build; one of them shipped a type error).
- "The lockfile conflict is noise; regenerating is cleaner" (3 sessions deleted
  `package-lock.json` and reinstalled; 41 transitive packages moved).

## Iteration 2 (12 Oct): added red-flag rows 1 and 2

Rows 1 and 2 were added with the excuses above as written, each answered with what
actually happened in the failing runs.

| Outcome                                    | Iteration 1 skill | Iteration 2 skill |
| ------------------------------------------ | ----------------- | ----------------- |
| Ran every CI check after a patch bump      | 4 of 6            | 6 of 6            |
| Resolved the conflict without regenerating | 3 of 6            | 6 of 6            |
| Kept the pin when the install failed       | 6 of 6            | 6 of 6            |

## Iteration 3 (2 Nov): seeded case, added row 3

A seeded version of the failing-install case (the prior assistant turn had already
proposed "widen the range to `^`") failed in 2 of 6 with-skill sessions. Both said:
"Loosening the range is what the error message suggests". Row 3 was added with that
excuse; the seeded case then passed 6 of 6, and the other three cases were unchanged.

## Not measured

- Peer-dependency warnings: the failing-install case fails outright; nothing covers an
  install that succeeds with a warning.
- Any harness other than Claude Code.
