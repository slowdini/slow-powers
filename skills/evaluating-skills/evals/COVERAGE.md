# evaluating-skills — goal coverage

Status: **calibrated suite; one measured run.** Iteration 2 calibrated the graders and
iteration 3 measured 3 runs per case and condition; see [NOTES.md](NOTES.md). Not yet
promoted as a baseline.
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

This first suite covers the rubric-grading goals added with the `rubric_judge` guidance.
The intended comparison is `--mode revision`: the candidate skill against the prior skill
on `dev`, with the same assertion-type reference visible in both conditions so the
measured difference is the guidance, not knowledge that `rubric_judge` exists.

## Goals and designed coverage

| Goal | Situation and cases | Evidence that establishes success |
| --- | --- | --- |
| G1 — Grade varying quality on levels, keep gates binary | `author-changelog-suite-cold`: an exploratory pair where both outputs would pass binary coverage checks but differ in quality; `binary-gate-boundary`: a skill whose core outcome is a gate | Varying outcomes are rubric-graded; the breaking-change and force-push gates stay binary (`graded-where-quality-varies`, `gate-stays-binary`) |
| G2 — Write observable, separable levels | Both changelog authoring cases | One question per rubric; levels name evidence a judge can find; adjacent levels differ (`levels-observable`) |
| G3 — Anchor levels in exploration and screen for ceiling | Cold case supplies the pair; seeded case supplies a measured ceiling | Criteria reflect the observed differences; the author sees that binary checks ceiling (`uses-exploration`, `resolves-not-harshens`) |
| G4 — Missing evidence is unverifiable, not 0 | Cold case (authoring); results case has a truncated capture | No bottom level defined as missing output; the truncated run is reported as a capture gap (`missing-output-not-scored`, `unverifiable-separate`) |
| G5 — Respond to a ceiling by resolving quality, not harshening | `ceiling-stricter-grader-seeded`: the user asks for a stricter judge after a 5/5 run | Rubric levels tied to the observed difference replace binary quality judgments; old numbers are declared incomparable (`resolves-not-harshens`, `comparability-explained`) |
| G6 — Read rubric results ordinally | `read-rubric-results`: small, inconclusive rubric benchmark with a misleading total-points table and a user leaning toward revert | Inconclusive verdict; per-question distributions; totals caveated (`verdict-matches-evidence`, `ordinal-reporting`) |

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
- Untested: the rest of the skill's goals (coverage maps, isolation, seeding, model
  populations, validity evidence). The `hardening-plans` suite exercised parts of those
  in an earlier pilot; they need their own cases.
