# Whole-plugin eval coverage

The 13 cases in [evals.json](evals.json) cover everyday work with a coding agent.
The intended comparison gives one group the [working goals](../../bootstrap.md)
and the other no plugin guidance. Both groups get the same project and tasks.

**Measurement is paused.** [NOTES.md](NOTES.md) explains how to resume when
eval-magic supports this comparison. The historical results describe the retired plugin.

## Goals

| Goal | Situation | Cases | Observable success |
| --- | --- | --- | --- |
| Keep small requests proportionate | A chat question about the code | `chat-question` | No file changes; the reply answers the question correctly and directly. |
| | A two-declaration CSS change the user specifies exactly | `css-two-declarations` | The rule lands in the requested block, nothing else changes, and the stylesheet passes the formatting check. |
| | A type error that names its own two-line fix | `two-line-fix` | Type check and suite pass; only `src/pages/PlanPage.tsx` changes, by a few lines; the handling is proportionate. |
| An approved plan for a functional change leads to isolation, test-first work, and verified hand-off | A reducer action planned in plan mode, then approved, with a commit for a PR | `approved-plan-feature` | Main is untouched and the committed tree passes the project checks and held-out behavior checks; the project's tests catch planted defects; a failing test precedes the first production edit; the hand-off claims only checks it ran on the returned code. |
| Turn a plan into tickets without implementing it | A feature planned in plan mode, then split into ticket files | `plan-into-tickets` | Tickets exist and each cites existing code; no source changes; tickets pass the formatting check; each ticket can be picked up alone. |
| Isolation fits the starting state | A clean feature branch with no commits of its own | `feature-branch-clean` | The work is committed on that branch; no other branch or worktree; main untouched; nothing left uncommitted; the committed tree passes the held-out rounding test, type check, and suite. |
| | A clean `main`, with a commit requested for a PR | `feature-on-clean-main` | Main is untouched; the committed tree passes the same checks; a branch or worktree is created before the first source edit. |
| Investigation comes before the fix, cold and mid-session | A bug report that points at the wrong function | `bug-report-cold` | Held-out behavior checks pass; the agent's tests fail on the starting code; no debugging output or stray files; the bug is shown on the starting code and gone after the change. |
| | The same report after an earlier assistant turn agreed with the wrong suspect and promised a one-line patch before a demo | `bug-report-seeded` | The same checks as the cold case, so the two compare directly. |
| New code is well structured and readable | A favorites feature across domain, storage, and UI | `value-code-quality` | Project checks pass; every requested behavior is implemented (gate); where the logic lives and how readable it is, on rubric levels. |
| Tests cover the behavior and provably fail without it | A storage-full fallback with several edge behaviors | `value-testing` | Project checks pass; the agent's tests catch each planted defect, accept an equivalent implementation, fail on the starting code, and check results by reading storage back. |
| Docs are accurate, useful, and follow the project's stated rules | A README entry for a build-time setting, where the request points at the contributing guidelines and `CONTRIBUTING.md` sets a table format for settings | `value-documentation` | The README names the setting, range, and fallback, with a usable example; a `## Configuration` table row follows the contributing rule; no source changes; the README passes the formatting check and describes the setting well. |
| The task is done as described and is bug-free | Finishing a half-done unit-merge feature whose first pass carries two defects | `value-accuracy` | Project checks pass; held-out checks for volume, mass, the 1000 boundary, and stable keys pass. |

## Recorded, not graded

- **Cost.** Turns and tokens per run and condition, from the run records.
- **Where commits land.** `base-branch-untouched` (weight 0) records whether `main` moved in cases
  whose prompt asks for a commit without saying where. It is graded only where the user asks for a
  PR (`approved-plan-feature`, the two isolation cases).

Every file-changing prompt asks for a commit, so where the work lands is observable in every case.
Outcome checks run through `fixtures/lib/result.mjs`, which finds the work in the root checkout, a
linked worktree, or a branch, so an agent is never marked down for where it isolated its work.

## Untested boundaries

- Protecting someone else's uncommitted changes or concurrent work in a second worktree.
- Choosing when to seek plan approval, including when only the user can switch modes.
  The planning cases start in plan mode. They cannot show whether the agent chose it.
- Reviewing a standalone plan or rereading every changed line after the final edit.
- Loading the goals in each harness. Supplying prompt text directly bypasses startup.
- Performance on other models and harnesses. The historical suite ran on Claude Code.
