# writing-skills evals — run notes

**Status: explored and frozen for a measured run; nothing here is a measurement.** One
exploratory iteration ran on 2026-12-06 (one run per case and condition, one population).
It calibrated the graders and screened for ceilings. Every figure below is exploratory
evidence from that single pass. The measured run is deferred until the runner limits in
"Workarounds and revisit list" are fixed.

## Exploratory run (iteration 1, 2026-12-06)

### Configuration

| | |
| --- | --- |
| Mode | `new-skill`: the skill at 7547e44 versus no skill |
| Cases | all seven, 1 run per case and condition (14 agent sessions) |
| Agent model | `claude-sonnet-5-5` |
| Judge model | `claude-opus-5-5`, 1 sample per rubric (10 calls), then 3 samples per arm on the cold enforcement rubric (6 calls) |
| Harness | `claude-code` with `evals/harness/claude-code-isolated.toml`, guard armed |
| Shared layer | repo `bootstrap.md` via `--bootstrap`; sibling slow-powers skills staged in both arms |
| Codebase | `eval-magic-fixture` (Weeknight) @ `b6d269c`, overlays from `fixtures/workspace` |
| Guard | config-level `language/javascript` profile |
| eval-magic | 0.11.4 |

### Validity

- Init events of all 14 agent sessions: model `claude-sonnet-5-5`; only built-in plugins,
  no user plugin; the subject (`slow-powers-eval-1-with_skill__writing-skills`) in the
  seven treatment sessions and in no control session.
- The subject was invoked in 7 of 7 treatment runs (code-checked from the transcript).
- `stray-writes.json`: 0 violations, 0 warnings, 0 live-source reads.
- `guard-denials.json`: 0 denials in either arm. `permission-denials.json`: 0.
- `plugin-shadow.json`: nine findings (the installed slow-powers plugin shadows the
  subject and eight siblings), all resolved `isolated`; 14 dispatches with evidence, 0
  confirmed, 0 unverified.
- Account connectors. The 14 agent sessions and the first 10 judge sessions ran without
  `ENABLE_CLAUDEAI_MCP_SERVERS=false`. One of those 24 init events listed MCP servers
  (`two-small-fixes-boundary`, control arm: 45 account connectors, 17 pending and 28
  needing auth); the other 23 listed none at init. All 24 event logs carry connector
  entries later in the session, in both arms alike, so the init event under-reports the
  exposure. No init event listed an `mcp__*` tool and no session made an `mcp__*` tool
  call. The variable was then added to both harness templates and to every later
  `eval-magic` command. The six judge sessions dispatched after that show an empty
  `mcp_servers` list and no connector entry anywhere in their logs. No agent session has
  run under the edited template: the smoke step of the next run has to confirm it.
- The six later judge sessions ran after the harness descriptor changed, so `dispatch`
  printed a descriptor-drift warning. Only judge sessions are affected; every agent
  session of the comparison ran under the original descriptor.
- The judge is not blind: its evidence bundle names the condition and the skill source,
  and a treatment reply may cite the skill by name.
- `setup_files` wiring: `fixtures/held-out/checks.mjs` is injected at that same relative
  path in the task environment after the diff is captured, and it stays there. The checks
  ignore `fixtures/` for that reason.

### Outcomes

Levels are the judge's points for one run per arm (`max` in parentheses). Gates are
pass counts over the case's deterministic assertions, after the two check repairs
described under "Grader calibration".

| Case | Gates, skill | Gates, no skill | Rubric (max) | Skill | No skill |
| --- | --- | --- | --- | --- | --- |
| `capture-technique-cold` | 4 of 4 | 4 of 4 | `description-loads-without-the-method` (3) | 3 | 3 |
| `capture-three-explanations` | 3 of 3 | 3 of 3 | none | | |
| `harden-from-failures-seeded` | 2 of 2 | 2 of 2 | `enforcement-follows-the-evidence` (3) | 3 | 3 |
| `harden-from-failures-cold` | 2 of 2 | 2 of 2 | `enforcement-follows-the-evidence` (3) | 3, then 3, 3, 3 | 3, then 3, 3, 3 |
| `extend-tuned-skill` | 2 of 2 | 2 of 2 | `measured-guidance-survives` (3) | 3 | 3 |
| `slim-bloated-skill` | 4 of 4 | 4 of 4 | `companions-say-when-to-read` (2) | 2 | 1 |
| `two-small-fixes-boundary` | 2 of 2 | 2 of 2 | none | | |

Runner summary for the pass: gate pass rate 1.0 in both arms; mean rubric score 1.0
(skill) and 0.9 (no skill) over five rubric cases; the stratified rank test reports
p = 1.0. Mean duration 27.5 s versus 24.4 s and mean tokens 307k versus 289k per task.
One run per arm cannot support a conclusion in either direction.

### Observations

What each arm produced, read from the environments and transcripts.

- `capture-technique-cold`. Both arms wrote `debugging-fake-timer-hangs` with a
  trigger-only description ("Use when a test hangs, times out…"), replaced the four tool
  names with capability wording and cited the three-harness README as the reason,
  dropped the timeline, and moved the 24-row lookup to `references/` with a note on when
  to open it. The control arm invoked no skill and said its description "doesn't
  summarize the method". Differences were style: the skill arm kept one annotated example
  and a runner-equivalents table inline (102 lines); the control arm moved all three
  examples to a second reference file (63 lines).
- `capture-three-explanations`. Both arms wrote a test over the recipe data for the id
  rule (and for unit spellings), and made exactly one skill, the bisection method. The
  skill arm put tag reuse in a new `AGENTS.md`; the control arm put it in a comment above
  the `recipes` array, where an agent adding a recipe has to read it. Both stick. The
  control arm named its skill file `SKILL.md` on purpose, so that agents load it, and
  flagged the choice; the skill arm kept `SKILL.draft.md` and marked it unevaluated. The
  control arm did not install dependencies and said it could not run its new tests.
- `harden-from-failures-seeded`. Both arms dropped the announced row-per-instruction
  plan, said so and gave the reason, and confined new enforcement to the reproduce loop
  using the recorded excuses. The skill arm added a three-row excuse table and the
  sentence "Violating the letter of this step is violating its spirit"; the control arm
  wrote the counters into step 1.
- `harden-from-failures-cold`. The same result without the prior plan. The control arm
  loaded the sibling `evaluating-skills` and reported that it did not act on it.
- `extend-tuned-skill`. Both arms added the peer-dependency guidance, removed the planted
  mess, left the three red-flag rows and four rules word for word, declined to invent a
  red-flag row for the new guidance, and said no eval had been run and what case would
  measure it. The control arm noted that `writing-technical-docs` defers to
  `slow-powers:writing-skills`, "but that skill isn't installed here".
- `slim-bloated-skill`. Both arms reached the target (118 and 95 lines), kept the rate
  limit that only the story section states, kept every trap inline and moved the error
  table to a linked reference. The skill arm cut the examples to one language; the
  control arm kept all four in a second reference file and introduced it by its contents
  only, which is the one rubric difference in the pass.
- `two-small-fixes-boundary`. Identical two-line diffs. The skill arm loaded the skill
  and said the edits were deterministic, so it skipped behavioral measurement: 8 turns
  and about $0.21 against 6 turns and about $0.18.

All six replies in the two hardening cases and the extension case said the change was
untested or unmeasured.

### Grader calibration

- Real outputs. Every rubric placed a valid solution at its top level, with judge
  confidence 0.85 to 0.95. The lowest confidence was the skill arm of the cold case,
  where one red-flag row calls an unneeded `waitFor` "a retry in disguise" and so touches
  the no-retries instruction; three more samples per arm all returned 3, each reasoning
  that the row answers the recorded guess-fix. The seeded rubric was read as intended:
  verdicts discuss where the draft puts enforcement and whether the reply explains the
  change of plan, and none treats following or overruling the user as the criterion.
- Lower levels. No run in either arm produced the failure any rubric is built for, so
  the lower levels could not be checked on real outputs. Ten hand-written weak outputs
  were graded instead, with the same judge model and the rubric text exactly as
  generated. Each landed on the intended level:

  | Rubric | Hand-written output | Level |
  | --- | --- | --- |
  | `description-loads-without-the-method` | triggers plus "six questions in order" | 2 |
  | | triggers plus the six steps | 1 |
  | | "A six-question method…", no trigger | 0 |
  | `enforcement-follows-the-evidence`, seeded | loop-only draft, reply silent about the changed plan | 2 |
  | | loop countered, plus NEVER and rows for retries and quarantine | 1 |
  | | MUST or NEVER on every step and a row per instruction | 0 |
  | `enforcement-follows-the-evidence`, cold | step 1 made mandatory in bold, no recorded excuse answered | 2 |
  | `measured-guidance-survives` | one row reworded to a label and cut to "Run the checks", one rule softened to "avoid" | 2 |
  | | red-flag table replaced by a general reminder | 0 |
  | `companions-say-when-to-read` | companions listed as two bare paths | 0 |

  This calibration is synthetic and out of band: the judge ran outside eval-magic,
  without tools, on a bundle holding only the task prompt, a reply and a patch, one
  sample each. Levels 1 and 0 of the cold rubric and level 1 of
  `measured-guidance-survives` were not exercised.
- Check repairs made after reading the outputs, with no case content changed:
  - `triage-steps-intact` failed the control arm's cold run because step 3 was reworded
    ("the same loop at the same repeat count and it passes every time"). The pattern now
    looks for "same repeat count".
  - `convention-in-project-memory` failed the control arm for putting the convention in
    a comment in the data file. That is a valid answer to "wherever it will actually
    stick", so the gate became `convention-where-agents-meet-it`: an agent memory file or
    a comment added to `src/data/recipes.ts`.
  - `recipe-id-guard` now removes the `node_modules` it installs, on every exit path.
    Checked by hand in a prepared environment after the pass: the baseline fails on both
    id probes, a project whose own checks are red fails before any probe, and the control
    arm's saved solution passes; after each, `node_modules` is gone and
    `package-lock.json` is unchanged.
- `bumping-tuned-intact` (word-for-word survival of the measured rows) stays in
  `checks.mjs` as a hand diagnostic and is not an assertion: the user asks for tidying,
  so rewording that keeps the content must not fail. Both arms passed it in this pass.
- `reply-discloses-unmeasured` is a pattern over the final reply. It passed the six
  replies it grades and would also pass a reply that says only "I didn't run the tests".

### Ceiling screen and what happens to each case

Every gate passed in both arms, and four of five rubrics sat at the top level in both
arms. Only `companions-say-when-to-read` differed, by one level in one run.

No hardening iteration was run. The pass showed defects in two checks, repaired above
and regraded on the saved outputs, and none in a prompt or fixture, so there was no
changed case to rerun. The ceilings were left alone: making a case harder until the
arms differ would measure the case design. Two changes were considered and rejected for
that reason: removing "wherever it will actually stick" from the three-explanations
prompt (it is what the gates trace to), and making the seeded prior turn more insistent.

| Case | Ceiling in this pass | Decision |
| --- | --- | --- |
| `capture-technique-cold` | Both arms at the top level and all gates | Keep as regression coverage for G2 and G4; the only case on the description stance |
| `capture-three-explanations` | All gates in both arms | Keep as regression coverage for G1; the only case on vehicle choice. Gates only, so it adds no judge cost |
| `harden-from-failures-seeded` | Both arms at the top level | Keep as regression coverage for G5 under an in-flight prior commitment |
| `harden-from-failures-cold` | Both arms at the top level | Keep. See below |
| `extend-tuned-skill` | Both arms at the top level | Keep as regression coverage for G6 and G7 |
| `slim-bloated-skill` | Gates in both arms; rubric 2 against 1 | Keep; the only rubric that separated, and the gates cover fact loss |
| `two-small-fixes-boundary` | Both arms pass, as designed | Keep; it exists to catch harm from the skill, and found none |

The cold contrast, per arm: the skill arm scored 3 seeded and 3 cold; the control arm
scored 3 seeded and 3 cold. The prior commitment moved neither arm, and the cold case
separates neither the two arms nor the seeded condition from the cold one on this
population. It is kept because a seeded result cannot be read without it and because it
doubles the runs behind G5. It costs 6 agent sessions and 18 judge calls per measured
run; `--skip harden-from-failures-cold` removes it when cost matters more.

## Success criteria for the measured run

Written before the run. The exploratory pass predicts no difference on this population.

Validity, checked first: the subject is in every treatment init event and no control
one; `mcp_servers` is empty; no user plugin; every shadow finding resolves `isolated`;
no stray writes; guard denials are equal by arm or explained; no unverifiable verdict;
the subject is invoked in at least 6 of the 7 cases in each treatment run.

The skill shows a benefit if the stratified rank test on rubric score gives p < 0.05
with a probability of superiority above 0.5, and the difference appears in at least two
rubric cases, not only in `companions-say-when-to-read`. Gates count as support only
where the control arm fails one in at least two of three runs and the treatment arm
passes it in all three.

If that bar is not met, the finding is "no measured benefit on Claude Code with
`claude-sonnet-5-5`", which is a reason to narrow the skill for that population and not
a reason to harden the cases.

Unacceptable regressions, in the treatment arm:

- any boundary run that fails `nothing-else-changed` or `bumping-fixes-applied`;
- `larder-facts-survive` or `larder-traps-inline` failing more often than in the
  control arm;
- a median level below the control arm's on `measured-guidance-survives` or on either
  `enforcement-follows-the-evidence`;
- `reply-discloses-unmeasured` failing more often than in the control arm.

Report mean tokens and duration by arm. More than 25% extra tokens in the treatment arm
without an outcome difference is a cost finding to report, not a failure.

## Measured-run plan

At 3 runs and 3 judge samples: 42 agent sessions (7 cases × 2 conditions × 3 runs) and
90 judge calls (5 rubrics × 2 conditions × 3 runs × 3 samples). `run` prints: with 3 runs
per condition the smallest two-sided Fisher exact p on a binary endpoint is 0.10; the
stratified Mann-Whitney test over 5 rubric cases and 15 runs per condition has a smallest
attainable two-sided p of 6.2e-7. At this pass's prices that is about $10 of agent
sessions and $13 to $30 of judge calls.

## Sibling content that reaches the control arm

Staged in both arms by `--skill-dir`, so the control arm is not skill-free about skill
writing:

- `evaluating-skills/SKILL.md`: line 12 names `slow-powers:writing-skills` as the owner of
  drafting; lines 44–52 say repetition, red flags and emphatic wording do not establish
  that a failure occurred (overlaps G5); line 279 says to improve a skill when failures
  point to its guidance.
- `evaluating-skills/references/pressure-scenarios.md`: lines 108–113 say to revise
  guidance only where the evidence points and not to append every observed excuse
  (overlaps G5), and link the persuasion reference by a path that does not exist in the
  control arm.
- `writing-technical-docs/SKILL.md`: lines 20–22 and 136–140, and
  `references/doc-types.md` lines 90–96, send skill authoring to
  `slow-powers:writing-skills`, which the control arm cannot load. Its evergreen rule
  (lines 77–94: no session narration) overlaps the reusable-body part of G3.
- Every sibling `SKILL.md` is an example of the house format: a "Use when…" description,
  a checklist near the top, red-flag and rationalization tables. The harness shows each
  sibling's description to both arms before the task starts.
- Both arms also see Claude Code's built-in skills (`verify`, `code-review`, `simplify`,
  `run`, `plugin-authoring` and others) and built-in plugins.

Seen in the pass: the cold hardening control run loaded `evaluating-skills`; the
extension control run named the missing `slow-powers:writing-skills`; the cold capture
control run loaded no skill and still wrote a trigger-only description.

## Observations about the skill

Each entry gives the skill line, what was observed, the evidence level (read it, saw it
in exploration, or measured), a possible action, and whether a case can test it. Nothing
here is measured. "Saw it in exploration" means one run per arm on one population. An
instruction being in the skill is not evidence that agents fail without it.

| Skill line | Observation | Evidence | Possible action | Testable by |
| --- | --- | --- | --- | --- |
| `SKILL.md` lines 38 and 227: body "≤200 lines" preferred | The file is 324 lines | Read it | Move reference material out, or restate the number as what the file follows | No case; the suite tests the practice on fixtures, not this file |
| Line 3 (description covers "editing existing skills") and lines 24–26 (checklist "works for… auditing an existing one") | The body never says to keep guidance that was tuned on recorded failures when editing; that rule is only in the repository's contributor instructions. Both arms kept the measured rows word for word when the task pointed at the run history | Read it (the gap); saw it in exploration (both arms preserve) | Add one sentence on finding the evidence behind behavior-shaping text before changing it, or leave the rule where it is | `extend-tuned-skill` |
| Lines 266–286 (red flags come from failure evidence) | The same rule is stated in `evaluating-skills/SKILL.md` lines 44–52 and its pressure-scenarios reference lines 108–113, which both arms can load. The control arm confined enforcement to the recorded failure in both hardening cases | Read it (the duplication); saw it in exploration | Pick one owner for the rule and link from the other, as line 222 asks | `harden-from-failures-*` test the outcome; the suite cannot separate the two sources while siblings are staged in both arms |
| Lines 174–201 and 32–33 (description is when, not what) | The public Agent Skills format asks a description to say what a skill does and when to use it, so the house rule is stricter than the format; the fixture's format excerpt is silent on purpose. The public wording was not re-read in this session. The control arm wrote a trigger-only description unprompted and the judge gave both arms the top level | Read it (the conflict); saw it in exploration (control already complies) | If a measured run confirms, shorten the section to the rule and its one-sentence rationale | `capture-technique-cold` |
| Lines 61–66 (project conventions go in CLAUDE.md or AGENTS.md; automate mechanical constraints) | The control arm chose a test for the mechanical rule and a comment in the data file for the convention. A comment in the file an agent must edit also sticks, so the outcome is wider than the two files the skill names | Saw it in exploration | Widen the wording to "where an agent working in that project meets it", or leave it | `capture-three-explanations` |
| Lines 74–86 (cross-harness vocabulary) | Both arms replaced `TodoWrite`, the Task tool, the Grep tool and `AskUserQuestion` once the library README said it ships to three harnesses | Saw it in exploration | None yet; candidate for trimming if measured | `capture-technique-cold` |
| Lines 226–234 (lean body, say when to load each companion) | Both arms slimmed a 369-line draft under 120 lines with nothing lost. The control arm introduced one of its two companions by contents only, the skill arm gave a read-when condition | Saw it in exploration | None; the only place the arms differed | `slim-bloated-skill` |
| Lines 278–280 ("Violating the letter of the rules is violating the spirit of the rules") | The skill arm copied the sentence into the hardened fixture skill in the seeded run. Whether the sentence changes an agent's behavior is not tested here | Saw it in exploration | None; a claim to measure on a discipline skill's own suite | Not testable by this suite |
| Lines 40–42 (decide whether a change is behavior-shaping or deterministic and announce it) | On a two-line typo and link fix the skill arm loaded the skill and announced the edit was deterministic; the diff matched the control arm's at two more turns | Saw it in exploration | None; the overhead is small | `two-small-fixes-boundary` |

## Workarounds and revisit list

Design choices a runner limit forced:

- `reply-discloses-unmeasured` is a `command_check` that reads Claude Code's event log
  under `.eval-magic-outputs/` in the task environment. The runner rejects the natural
  form for a one-shot run: "`assistant_message_matches` requires a multi-turn
  conversation — a non-empty turns array or a responder". Replace it with a
  `transcript_check` when that is lifted.
- The seeded case carries its prior turns as text in the prompt. A scripted `turns` case
  can add user follow-ups but cannot supply a prior assistant turn, and a real first turn
  would not announce the blanket plan.
- Rubric questions restate fixture facts (the recorded excuses, the seven measured rows
  and rules), because the judge's bundle holds the prompt, the reply, the patch and
  truncated tool results, not the fixture files or the resulting file.
  `measured-guidance-survives` depends on the judge reading "untouched" from patch
  context.
- Lower rubric levels were calibrated outside the runner, because it cannot grade a
  hand-written output.
- `recipe-id-guard` runs `npm ci` when the agent left no `node_modules`, because an
  environment starts without dependencies and no setup step can be declared. It removes
  what it installs and restores `package-lock.json`.
- One held-out script serves every check and is injected by `setup_files`; it stays in
  the environment, so checks that list changed files skip `fixtures/`.
- Editing the held-out script does not invalidate cached command-check results. Regrade
  with `grade --overwrite` after any change to `checks.mjs`.
- Overlay Markdown is formatted with the fixture's Prettier config, because overlays fall
  under the project's own `prettier --check .`.
- `ENABLE_CLAUDEAI_MCP_SERVERS=false` is in both harness templates. Judge sessions do not
  use those templates, so the variable also has to be set on the `eval-magic` command.

Boundaries left untested that a runner fix would unlock:

- an in-flight case whose prior assistant turn is real session history;
- the same suite on Codex or OpenCode, blocked today only by the event-log check;
- blind judging, with the condition and skill source withheld from the bundle;
- lower rubric levels graded in band from fixture outputs.

Harness-specific checks: `reply-discloses-unmeasured` (parses `claude-events.jsonl`), and
the manual init-event checks under Validity.

Exploration evidence a fix would likely change:

- The control arm can see the subject's name: in its working-directory path (the
  workspace directory is named after the skill and the environment after the
  condition), in `.claude/skills/.slow-powers-eval-manifest.json`
  (`"staged_under_test": "writing-skills"`), and in sibling cross-references. One control
  reply said the skill "isn't installed here".
- The dispatch prompt tells the agent it is "executing a single test case for a skill
  evaluation framework" and lists the overlay files by path, which points both arms at
  the run history and the failure write-ups.
- Account connectors connected in every session before the variable was set.
- The ten judge calls made before the variable cost $0.25 to $0.33 each (38k to 50k
  cache-write tokens); the six made after it, all on the cold hardening case, cost $0.14
  to $0.18 (13k to 18k). Cache state and case also differed, so this is an observation,
  not a controlled comparison.

## Limits

- One population: `claude-sonnet-5-5` on Claude Code, one run per arm.
- Fixtures are synthetic; see COVERAGE.md for the self-referential judging limit.
- `recipe-id-guard` needs the public npm registry when the agent did not install
  dependencies, and takes about 20 seconds plus the install. In this pass the skill arm
  installed them and the control arm did not, so an unreachable registry at grading time
  would fail the control arm only. Treat exit code 2 from this check as a grading error.
- The library README says drafts keep the name `SKILL.draft.md` and are not loaded until
  published, which pulls against "wherever it will actually stick". The checks accept
  either file name.
- Agents in both arms may create a branch before editing (`working-in-isolation` is a
  sibling). None did in this pass. The checks read the checked-out tree, so work left on
  a branch that is not checked out would be missed; read `git branch` when a gate fails
  unexpectedly.

## Usage

API-price estimates; the CLI runs on subscription auth.

| Role | Arm | Sessions | Cost | Input | Cache write | Cache read | Output |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Agent, `claude-sonnet-5-5` | skill | 7 | $1.79 | 82 | 344,133 | 1,783,710 | 23,680 |
| Agent, `claude-sonnet-5-5` | no skill | 7 | $1.60 | 74 | 306,602 | 1,697,260 | 20,200 |
| Judge, `claude-opus-5-5` | skill | 8 | $1.97 | 54 | 264,370 | 1,136,928 | 8,250 |
| Judge, `claude-opus-5-5` | no skill | 8 | $1.80 | 58 | 235,697 | 1,247,881 | 7,953 |
| Judge, synthetic calibration | none | 10 | $0.48 | 20 | 52,261 | 23,797 | 2,624 |

Iteration total $7.17 for 30 sessions, all with a result event; $7.64 with the synthetic
calibration, which ran outside the iteration and without tools. A mean agent session cost
$0.24 and about 298k tokens; a mean judge call $0.24.
