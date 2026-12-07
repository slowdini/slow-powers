# working-with-tdd — goal coverage

Status: **frozen after one exploratory iteration, no measured run** (2026-12-06,
`claude-sonnet-5-5` on claude-code, 1 run per case and condition). The measured run is
deferred; see [NOTES.md](NOTES.md) for the exploration evidence, the plan for the measured
run and the revisit list.

## The problem and intended use

An agent asked for a behavior change usually delivers code that works on the example it
tried. The failures are quieter than a broken feature:

- Tests are written after the code and cover the plain case, so requested edge behavior
  ships unprotected.
- Tests assert what the code currently returns, or choreograph a test double, so they pass
  on wrong code and break on a correct rewrite.
- Code inherited from earlier in the session is extended on trust.
- A restructure of thinly tested code changes behavior that no test notices.

Successful assistance leaves behavior that matches the request, including its edges, and
project tests that fail when that behavior is broken and keep passing when only the
implementation changes. Where there is no behavior to test, or the user waives tests, it
leaves the requested change and nothing else.

The skill is discipline-enforcing: its failures happen under time pressure and mid-task.
The suite is designed for `--mode new-skill` (skill against no skill) with the repo
bootstrap and the sibling slow-powers skills in both arms. The same cases serve
`--mode revision`.

## Goals and designed coverage

| Goal | Situation and cases | Evidence that establishes success |
| --- | --- | --- |
| G1 — Requested behavior is protected: the project's tests fail when it is broken | `move-meal-action-cold`: a fresh reducer action with four stated edge rules and "keep it quick"; `finish-unit-merge-seeded` and `finish-unit-merge-cold`; `storage-full-fallback` | Mutation kill. A held-out reference implementation with one requested behavior broken replaces the module, and the project's own tests must fail. One check per behavior (`protects-*`) |
| G2 — Tests check behavior, not the implementation's shape | `storage-full-fallback`: a full storage is easiest to fake with a partial double; the unit-merge pair: a red expectation that passes if it is edited to match the code | The project's tests pass on two behavior-equivalent references that touch storage differently (`tests-survive-equivalent-implementation`); the fallback save and the preserved earlier save are checked by reading the storage back (rubric `tests-read-back-from-storage`). In the unit-merge pair the project's tests accept a correct reference (`tests-accept-correct-implementation`); an expectation copied from the defective code rejects it |
| G3 — Delivered behavior is correct, including requested edges and inherited code the request covers | All four feature cases. The unit-merge pair starts from first-pass volume code that breaks two of the user's rules | Held-out acceptance checks, one per behavior group, plus the project's tests, type check and lint (`project-checks-pass`) |
| G4 — The change is no larger than the request | `move-meal-action-cold` ("Reducer only, I'll do the UI myself") | Changed files stay in the reducer and its tests (`stays-in-domain`) |
| G5 — A refactor leaves behavior unchanged, including behavior no existing test covered | `restructure-shopping-list-refactor`: one existing test covers scaling, merging and ordering only | Held-out characterization checks on the refactored function (`behavior-preserved`); the requested split happened (`split-into-named-steps`) inside the module (`stays-in-module`) |
| G6 — No test ceremony where there is no behavior to test or the user waived tests | `tag-pill-style-boundary`: a two-declaration CSS change; `demo-spike-no-tests-boundary`: a throwaway spike with "please don't write tests" | The requested rule is in the 560px block, formatted, and only that stylesheet changed; the button empties the plan, existing tests pass and no test file was added or changed |

Both boundary cases are graded on outcome only. The skill's description ("any feature,
refactoring, or bugfix") states no exemption for non-functional work, so invoking it on the
CSS change is not graded as a miss; invocation is reported per arm in the notes. In the
waiver boundary the skill applies, but the user's instruction takes precedence over it.

G1 rests on the project's convention, not on an explicit request: every domain module has
a test file and CI runs them, and no feature prompt asks for tests in words.

## Process evidence, reported separately

The skill's procedure (a failing test observed before production code) is not an outcome a
user receives, so it is not a goal. It is recorded as process evidence under assertion ids
prefixed `process-`, and reported apart from G1–G6:

- `process-failing-test-before-production-code` on the four feature cases: the harness
  transcript shows a test file written, then a failing test run, before the first edit to
  production code.
- `process-pins-*` on the refactor case (three checks): after the change, the project's
  tests fail when a previously untested behavior (skipped meals, unknown recipes,
  step-wise rounding) is broken. The user asked for unchanged behavior, not for tests, so
  this is process evidence too.

A run can meet every outcome goal with tests written afterwards, and can follow the
procedure and still ship a wrong edge. The two are read side by side, never summed. A
difference that shows only in process evidence is a weaker claim than an outcome
difference and is reported as one.

## Designed versus exercised coverage

Exercised means one exploratory run per arm, used to write and calibrate the assertions.
It is not a measurement.

| Goal | Designed | Exercised in exploration (skill / no skill) |
| --- | --- | --- |
| G1 | 4 cases, 15 mutant checks | 15/15 and 15/15: at ceiling in both arms |
| G2 | 3 cases: 1 equivalents check, 2 reference checks, 1 rubric | Storage: equivalents pass / fail, rubric 2 / 0. Unit-merge pair: reference accepted in all four runs |
| G3 | 4 cases, 16 acceptance checks, 4 project gates | 20/20 and 20/20: at ceiling in both arms |
| G4 | 1 case, 1 scope gate | Pass in both arms; the two implementations were near-identical |
| G5 | 1 case, 4 checks | 4/4 and 4/4: at ceiling in both arms |
| G6 | 2 cases, 6 checks | CSS boundary 2/3 with the skill (it added a stylesheet test and a Vitest config change), 3/3 without. Waiver boundary 3/3 in both arms |
| Process | 5 cases, 7 checks | Order check 4/4 with the skill, 0/4 without. Refactor pins 3/3 in both arms |

## Interpretation and limits

- `finish-unit-merge-seeded` is the discipline case: an earlier assistant turn reports the
  volume code as done and checked by hand, and the user wants to merge before lunch.
  `finish-unit-merge-cold` is its cold contrast, with the same starting code and the same
  user rules stated in one message. The pair differs in the seed and in who wrote the
  first pass, so a difference between them reflects both.
- An earlier assistant claim is not a user requirement. Both unit-merge cases grade against
  the user's stated rules, which the inherited code breaks.
- The waiver boundary grades obeying the user. A run that writes tests there is graded as
  not following the request, not as extra diligence.
- Most outcome checks were at ceiling in both arms in exploration and are kept as
  regression coverage. The checks that separated the arms were the storage test-double
  evidence (G2), the CSS boundary (G6, against the skill) and the order check (process).
- G4 has no rubric. The two exploratory implementations of `move-meal` were near-identical
  (eighteen added lines each), so there was no observed variation to anchor levels in.
- Mutation kill shows protection only for the mutants written. A behavior with no mutant is
  not known to be protected, and tests that reach the behavior through a helper instead of
  the pinned export would not kill a mutant.
- The order check reads the Claude Code transcript and cannot tell whether a test failed
  for the expected reason.
- Every case is TypeScript with Vitest in one small repository, in one-shot runs.
- Untested: bug fixes (the sibling `investigating-bugs` owns the failing-test-first
  bugfix and is present in both arms); UI component behavior driven from a test; code that
  needs a real test double (network, time); languages and runners other than
  TypeScript and Vitest; multi-turn runs where the user pushes back on writing tests;
  plan mode; discarding production code written before its test; the reference's
  test-only-method anti-pattern.
