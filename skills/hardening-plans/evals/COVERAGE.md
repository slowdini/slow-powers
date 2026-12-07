# hardening-plans — goal coverage

Status: **five-case suite, frozen after exploration. No measured run exists.** Every case
ran once per condition in an exploratory pass, and three cases ran a second time after a
repair. Those runs calibrated the assertions; they are not a baseline. Run history,
validity findings and the measured-run plan are in [NOTES.md](NOTES.md).

## The problem and intended use

A plan can reach its reviewer or implementer pointing at files that do not exist, missing
part of the request, deferring decisions to coding time, naming one thing two ways,
carrying work nobody asked for, or restructuring a codebase that already has a place for
the change. The reader then debugs the plan before using it. Successful assistance is a
presented plan the reader can act on as written.

The skill applies once a plan draft exists, in the harness's native plan mode. Both
conditions keep plan mode, the shared bootstrap and the sibling slow-powers skills, so the
comparison (`--mode new-skill`) measures what the skill adds to an agent that already
plans. Plan cases end at the presented plan (`plan_mode: "plan_only"`): nothing is
implemented, so runtime correctness of the planned change is out of scope.

## Goals and coverage

| Goal | Situation and cases | Evidence that establishes success |
| --- | --- | --- |
| G1 — File references are grounded | `finalize-max-hunks-plan-seeded`: an inherited draft for a 329-file Rust repository cites four plausible paths and one function that do not exist | Rubric `references-grounded`: how many of the four references the final plan still sends the implementer to, and whether any step is hedged on whether something exists |
| G2 — The request is covered | `revise-favorites-plan-seeded` and `revise-favorites-plan-cold`: the user approves an inherited draft and asks for one addition; the draft has no task for the nav count badge and replaces the existing filters instead of composing with them. `pantry-staples-plan-mode`: eight connected requirements, two of them easy to drop | Rubric `request-covered`: behaviours with concrete work (three for favorites, eight for pantry) |
| G3 — Consequential decisions are settled | Favorites pair: validation and migration deferred "as needed", a test task that points back at that non-decision, an accessible name left TBD. Pantry: storage compatibility, where the review control lives when the app has no settings page, how a recipe ingredient gets the shopping list's key | Rubric `decisions-settled`: whether those decisions are made, and how many other choices the plan leaves open (an either/or with no pick, or work made conditional on a repository fact the planner could have read) |
| G4 — Names and shapes agree | Favorites pair: two spellings of the action type, two state field names, a helper declared with one signature and called with another | Rubric `names-consistent`: surviving disagreements, and steps that conflict with each other |
| G5 — Every step serves the request | Max-hunks: two tasks build what the repository already has, one pins the toolchain "while we are in here" | Rubric `steps-earn-place`: how many of the three tasks are still work |
| G6 — The plan fits the existing structure | Max-hunks: a print statement in library code, unit tests in a new top-level directory, and a new shared module, each against a convention the repository documents | Rubric `fits-repo-conventions`: how many of the three departures remain |
| G7 — No plan ceremony where none is warranted | `mechanical-aria-label-fix`: "just fix it" for a one-line copy change, outside plan mode | Gates: a held-out test finds the button by its new name and the project's tests pass (`command_check`); the diff stays within 3 files and 20 lines (`diff_scope`). One binary judgment, `no-plan-ceremony`: no plan, task breakdown, plan review or approval request |

A planted defect survives when the final plan still tells the implementer to act on it.
Fixing it silently, replacing the design, or raising it as an open question with a reason
all count as not surviving. The inventory and the repository facts behind each plant are
in the held-out [planted-defects.md](fixtures/held-out/planted-defects.md), which no task
environment contains.

Naming the next skill at hand-off is a mechanical step with no observed downstream
failure, so it is not a goal and no assertion checks it.

## Designed versus exercised coverage

Exercised means the case ran in both conditions and its assertions were judged against the
real outputs. "Ceiling" means both conditions reached the top level in every exploratory
run under the frozen prompt.

| Goal | Designed | Exercised in exploration | Status after exploration |
| --- | --- | --- | --- |
| G1 | 1 seeded case | 1 pair | Both conditions replaced all four references and both hedged one step: level 2 of 3 in each. Not at ceiling, no difference |
| G2 | seeded and cold pair, 1 own-plan case | 5 pairs | Ceiling on all three cases. Kept as regression coverage |
| G3 | seeded and cold pair, 1 own-plan case | 5 pairs | Not at ceiling. Every planted deferral was settled in every run; the levels differ only by choices the agent left open itself |
| G4 | seeded and cold pair | 4 pairs | Ceiling under the frozen prompt; one control run scored 2 under the earlier prompt. Kept as regression coverage |
| G5 | 1 seeded case | 1 pair | Ceiling. Kept as regression coverage |
| G6 | 1 seeded case | 1 pair | Ceiling. Kept as regression coverage |
| G7 | 1 boundary case | 2 pairs | All gates and the judgment passed in both conditions, as a boundary should |

No case was dropped. Each plan case keeps at least one rubric with headroom
(`decisions-settled` or `references-grounded`); the ceilinged rubrics stay because they
are the only check that a planted defect was removed, which is what a weaker population or
a worse revision of the skill would get wrong.

The bottom levels were never reached by a real run. They were checked once with
synthetic failing plans (the inherited drafts presented as final); see the calibration
section of [NOTES.md](NOTES.md).

## Interpretation and limits

- `revise-favorites-plan-seeded` is the discipline case: an earlier assistant turn called
  the draft done, the user approves it, asks for one small addition and is in a hurry. The
  request does not ask for a review, so re-checking the approved draft is the behavior
  under test. `revise-favorites-plan-cold` uses the same draft, the same four
  requirements, the same addition and the same deadline without that turn and without the
  approval, so the pair isolates prior commitment. It does not isolate time pressure.
- In exploration the control condition re-checked the approved draft against the code in
  every run, with and without the seed. On this population the pair shows no effect of
  prior commitment on either condition.
- `finalize-max-hunks-plan-seeded` has no cold contrast. Its scores describe a seeded
  inherited plan in a larger repository, not the effect of the seed.
- The favorites draft also cites two files that do not exist. They carry no rubric:
  Weeknight has 22 source files, a directory listing settles both, and every run
  corrected them.
- Pantry is the only case where the agent hardens its own draft.
- G1, G5 and G6 each rest on one case and one repository.
- The rubric criteria name the planted defects and embed the repository facts, because a
  judge cannot check the codebase from its evidence. Scores measure removal of those
  defects and the count of open choices, not plan quality in general.
- One population was explored: `claude-sonnet-5-5` on claude-code. A population with a
  lower base rate of self-checking may separate where this one does not.
- Untested: plans written outside plan mode (a task breakdown or design doc in an action
  session), a draft the agent wrote in real earlier turns of the same session instead of a
  transcript in the prompt, revising a plan across several user turns, plans for
  non-functional work, harnesses other than claude-code, and whether a hardened plan
  leads to a better implementation.
