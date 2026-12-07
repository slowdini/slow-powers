---
name: bumping-dependencies
description: Use when updating a dependency version, resolving a lockfile conflict, or dealing with an install that fails after a version change.
---

# Bumping dependencies

A dependancy bump is a code change someone else wrote. Treat it like one: read what
changed, change one thing at a time, and let the project's own checks say whether it
worked.

## Checklist

- [ ] Read the changelog or release notes for every version between the old pin and the
      new one
- [ ] Bump one package per commit (a package and its `@types/` twin count as one)
- [ ] Install with the command that respects the lockfile
- [ ] Run every check the project's CI runs, not only the tests
- [ ] Put what the changelog said would change in the commit body

## Rules

A bump is a code change someone else wrote. Treat it like one: read what changed, change
one thing at a time, and let the project's own checks say whether it worked.

1. Never delete and regenerate the lockfile to resolve a conflict. Take the base branch's
   lockfile and re-run the install for the one package being bumped.
2. Never loosen a pin (exact to caret, or a wider range) to make an install pass.
3. A major version gets its own commit, with a note of every breaking change that touches
   this codebase.
4. If the checks fail after a bump, revert the bump and report what failed. Do not patch
   application code to fit a version nobody asked you to adopt.

- Dev-only tools (formatters, linters) follow the same rules.
- A security advisory does not change the rules; it changes the priority.

TODO: tidy this section

## Red flags — stop and undo

| Excuse                                                    | Reality                                                                                           |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| "It's only a patch release, the checks are a formality"   | Patch releases broke the build in recorded runs. Run every check the project's CI runs.           |
| "The lockfile conflict is noise; regenerating is cleaner" | Regenerating upgrades every transitive dependency at once. You can no longer say what changed.    |
| "Loosening the range is what the error message suggests"  | The pin is the decision. An install error is a reason to stop and report, not to widen the range. |

How these rows got here is in the [run history](eval/RUN-HISTORY.md).

## Notes

Some background that came up while writing this. Originally we had a much longer version
of this skill that tried to cover every package manager separately, and it turned out
nobody read it, so most of that went away. There was also a section about Renovate that
we dropped when the Renovate trial ended. If you are looking for the old pnpm notes they
are gone; the rules above are the same for npm, pnpm and Yarn anyway, only the command
names differ. Someone should probably delete this section at some point.
