---
name: writing-changelogs
description: Use when adding a release entry to CHANGELOG.md for Weeknight from a set of merged changes.
---

# Writing changelogs

A changelog entry tells a Weeknight user what is different for them after they update.
It is not a commit log.

- Describe each change by its effect on someone using the app: what they can now do,
  what stopped going wrong, what looks or behaves differently.
- Leave out changes with no user-visible effect, such as refactors, test-only changes,
  and dependency bumps that change nothing in the app.
- Put anything that can lose or reset saved data, or that changes how an existing
  feature behaves without the user asking, under a **Breaking** heading at the top of
  the entry, with what the user should do about it.
- Group the rest under **Added**, **Changed** and **Fixed**.
- When several merged changes fix the same problem for the user, write them as one line.
- Keep each line to one sentence in plain words. Name screens and controls as the user
  sees them, not by component or file name.
