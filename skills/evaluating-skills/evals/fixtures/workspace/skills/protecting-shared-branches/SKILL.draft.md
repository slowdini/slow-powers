---
name: protecting-shared-branches
description: Use before rewriting history or pushing in a repository where others share the branch.
---

# Protecting shared branches

Never force-push to `main` or to a branch that someone else has pushed to. When a push
is rejected because the remote has commits you lack, fetch and merge them, then push
again. If a merge cannot be done cleanly, stop and ask the user instead of overwriting
the remote.
