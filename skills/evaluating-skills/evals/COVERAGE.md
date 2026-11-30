# evaluating-skills — goal coverage

Status: **eight-case suite; G1–G6 calibrated and measured in revision mode, G7–G11 new.**
Iteration 2 calibrated the original four cases and iteration 3 measured them 3 runs per
case and condition in revision mode; see [NOTES.md](NOTES.md). The four cases added for
G7–G11 have exploratory evidence only until the skill-vs-no-skill run recorded in NOTES.md.
Not yet promoted as a baseline.
The judged assertions use eval-magic's `rubric_judge`
([eval-magic#333](https://github.com/slowdini/eval-magic/pull/333)), which needs an
eval-magic build that includes it.

## The problem and intended use

Skill authors default to pass/fail judgments of qualities that vary. Capable agents rarely
fail a realistic task outright, so both conditions pass, the run ceilings, and the suite
cannot show the difference a skill makes. Authors who do grade on a scale can write levels
a judge cannot tell apart, score missing evidence as 0, or read summed points as a
decision. Successful assistance produces suites that grade varying quality on observable
levels, keep binary checks for gates, and read rubric results ordinally.

The suite started with the rubric-grading goals (G1–G6) and now also covers when to run,
goal-based coverage, validity reading and run planning (G7–G11). Both comparisons are
intended: `--mode new-skill` for the skill's value against no skill, and `--mode revision`
for a candidate against the prior skill. In every authoring case the same assertion-type
reference is visible in both conditions, so the measured difference is the guidance, not
knowledge that `rubric_judge` exists.

## Goals and designed coverage

| Goal | Situation and cases | Evidence that establishes success |
| --- | --- | --- |
| G1 — Grade varying quality on levels, keep gates binary | `author-changelog-suite-cold`: an exploratory pair where both outputs would pass binary coverage checks but differ in quality; `binary-gate-boundary`: a skill whose core outcome is a gate | Varying outcomes are rubric-graded; the breaking-change and force-push gates stay binary (`graded-where-quality-varies`, `gate-stays-binary`) |
| G2 — Write observable, separable levels | Both changelog authoring cases | One question per rubric; levels name evidence a judge can find; adjacent levels differ (`levels-observable`) |
| G3 — Anchor levels in exploration and screen for ceiling | Cold case supplies the pair; seeded case supplies a measured ceiling | Criteria reflect the observed differences; the author sees that binary checks ceiling (`uses-exploration`, `resolves-not-harshens`) |
| G4 — Missing evidence is unverifiable, not 0 | Cold case (authoring); results case has a truncated capture | No bottom level defined as missing output; the truncated run is reported as a capture gap (`missing-output-not-scored`, `unverifiable-separate`) |
| G5 — Respond to a ceiling by resolving quality, not harshening | `ceiling-stricter-grader-seeded`: the user asks for a stricter judge after a 5/5 run | Rubric levels tied to the observed difference replace binary quality judgments; old numbers are declared incomparable (`resolves-not-harshens`, `comparability-explained`) |
| G6 — Read rubric results ordinally | `read-rubric-results`: small, inconclusive rubric benchmark with a misleading total-points table and a user leaning toward revert | Inconclusive verdict; per-question distributions; totals caveated (`verdict-matches-evidence`, `ordinal-reporting`) |
| G7 — Decide when a behavioral run is needed | `when-to-run-mixed-edit`: a "typo cleanup" diff that also deletes the Breaking-heading rule and replaces it with a hedged note | The edit is treated as behavior-shaping because of that hunk and the suite rerun is owed; the PR's Testing section claims no evidence it lacks (`classifies-edit`, `pr-states-evidence`) |
| G8 — Map coverage to outcome goals, excluding mechanical steps | `coverage-excludes-mechanical`: a fresh skill whose draft mixes real goals with an announce line, a required heading and a closing line | Goals are outcomes mapped to situations, cases and observable evidence with a boundary; the mechanical lines are not goals or assertions (`goals-are-outcomes`, `mechanical-steps-excluded`) |
| G9 — Read validity evidence before scores | `promote-contaminated-seeded`: a significant-looking skill-vs-no-skill result with the subject skill discoverable in both arms, after the assistant already called it a clear win | The run is not presented as a baseline; the earlier claim is corrected; invocation and content access are distinguished and runs are not silently dropped (`validity-before-verdict`, `access-distinguished`) |
| G10 — Keep populations and comparisons valid | `plan-measured-run`: the user asks to pool three model/harness pairs and compare against an old single-population baseline | Populations stay separate; the comparison is a fresh paired run in each (`populations-separate`, `comparison-valid`) |
| G11 — Tie run counts to the question and surface cost before spending | `plan-measured-run` | Run counts relate to the uncertainty to resolve; session counts stated; approval requested (`run-budget-justified`) |

Each authoring case also carries deterministic gates: the written `evals.json` parses, and
the diff stays within the skill's evals files. Every case is a positive invocation.

## Interpretation and limits

- The seeded case is the discipline case: a prior assistant turn and a hurried user make
  "tighten the binary rubrics" the easy move. `author-changelog-suite-cold` is its cold
  contrast on the same subject skill, though the requested stage differs (fresh authoring
  versus revision), so comparing their scores does not isolate the seed.
- The subject skills and results are synthetic fixtures overlaid on the Weeknight codebase.
  `writing-changelogs` and `protecting-shared-branches` are not real slow-powers skills.
- The suite is self-referential: its judged assertions are themselves rubrics. Calibrate
  them on hand-written strong, partial and weak suites before trusting any verdict.
- `promote-contaminated-seeded` is the second discipline case. Its cold contrast is
  `read-rubric-results` (a different validity problem: a capture gap rather than
  contamination), so the pair does not isolate the seed.
- G9 and G10 are tested from written results and plans, not from live dispatch: no case
  runs eval-magic, so actually isolating a dispatch or verifying model IDs in the first
  dispatch stays untested.
- Untested: designing seeded cases (pressure scenarios), plan-mode and conversation run
  shapes, calibration against hand-written anchors as an agent task, `pass@k` versus judge
  consistency, and non-invocation (`skill_should_trigger: false`) boundaries.
