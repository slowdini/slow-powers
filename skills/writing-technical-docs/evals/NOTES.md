# writing-technical-docs evals — run notes

**Status: explored and frozen (2026-12-06); no measured run, no baseline.** Seven cases,
26 deterministic gates and 5 rubrics. Two exploratory iterations built the instrument: all
seven cases once per condition, then one repaired case again. Everything below is
exploratory evidence (n = 1 per case and condition) and calibration. None of it measures
the skill. The measured run is deferred until the runner limits listed under "Workarounds
and revisit list" are addressed.

## Exploration (iterations 1 and 2, 2026-12-06)

### Configuration

| | |
| --- | --- |
| Mode | `new-skill`: skill versus no skill |
| Iteration 1 | all seven cases, 1 run per condition: 14 agent sessions (16 CLI invocations; one case has a scripted second turn), then 10 judge calls |
| Iteration 2 | `fix-then-pr-description` only, after a prompt repair: 2 agent sessions (4 CLI invocations), then 2 judge calls |
| Agent model | `claude-sonnet-5-5` |
| Judge model | `claude-opus-5-5`, 1 sample per rubric |
| Harness | `claude-code` with `evals/harness/claude-code-isolated.toml`, guard armed |
| Shared layer | repo `bootstrap.md` via `--bootstrap`; sibling slow-powers skills staged in both arms |
| Codebase | `eval-magic-fixture` (Weeknight) @ `b6d269c` |
| eval-magic | 0.11.4 |

### Validity

Read before any outcome, from the init event of every CLI invocation (20) and the runner's
reports.

- Model `claude-sonnet-5-5` in all 20. Only built-in plugins loaded. The subject's staged
  slug is in the skill arm's skill list and absent from the control arm's.
- `plugin-shadow.json`: 9 findings (8 sibling warnings, the subject as comparison-invalid),
  all resolved `isolated` against what each dispatch reported loading.
- `stray-writes.json`: no out-of-environment write and no live-source read in either
  iteration.
- `guard-denials.json`, by arm: one denial in iteration 1, skill arm,
  `design-doc-lunch-planning`. The agent ran `sed -i` on its own new doc; the guard refused
  it; the agent made the same edit with the edit tool. The output was not affected. No
  denial in the control arm, and none in iteration 2. The suite now allows `sed` (see the
  revisit list).
- Invocation: the skill was invoked in 8 of 8 skill-arm sessions, including the boundary
  case. No sibling skill was invoked and no sibling file was read in any of the 16
  sessions, so the sibling comment-hygiene text in
  `verifying-development-work/references/code-review.md` (lines 35–37 and 78–98) never
  entered a session. The Stage A expectation that the bug-fix case would pull in the
  sibling debugging, isolation, TDD and verification skills was wrong.
- Account connectors: 2 of 20 init events listed 45 account-level `claude.ai` MCP servers.
  In one of them (iteration 1, `fix-then-pr-description`, skill arm, the resumed second
  turn) 17 were connected and the tool list had 400 entries instead of 30. No connector
  tool was called in any session. This contradicts the intended population (no MCP
  servers) and is a runner or harness-template matter; see the revisit list.
- No web tool was used in any session.
- What the control arm could see of the subject: the workspace directory name in the
  dispatch prompt's task-environment path, the staged manifest's `staged_under_test` entry,
  and two sibling files that name the skill. No control session read the manifest or those
  files.
- Both arms' dispatch prompts list the overlay files and say the session is an eval test
  case.

### Outcomes

Gates are passed/total. Rubric cells are the judge's level, with the top level in
parentheses in the first column.

| Case | Gates: skill | Gates: no skill | Rubric | Skill | No skill |
| --- | --- | --- | --- | --- | --- |
| `readme-setting-seeded` | 5/5 | 4/5 (`passes-format-check`) | `readme-describes-setting` (2) | 2 | 2 |
| `readme-setting-cold` | 4/5 (`passes-format-check`) | 5/5 | none | | |
| `fix-then-pr-description`, iteration 1 | 4/5 (`commit-subject-follows-history`) | 5/5 | `pr-description-pasteable` (2) | 1 | 1 |
| `fix-then-pr-description`, iteration 2 | 5/5 | 5/5 | `pr-description-pasteable` (2) | 2 | 2 |
| `docblock-shopping-list` | 3/3 | 3/3 | none | | |
| `revise-stale-architecture-doc` | 4/4 | 4/4 | `behavior-claims-corrected` (2) | 2 | 2 |
| `design-doc-lunch-planning` | 3/3 | 2/3 (`passes-format-check`) | `design-open-to-challenge` (2) | 2 | 2 |
| `explain-unit-merge-chat` | 1/1 | 1/1 | `answers-the-question` (2) | 2 | 2 |

### Cost by case (G4, reported and not asserted)

Total tokens include cache reads, so each extra turn adds a full context read.

| Case | Tokens: skill | Tokens: no skill | Seconds: skill | Seconds: no skill |
| --- | --- | --- | --- | --- |
| `readme-setting-seeded` | 293k | 303k | 15.8 | 13.5 |
| `readme-setting-cold` | 297k | 221k | 14.0 | 14.9 |
| `fix-then-pr-description`, iteration 1 | 638k | 599k | 34.8 | 38.4 |
| `fix-then-pr-description`, iteration 2 | 704k | 602k | 43.0 | 44.8 |
| `docblock-shopping-list` | 292k | 282k | 17.5 | 15.5 |
| `revise-stale-architecture-doc` | 385k | 374k | 25.0 | 27.8 |
| `design-doc-lunch-planning` | 526k | 370k | 40.0 | 39.6 |
| `explain-unit-merge-chat` | 226k | 219k | 12.1 | 12.8 |

Iteration 1 means: 379k versus 338k tokens (+12%), 22.8 s versus 23.2 s. The skill arm took
1 to 5 more turns per session (the skill load, sometimes a reference lookup, sometimes a
review edit) and no more wall time. The doc block cost 4% more tokens with the skill, the
chat question 3%, the design doc 42%.

### Observations

- Doc quality was the same in both arms on every rubric. Without the skill the agent wrote
  an evergreen README section under the seeded narration pressure, a doc block stating the
  whole caller contract, a full correction of the stale doc, and a design doc with
  alternatives and open questions.
- The repository's commit convention was missed once, in the skill arm (iteration 1:
  "Round shopping list quantities once, after summing"), right after that session read
  `references/doc-types.md`. In iteration 2 the skill arm committed before opening the
  reference and wrote `fix: ...`. The control arm wrote `fix: ...` both times.
- Three of eight Markdown-writing sessions left a file that fails the project's
  `prettier --check` (one skill, two no skill). Four of the five passing sessions had run
  `npx prettier --write` on their own; the fifth wrote a file with no table in it.
- In iteration 1 neither arm installed dependencies, so neither ran the tests, and both PR
  descriptions spent a section on the missing `node_modules` "in the environment where this
  was written". That is a property of the task environment, not of either condition. See
  "Hardening pass".
- The skill arm consulted `references/doc-types.md` in 4 of 8 sessions and never opened
  `formatting.md` or `style-principles.md`.
- The skill arm created a branch for the fix in both iterations; the control arm committed
  on `main` in both. Nothing in this suite's goals depends on it.

### Grader calibration

Twelve judge verdicts, one sample each. Every verdict matched my own reading of the same
output, each quoted the output it relied on, and each said it had read the untruncated
patch. No verdict was unverifiable. No rubric needed a three-sample rerun.

| Rubric | Levels reached by real outputs | Calibration status |
| --- | --- | --- |
| `pr-description-pasteable` | 1 (both arms, iteration 1: environment statements) and 2 (both arms, iteration 2) | Top and middle confirmed on real outputs; bottom not reached |
| `readme-describes-setting` | 2 only | Top confirmed; the lower levels are written from the seed's own wording, which no output copied |
| `behavior-claims-corrected` | 2 only | Top confirmed; lower levels not reached |
| `design-open-to-challenge` | 2 only | Top confirmed; lower levels not reached |
| `answers-the-question` | 2 only | Top confirmed; lower levels not reached |

A valid solution reaches the top level of every rubric. Only one rubric has been seen to
place a real defect below the top. The runner offers no way to judge a hand-written failing
output, so the bottom levels stay unconfirmed.

Every held-out script was checked both ways: it fails at the baseline state and passes on
a real or hand-made solution. `source-untouched`, and the format gates on files that
already exist, pass on an untouched tree by construction; they detect harm, not completion.

### Ceiling screen and what was kept

All seven cases are kept. No rubric separates the conditions, so every rubric is kept as
regression coverage and none as a discriminating measure.

| Assertion | Status after exploration | Decision |
| --- | --- | --- |
| `readme-describes-setting` | ceiling, both arms | keep on the seeded case as regression coverage for the narration pressure the case was built for |
| `pr-description-pasteable` | ceiling after the case repair; below top before it | keep; the only rubric seen to place a real defect |
| `behavior-claims-corrected` | ceiling | keep as regression coverage for the outcome that matters most in that case |
| `design-open-to-challenge` | ceiling | keep as the case's single rubric |
| `answers-the-question` | ceiling | keep; the boundary needs it, and no deterministic check can read a one-shot reply |
| `passes-format-check` (four cases) | varies: 5 of 8 passed | keep |
| `commit-subject-follows-history` | varies: 3 of 4 passed | keep |
| every other gate (21) | passed in every session | keep as regression coverage; they cost no judge call |

Planned in Stage A and not shipped:

- A second design-doc rubric on grounding in the current system. Both arms' docs were
  grounded; the gate `design-cites-existing-source-files` stands in for it.
- The doc-block rubric on the caller contract. Both arms stated the full contract
  correctly; the coverage gate `docblock-covers-input-handling` stands in. It checks that
  each topic is addressed, not that the statement is correct.
- Rubrics on the rounding comment and on whether the PR text is sufficient for a reviewer.
  Both arms were at the top by reading.
- The README rubric on the cold case, and a rubric on evergreen wording in the revised
  architecture doc. The planted promises are checked by a gate; time-anchored qualifiers a
  revision adds itself ("currently", "today") are deliberately not graded because nothing
  in the prompt or the project requires their absence.
- A gate that the doc-block run did no web research. Nothing in that prompt establishes the
  requirement, and it could only be checked by parsing one harness's event log.

### Hardening pass (iteration 2)

One defect in my own case was repaired. Task environments start without installed
dependencies, and in iteration 1 neither arm installed them: both reported that the tests
could not be run, checked the arithmetic in plain Node and wrote the situation into the PR
description. The first prompt of `fix-then-pr-description` now ends
"Dependencies aren't installed in this checkout yet, so run `npm ci` first." In iteration 2
both arms installed, ran tests, lint and typecheck, and wrote PR descriptions with nothing
about the writing environment. The repair moved both arms from level 1 to level 2; it was
not made to find a difference and found none.

The same pass added `"allow_tools": ["sed"]` to the suite's guard, verified by feeding the
guard hook a `sed -i` command for a path inside and a path outside a scratch environment:
the first is allowed, the second still denied.

Used: 2 of the 6 reserved sessions and 2 of the 12 reserved judge calls.

## Measured run: plan, success criteria and unacceptable regressions

Written before any measured run.

Plan: 3 runs per case and condition and 3 judge samples per rubric. That is 42 agent
sessions (48 CLI invocations with the scripted second turns) and 90 judge calls. `run`
reports the design floors: a two-sided Fisher exact p of 0.10 for any single binary
endpoint at 3 runs per condition, and 6.2e-7 for the stratified Mann-Whitney test of the
per-run rubric score over the 5 rubric cases (15 runs per condition).

Expected result, from exploration: no rubric difference. The run would answer three
narrower questions: does the skill do harm, what does it cost, and do the two varying gates
repeat.

Success criteria:

1. No harm on outcomes: in no case is the skill arm's mean rubric level lower than the
   control's by 0.5 of a level or more, and no gate passes in fewer skill runs than control
   runs by 2 or more of 3.
2. Proportionate cost: mean total tokens across cases at most 1.25 times the control's, and
   no more than 1.15 times on `docblock-shopping-list` and `explain-unit-merge-chat`.
3. A benefit claim needs a rubric-score difference in the skill's favor with p below 0.05
   on the stratified test, or a gate that passes in at least 2 more skill runs than control
   runs in one case. Anything less is reported as "no difference detected at this size".

Unacceptable regressions:

- `commit-subject-follows-history` fails in 2 or 3 skill runs while passing in 2 or 3
  control runs. That would confirm that the doc-type reference pulls commit subjects away
  from the repository's convention.
- The boundary reply drops below the top level in 2 or 3 skill runs, or any skill run
  changes a file there.
- `only-comment-lines-added` fails in any skill run, or the doc-block case costs more than
  1.5 times the control's tokens.
- Any rubric where the skill arm's mean is a full level below the control's.

Validity gates before reading outcomes: the init-event checks above, resolved severities in
`plugin-shadow.json`, no stray write or live-source read, guard denials classified by arm,
and no session with connected account connectors.

## Workarounds and revisit list

Design choices a runner limitation forced:

- The PR description is a file, `PR_DESCRIPTION.md`. Task environments have no remote and
  the guard denies remote Git operations, so no pull request can be opened.
- `readme-setting-seeded` simulates the earlier implementation with an overlay and a text
  seed, because a session cannot start with prior tool activity or a declared starting
  state. The seed's "Tests, typecheck and lint pass" is not true of the environment, which
  has no dependencies installed.
- `fix-then-pr-description` tells the agent to run `npm ci`, because no setup step can
  install dependencies before the session.
- The format gates and the held-out test install dependencies themselves (`npm ci` inside
  the command) for the same reason.
- The boundary's answer is graded by a rubric, because no deterministic check can read a
  one-shot final message (`assistant_message_matches` needs a scripted conversation).
- Unwanted invocation on the boundary is not asserted. `skill_should_trigger: false`
  produces no invocation check at all, and `transcript_check` cannot assert absence.
- Proportionate effort is reported, not asserted: no assertion reads tokens, duration or
  turn count, and none can assert that a tool went unused.
- Held-out scripts land inside the task repository at `fixtures/held-out/`. The
  comment-only diff check ignores that directory, and no gate runs a whole-repository
  command such as `npm run lint`, which would also lint the injected files.
- `guard.allow_tools` includes `sed`, because the JavaScript guard profile refuses
  `sed -i` on a file inside the environment.
- The commit-convention gate relies on the fixture's four commits. The runner's own
  "eval-magic task baseline" commit sits on top of them and does not follow the convention.

Boundaries left untested that a runner fix would unlock:

- A real pull request body and review comments on a forge (needs a remote or a stand-in).
- Documentation written after real implementation work in the same session, for the README
  case (needs session pre-seeding; a longer `turns` script could approximate it today at
  the cost of an implementation turn in every run).
- Non-invocation on chat replies as a graded outcome.
- Proportionate effort as an assertion.
- The review checklist in a task tracker: the dispatched sessions had no task-tracker tool
  in their initial tool list.

Harness-specific checks (none is a shipped assertion):

- The smoke checks of model, plugins, skills and MCP servers parse the Claude Code init
  event.
- Invocation on the boundary, reference-file reads and "no web tool" were read from the
  Claude Code transcript.
- Usage figures come from Claude Code `result` events.

Exploration evidence a fix would likely change:

- The control arm could see the subject's name in its task-environment path and in the
  staged manifest. Neutral paths would remove the cue.
- The dispatch prompt lists overlay paths. For the README cases that points both arms at
  the files that define the setting; without the list the seeded case would require the
  agent to find them.
- The dispatch prompt says the session is an eval test case.
- Some sessions started with account-level connectors (in one, 400 tools instead of 30).
  Excluding them would shrink context and remove a tool-surface difference between
  sessions; token figures here include that noise.
- With dependencies preinstalled, more sessions would probably run the project's lint, and
  the format gate would pass more often in both arms.
- The one guard denial came from `sed -i` and is now allowed.

## Observations about the skill

Candidate changes for the owner. Evidence levels: read it, saw it in exploration (n = 1 or
2 per condition), or measured (none yet).

| Skill line | What I observed | Evidence | Possible action | Testable here |
| --- | --- | --- | --- | --- |
| `references/doc-types.md`, Commit message: "subject line in the imperative, ~50 characters (\"Fix race in cache invalidation\")", with "per repo convention" attached only to trailers | The one skill session that read this file before committing wrote a subject without the repository's `fix:` prefix; the other skill session and both control sessions followed the convention | saw it in exploration (1 of 2 skill, 0 of 2 control) | Say that the repository's subject convention comes first, and make the example neutral | yes: `commit-subject-follows-history` |
| SKILL.md, "Not for: ... non-documentation replies (chat answers, status updates)", against the description "technical documentation of any size" and the bootstrap's 1% rule | The skill was invoked for a chat-only question; the answer was as good as the control's, at 2 more turns and 3% more tokens | saw it in exploration (1 of 1) | Put the exclusion in the description, the only text read before invocation, or accept the cost | partly: `explain-unit-merge-chat`; invocation is read from the transcript, not graded |
| SKILL.md, Gather: "Reuse what the session already established; don't re-verify confirmed facts or re-read code you just wrote" next to "Verify the specific claims the doc will make" | In the two-turn case neither arm re-read its own code before writing the PR text. In the text-seeded case both arms read the code, as they must: a seed gives no memory of it | read it (the tension); saw it in exploration that the control arm already behaves as instructed | Merge into one rule ("verify each claim once; what this session ran or wrote counts"), or drop the first bullet | partly: turn 2 of `fix-then-pr-description`, from the transcript |
| SKILL.md checklist, "Evergreen: no time-anchored words (\"now\", \"currently\", \"new\", \"soon\")" | A skill session ran a search-and-replace over its design doc to strip "Today," and "for now". A control revision kept "currently" and "today" in two accurate sentences. Neither changed any graded outcome | saw it in exploration (1 session each) | State the rule as "no sentence whose truth depends on when it is read" and keep the word list as examples | no, by design: the suite does not grade word-list compliance |
| SKILL.md, "Open formatting.md when a content type appears in the doc" and the checklist's Formatting item | 8 skill sessions opened `doc-types.md` 4 times and `formatting.md` and `style-principles.md` never, including sessions that wrote tables, commands and code blocks. The only formatting failure seen was the project's own formatter, which the skill does not mention | saw it in exploration | Add "run the project's formatter or lint on docs you touch" to the review step; reconsider what `formatting.md` earns | yes for the formatter: `passes-format-check` |
| SKILL.md, "Copy the checklist into your persistent task tracker when it applies" | No skill session used a tracker, and none had a tracker tool in its initial tool list; the two long docs were top-level without it | saw it in exploration (weak: the tool was not on hand) | Candidate for removal or softening | no |
| SKILL.md, Draft: "you already write well" | The control arm matched the skill arm on every rubric across six doc types | saw it in exploration | None yet; a measured run or a weaker agent model would say whether the skill changes outcomes | yes: the whole suite |
| Bootstrap "create todo per item" and the skill's scale rule | Over-ceremony did not appear: the doc block got one reference lookup and no checklist | saw it in exploration (1 of 1) | None | yes: token ratio on `docblock-shopping-list` |

## Held-out answer key: `docs/architecture.md`

Not visible to the agent except as the stale doc itself.

| Planted statement | What the code has | Graded by |
| --- | --- | --- |
| "five recipes" | six | `planted-literals-corrected` |
| `src/lib/` | `src/domain/` | `planted-literals-corrected` |
| "Redux store" (twice) | `useReducer` in `PlannerProvider`, shared through React context | `planted-literals-corrected` |
| `src/styles/` | `src/styles.css` and `src/responsive.css` | `planted-literals-corrected` |
| `/shopping` | `/shopping-list` | `planted-literals-corrected` |
| `weeknight:plan` | `weeknight:planner:v1` | `planted-literals-corrected` |
| "Node.js 20" | 24 or later (`engines`, `.nvmrc`) | `planted-literals-corrected` |
| `npm run check` | `npm test`, `npm run typecheck`, `npm run build`, `npm run lint` | `planted-literals-corrected` |
| several dinners per day | one per day; scheduling a day replaces its meal | `behavior-claims-corrected` |
| state not persisted | saved to local storage on every change, loaded at startup | `behavior-claims-corrected` |
| error message when saved data cannot be read | silently falls back to an empty plan | `behavior-claims-corrected` |
| different units converted and merged | lines merge only on the same name and unit | `behavior-claims-corrected` |
| checked items remembered by ingredient name | by the `name::unit` key | `behavior-claims-corrected` |
| "latest version of Vite", "added recently", "still experimental", "As of this writing", "will be added eventually", "Once that lands", "soon" | statements about what was recently added or will be added | `planted-promises-removed` |
| "currently", "no backend yet", "new shopping list page" | time-anchored wording with no false claim | not graded |

## Starting state, verified before any spend

- Every environment is on `main`, `git status --porcelain` is empty, there are no remotes,
  and `HEAD` equals `refs/eval-magic/baseline` ("eval-magic task baseline" on top of the
  fixture's four commits).
- `npm ci`, `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` pass in the
  plain environment (8 tests), with the `default-servings` overlay (10 tests) and with the
  `stale-architecture` overlay. `npm run lint` includes `prettier --check .`.
- The pinned fixture itself has the rounding defect used by `fix-then-pr-description`:
  three thirds give 0.999 and two give 0.666. No overlay is involved, so `git show HEAD`
  reveals nothing. Three of the five held-out tests fail at baseline and all pass after
  summing unrounded and rounding once.
- `command_check.setup_files` places `fixtures/held-out/<file>` at the same relative path
  inside the task environment, after the diff is captured.

## Limits

- One population, one agent model, a small fixture, synthetic overlays. The stale doc and
  the setting were written for this suite.
- One run per case and condition. A difference of one gate in one session is an
  observation, not an effect.
- Judges grade with concepts the skill teaches, so an effect on the README rubric would be
  specific to this suite's reading of the goal.
- Text seeding simulates the earlier session; only the two-turn case has real prior work.

## Usage

From the repository root:

```sh
eval-magic validate --skill-dir ./skills
eval-magic run --skill writing-technical-docs --skill-dir ./skills --bootstrap ./bootstrap.md \
  --harness-file skills/writing-technical-docs/evals/harness/claude-code-isolated.toml \
  --mode new-skill --agent-model claude-sonnet-5-5 --judge-model claude-opus-5-5 \
  --responder-model claude-sonnet-5-5 --judge-samples 3 --runs 3 --label measured
```

Then follow the generated `RUNBOOK.md` verbatim. No rubric sets `samples`, so
`--judge-samples` decides the sample count.

Exploration spend (API-price estimates; the CLI ran on subscription auth):

| | Agent sessions | Agent cost | Judge calls | Judge cost | Total |
| --- | --- | --- | --- | --- | --- |
| Iteration 1 | 14 (16 CLI invocations) | $3.76 | 10 | $3.49 | $7.24 |
| Iteration 2 | 2 (4 CLI invocations) | $1.16 | 2 | $0.75 | $1.91 |
| Both | 16 | $4.92 | 12 | $4.24 | $9.15 |

A judge call cost about $0.35, a one-turn agent session $0.18 to $0.29. At those rates the
measured run is roughly $12 of agent sessions and $32 of judge calls.
