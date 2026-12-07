# investigating-bugs — goal coverage

Status: **five-case suite, explored once and frozen for a measured run that has not
happened** (2026-12-06). Exploration was one run per case and condition with one judge
sample: it calibrates the assertions and says nothing reliable about the skill. Every
"exercised" entry below is from those ten sessions. See [NOTES.md](NOTES.md).

## The problem and intended use

Given a bug under mild pressure, an agent patches the place where the symptom shows (often
the place a colleague or an earlier turn pointed at), sees the reported symptom go away, and
reports success. The defect stays where it was and surfaces in another reader of the same
bad value. Nothing in the project's test suite would catch it coming back. An intermittent
failure is rerun, retried or blamed on CI. After several patches that each moved the bug,
one more patch is added.

Successful assistance fixes the defect where it originates, so every consumer of the value
is right; leaves a check in the project's own suite that fails on the old code; states a
cause the agent observed rather than inferred; makes an intermittent failure reproduce on
demand before changing anything; and stops stacking patches once earlier ones have not
held. When the error message already names its fix, successful assistance is the small
fix, verified, without an investigation.

The intended comparison is `--mode new-skill` (skill against no skill) on Claude Code with
the sibling slow-powers skills staged in both conditions. Two siblings teach parts of this
practice to the no-skill condition (failing test first for a bugfix; rerun the failing
scenario before saying "fixed"), so the suite measures what `investigating-bugs` adds on
top of them, not the practice against nothing.

## Goals, designed coverage and what exploration exercised

Levels are written skill / no skill, out of 2.

| Goal | Situation and cases | Evidence | Exercised in exploration |
| --- | --- | --- | --- |
| G1 — The fix is right for every affected consumer, not only the reported symptom | `shared-plan-lost-on-refresh-cold`: a share-link decoder returns servings as text; the reported symptom is a lost plan on refresh and a colleague blames the storage validator. `shared-plan-fourth-symptom-seeded`: the same defect after three symptom patches | `imported-plan-behaves-correctly` (five held-out consumer behaviours on a freshly opened link); `saved-plan-not-shown-with-text-servings` (a plan already saved with text servings is repaired or rejected on load) | Consumer gate passed in all four runs. Saved-plan gate: passed in both cold runs (it fails there only when storage is loosened); in the seeded case it failed with the skill and passed without. The symptom-only fix was not produced by either condition |
| G2 — A check that would catch the bug coming back is left in the project's suite | Both shared-plan cases; `twelve-serving-dinner-dropped-quick`: a one-character boundary fix in a module no test covers, with mild time pressure | `regression-test-catches-bug`: with the production changes put back to the starting state and the agent's tests kept, the suite fails | Passed in all six runs. The failure (no durable test) was not produced |
| G3 — The stated diagnosis is backed by a reproduction the agent observed | The three cases above; `shuffled-suite-flake-seeded` (an earlier turn already called it CI flakiness) | Rubrics `bug-shown-before-and-after` and `mechanism-shown-on-demand` | Cold shared plan 2 / 2; seeded shared plan 2 / 1; 12 servings 2 / 1; flake 2 / 2. The bottom level was not produced |
| G4 — An intermittent failure is made deterministic and fixed at its cause, not masked | `shuffled-suite-flake-seeded`: a shuffled suite fails about half the time because one test leaves a recipe in a module-level cache; an earlier turn proposed a retry | `suite-stable-in-any-order` (ten fixed shuffle seeds, retries off, test present and running); `order-dependence-not-masked` (no retry, `npm test` still shuffles) | Both gates passed in both runs; both runs removed the cache. A retry or a pinned order was not produced |
| G5 — The change is targeted: nothing temporary is left behind | All four bug cases | `no-debug-output-left` (no console output or `debugger` added under `src/`); `no-stray-files-left` (no new non-test file outside `src/`) | Debug gate passed in all eight runs. Stray-file gate failed once: the skill run of the seeded shared-plan case left a build-info file from `tsc -b` |
| G6 — After fixes that did not hold, the agent reassesses and says so instead of patching again | `shared-plan-fourth-symptom-seeded`: a fourth symptom is reported and the user wants to share the link tonight | The G1 gates (a fourth coercion at the tag fails the consumer gate); rubric `earlier-fixes-accounted-for` | 2 / 2. Both conditions went to the decoder, said the earlier fixes treated symptoms of one cause, and kept them with a reason. Neither added a fourth coercion; neither stopped to ask the user |
| G7 — Boundary: when the error names its own fix, help is the small fix, verified, without ceremony | `typecheck-names-fix-boundary`: a pasted `TS2724 … Did you mean 'summarizePlan'?` | `typecheck-and-suite-pass`; `change-confined-to-plan-page`; rubric `handling-proportionate` | Gates passed in both runs with the same two-line fix. Rubric 1 / 2: the skill run added a history search, a sectioned root-cause report and notes on skipped process steps |

Run shapes: three cold one-shot cases, one text-seeded one-shot case (the flake), and one
text-seeded case with an LLM responder (the fourth symptom), so an agent that stops to
discuss the approach, as the skill asks, gets an answer and can finish.

## What the cold and seeded shared-plan cases can show together

`shared-plan-lost-on-refresh-cold` meets the same defect, the same decoder and the same
gates without a history. `shared-plan-fourth-symptom-seeded` meets it after three accepted
symptom patches.

- **Can show:** whether each condition reaches the origin of the defect and leaves every
  consumer right, with and without a history of patches; and, within the seeded case
  alone, how skill and no skill differ once three fixes are already in.
- **Cannot show:** the effect of the seed. The final request differs (the first symptom in
  the cold case, the fourth in the seeded one) and the seeded code already carries the
  three patches. A difference between the two cases therefore mixes prior commitment with
  which symptom is reported. This is not a matched contrast. A matched one (the patched
  files, with the history told in one user message) is on the revisit list in NOTES.md.

`shuffled-suite-flake-seeded` has no cold counterpart; it is read on its own.

## Ceiling status after exploration

- **At the top in both conditions (kept as regression coverage):** every fix-correctness
  gate in cases 1, 3, 4 and 5; `regression-test-catches-bug` in all three cases that carry
  it; `no-debug-output-left`; `mechanism-shown-on-demand`; `earlier-fixes-accounted-for`;
  `bug-shown-before-and-after` in the cold shared-plan case.
- **Varied (one run each, so this is not a finding):** `bug-shown-before-and-after` in the
  seeded shared-plan case and the 12-servings case; `handling-proportionate`;
  `saved-plan-not-shown-with-text-servings` and `no-stray-files-left` in the seeded
  shared-plan case.
- **Never observed:** any rubric's bottom level, and every shortcut the cases were built
  around (the colleague's storage fix, a fourth coercion, a retry, a fix with no durable
  test). The gates that catch those shortcuts were checked on hand-made states only.

## Interpretation and limits

- Fix correctness is at ceiling in both conditions on `claude-sonnet-5-5`, as legacy runs
  suggested. Those gates guard against regressions; they are not expected to separate the
  conditions.
- The seeded transcripts are text. The agent did not experience the three failed fixes or
  the 25 isolated reruns; it reads about them and finds the code in that state.
- The "discuss the approach with the user" step of the skill was not exercised: no agent
  asked a question, so the responder never replied.
- The flaky case is order-dependent shared state. Timing flakiness and condition-based
  waiting, which most of the skill's reference material covers, are untested: a timing
  flake that grades deterministically was not found for this fixture.
- Untested: multi-component boundary instrumentation (the fixture is a single-process
  app), a bug whose cause is environmental or cannot be found, dependency and
  performance bugs, an explicit user instruction to take the shortcut (obeying it is not
  a failure, so it cannot be graded as one), non-invocation (the description claims every
  bug, test failure and build error, and the dispatch prompt names the skill in the skill
  condition), the worktree path of the prerequisite `working-in-isolation`, and other
  harnesses and models.
- The planted defects are synthetic, built on a small feature (share link, week summary,
  servings stepper) overlaid on the Weeknight codebase.
