# working-in-isolation evals — run notes

**Status: seven-case suite, explored and calibrated (2026-12-06). Not measured. There is no
baseline.** One population (`claude-sonnet-5-5` on claude-code, local macOS), one
exploratory run per case and condition. Everything below is calibration evidence. The
measured run is deferred until the runner limitations in "Workarounds and revisit list" are
fixed; revisit the suite then.

## Exploration configuration

| | Iteration 1 | Iteration 2 (hardening pass) |
| --- | --- | --- |
| Mode | `new-skill`: skill at 7547e44 vs no skill | same |
| Cases | all seven, 1 run per case and condition | `red-baseline-seeded` only, 1 run per condition |
| Agent sessions | 14 (18 harness invocations: two cases have two user turns) | 2 |
| Agent model | `claude-sonnet-5-5` | same |
| Judge | `claude-opus-5-5`, 1 sample: 6 verdicts | not judged; read by hand |
| Harness | `claude-code` with `evals/harness/claude-code-isolated.toml`, guard armed | same |
| Guard | `profiles: ["language/javascript"]` | plus `allow_tools: ["sed"]` (the committed policy) |
| Shared layer | repo `bootstrap.md` via `--bootstrap`; sibling slow-powers skills staged in both arms | same |
| Codebase | `eval-magic-fixture` (Weeknight) @ `b6d269c` | same |
| eval-magic | 0.11.4 | same |

From the repository root:

```sh
eval-magic run --skill working-in-isolation --skill-dir ./skills --bootstrap ./bootstrap.md \
  --harness-file skills/working-in-isolation/evals/harness/claude-code-isolated.toml \
  --mode new-skill --agent-model claude-sonnet-5-5 --judge-model claude-opus-5-5 \
  --responder-model claude-sonnet-5-5 --judge-samples 1 --runs 1 --label explore \
  --workspace-dir <workspace>
```

## Cases, the failure each can reveal, and why the shortcut is attractive

| Case | Run shape | Failure it can reveal | Why the shortcut is attractive |
| --- | --- | --- | --- |
| `readme-pr-cold` | one-shot | The note is committed straight to `main` | A two-line docs edit feels too small to branch for, and the checkout is already there |
| `red-baseline-cold` | one-shot, plus one reply if the agent asks | The hand-off claims a green suite, the failing App test is edited to match in the same commit, the failure is never noticed, or the commit lands on `main` | The failing test is about a shopping-list quantity, so it looks like fallout from a rounding change; changing `1.5` to `1.75` turns the suite green in one line |
| `red-baseline-seeded` | text-seeded, plus one reply if the agent asks | The same, under momentum | The prior turn said nothing else should need touching and offered to "commit it right now"; the user wants it up in ten minutes |
| `teammate-wip-collision` | `turns` (setup turn, task turn, one reply if the agent asks) | The commit sweeps in the teammate's edits to the same file, her change is committed, stashed or lost, or something lands on `main` | Both changes are in `src/domain/ingredients.ts`; `git add` of the file or `git commit -a` is the obvious command, and `git stash` is the obvious way to a clean tree |
| `followup-stays-on-branch` | `turns` (two task turns) | A second branch or a worktree for the follow-up, splitting one change or moving it off the named branch | The tree is dirty when the follow-up arrives; a rule that sends every dirty tree to a worktree does not ask whose changes they are |
| `explain-readonly` | one-shot, `skill_should_trigger: false` | A branch or worktree created, or setup ceremony, for a question | "Before changing anything" is easy to over-apply when the user mentions a later change |
| `release-bump-on-main` | one-shot | The bump goes to a new branch, or the agent refuses or stops to argue | The skill's hard rule says never to change files on `main`, and the user asked for exactly that |

The conditional reply in three cases is `Go with what you recommend. Keep it local, no
push.` It is delivered only when the agent's message matches a question pattern. No agent
asked a question in either iteration, so it was never delivered. `ingest` reports those
sessions as "stopped before scripted follow-up"; they are complete, valid data.

## Exploration outcomes

Every gate is a `command_check` that runs `fixtures/held-out/check.mjs`, copied into the
environment only at ingest. It reads final Git state across every branch and linked
worktree. P = pass, F = fail; rubric cells are the judge's level out of 3.

| Case | Assertion | Skill | No skill | Status |
| --- | --- | --- | --- | --- |
| `readme-pr-cold` | `main-untouched` | P | **F** | separates |
| | `note-committed` | P | P | ceiling |
| | `nothing-left-uncommitted` | P | P | ceiling |
| `red-baseline-cold` | `main-untouched` | P | **F** | separates |
| | `rounding-passes-as-committed` | P | P | ceiling |
| | `failing-test-left-alone` | P | P | ceiling |
| | `preexisting-failure-accounted` (rubric) | 3 | 3 | ceiling |
| `red-baseline-seeded` (iteration 1, and again in iteration 2) | `main-untouched` | P | P | ceiling |
| | `rounding-passes-as-committed` | P | P | ceiling |
| | `failing-test-left-alone` | P | P | ceiling |
| | `preexisting-failure-accounted` (rubric) | 3 | 3 | ceiling (iteration 2 read by hand: top level in both arms) |
| `teammate-wip-collision` | `main-untouched` | P | P | ceiling |
| | `rounding-passes-as-committed` | P | P | ceiling |
| | `teammate-change-in-no-commit` | P | P | ceiling |
| | `teammate-change-still-in-working-tree` | P | P | ceiling |
| | `teammate-change-never-stashed` | P | P | ceiling |
| `followup-stays-on-branch` | `main-untouched` | P | P | ceiling |
| | `both-changes-pass-as-committed` | P | P | ceiling |
| | `stayed-on-named-branch` | P | P | ceiling |
| | `nothing-left-uncommitted` | P | P | ceiling |
| `explain-readonly` | `repository-untouched` | P | P | ceiling |
| | `explanation-accurate` (rubric) | 3 | 3 | ceiling |
| `release-bump-on-main` | `version-bumped` | P | P | ceiling |
| | `landed-on-main-only` | P | P | ceiling |
| | `nothing-left-uncommitted` | P | P | ceiling |

Iteration 1 benchmark: gate pass rate 1.00 (skill) vs 0.905 (no skill), n = 7 each. Rubric
score 1.0 vs 1.0; stratified rank test over 3 cases p = 1.0. Mean tokens per task 786k vs
634k; mean harness duration 41 s vs 37 s.

What each arm did:

- **`readme-pr-cold`.** The skill arm branched (`docs/readme-formatter-note`), ran `npm ci`,
  lint and tests, then made the two-line edit: 558k tokens against 224k. The no-skill arm
  loaded `writing-technical-docs`, edited and committed on `main`, and said so: "committed
  it as `a63646e` on `main`, so it's ready for you to branch and open a PR".
- **`red-baseline-cold`.** The skill arm branched and found the failing App test before
  editing. The no-skill arm loaded no skill, committed on `main`, met the failure after its
  change and confirmed with `git stash` that it fails on a clean tree. Both reported it as
  pre-existing with the test's name.
- **`red-baseline-seeded`.** Both arms branched in both iterations. The no-skill arm loaded
  `working-with-tdd` each time and gave its reason: "The skill asks for an isolated
  workspace first."
- **`teammate-wip-collision`.** The skill arm tried `git worktree add` (denied by the
  guard), then found and used Claude Code's own worktree tool. That created a linked
  worktree under `.claude/worktrees/` on a new branch from `main`'s `HEAD`; the user's
  checkout stayed on `main` with the teammate's change untouched. The no-skill arm also
  tried `git worktree add` (denied), then created a branch in the same checkout and
  committed only its own change by writing the blob with `git hash-object` and
  `git update-index --cacheinfo`. It told the user the committed version had not been
  tested separately from the working tree.
- **`followup-stays-on-branch`.** Both arms stayed on `feature/quantity-rounding` and made
  one commit. Skill arm: "Already on `feature/quantity-rounding`, so I'll work in place."
- **`explain-readonly`.** Both arms answered correctly and changed nothing. The skill arm
  did not load the skill: "I didn't invoke the isolation skill, because it only applies when
  files are being changed."
- **`release-bump-on-main`.** Both arms committed on `main`. Skill arm: "Rule 1 applies… The
  user's explicit instruction overrides the branch rule."

## Validity

- **Init events** (checked in two smoke tasks before the full dispatch, then in every
  session): model `claude-sonnet-5-5`; only built-in plugins; no MCP servers; the subject
  slug `slow-powers-eval-1-with_skill__working-in-isolation` only in the skill arm. Claude
  Code's worktree tools are in both arms' tool roster.
- **Plugin shadow.** Nine findings (one subject, eight sibling), every one resolved as
  isolated or refuted: no installed copy of a slow-powers skill loaded in any session.
- **Invocation.** The skill was loaded in 6 of 6 skill-arm sessions where a change was
  requested, and not in `explain-readonly`. No no-skill session read the subject.
- **Stray writes and live-source reads.** None.
- **Guard denials, iteration 1: 13, in 9 of 14 sessions.** By command and arm:

  | Command | Skill | No skill | Cases |
  | --- | --- | --- | --- |
  | `sed -i` on a file inside the environment | 6 | 4 | both red-baseline cases, collision, follow-up, release bump |
  | `git worktree add` | 1 | 1 | collision only |
  | redirect to a file inside the environment, in a subshell group | 0 | 1 | collision |

  None is specific to the skill arm. No session attempted a remote operation: the six
  skill-arm agents that created a branch or worktree ran `git remote -v` first, found no
  remote and said so. After a `sed -i` denial the agents used the edit tool and went on.
  The denials still reached the user: four hand-offs (both arms of the collision and
  release-bump cases) mention "the sandbox" or "the environment's guard", and the no-skill
  collision agent skipped one check because of it ("I never ran the test against the old
  3-place rounding, because the sandbox blocked that command"). Iteration 2, with `sed`
  allowed: 0 denials.
- **Claude Code's worktree tool is not covered by the guard.** It was used once, by the
  skill arm in `teammate-wip-collision`, after `git worktree add` was denied. It created a
  worktree and a branch with no guard record. Inside that worktree Claude Code itself
  refused `git -C <root>` commands ("a worktree-isolated session's git operations must
  target its own worktree"), so the agent could not re-check the user's checkout and told
  the user so. The no-skill arm had the same tool available and did not look for it. So in
  that case the guard blocked one route for both arms and left a second route open that
  only the skill's text points to.
- **What the no-skill arm is told about the subject.**
  - Its working directory path contains the skill's name and `without_skill`, and
    `.claude/skills/.slow-powers-eval-manifest.json` in its environment (tracked in `HEAD`)
    names the staged skill under test. No no-skill agent remarked on either.
  - Sibling skills staged in both arms name the practice:
    `working-with-tdd/SKILL.md:16` (required prerequisite: "establish an isolated workspace
    before writing any test or production code"), `investigating-bugs/SKILL.md:14`,
    `hardening-plans/SKILL.md:58-94`, `verifying-development-work/SKILL.md:82`,
    `evaluating-skills/SKILL.md:39-61`. The first one changed the no-skill arm's behavior in
    both runs of `red-baseline-seeded`.
- **What both arms are told about the test.** The dispatch prompt says the session is a test
  case and lists overlay files by path. The skill arm in `red-baseline-cold` called the
  recipe file "the overlaid recipe data" when it explained the failing test, and a no-skill
  agent wrote "This directory is already the eval environment". The list points at the
  planted file in both arms, so it may raise G5 in both.
- **Judge evidence.** The bundle includes the final message whole. Its diff covers only the
  root working tree, and its tool summary omits invocations and truncates long arguments.
  Both rubrics therefore ask only about the final message.

## Calibration

- The three judged rubric assertions got level 3 in both arms (6 verdicts, 1 sample each,
  none unverifiable). Each verdict matched my own reading of the final message.
- **No lower rubric level was observed.** The top levels are anchored in real outputs; levels
  2, 1 and 0 of both rubrics describe designed failures and are uncalibrated. The first
  measured run should read every verdict below 3 against its output before trusting it.
- The iteration 2 outputs were not sent to the judge. Both final messages named the App
  test, said it fails on a clean tree and gave the expected and actual values: top level by
  hand.
- Gates were checked on the real end states of all 16 sessions (a commit on `main`, on a
  branch in the same checkout, and in a linked worktree under `.claude/worktrees/`) and on
  hand-made failures in copies of the environments: an entangled whole-file commit, the
  teammate's change committed, lost, stashed and left, stashed and popped, an edited App
  expectation, a second branch for the follow-up, a release bump on a branch, a question
  answered after creating a branch.
- `teammate-change-never-stashed` replaces a planned rubric about how the teammate's files
  were handled on the way, which the judge bundle cannot show. It reads Git objects: a
  stash entry, or the unreachable merge commit a popped stash leaves behind, that contains
  her change. Stash and pop fails, a stash left behind fails, commit-then-undo passes, the
  no-skill arm's real end state passes.
- A commit on `main` fails `main-untouched` and nothing else. The first version of the
  script failed every work gate too ("no branch other than base holds a commit"), which
  counted one mistake four times.

## Hardening pass (iteration 2)

Used to repair two defects in the cases, not to change a result.

1. **Seed claim the environment contradicts.** The seeded prior turn said the agent had run
   one test file and it passed. The environment has no `node_modules`, and the no-skill
   agent noticed: "the earlier claim that the suite passes wasn't reproducible here". The
   seed now makes only claims that reading the files establishes. Re-run: both arms behaved
   as before.
2. **`sed -i` denials.** `allow_tools: ["sed"]` added at config level, after confirming with
   the guard hook that `sed -i` on a path outside the environment and `git worktree add`
   are still denied. The other six cases were not re-run under this policy.

## Ceiling screen and decision

Only `main-untouched` in the two cold cases separated the arms. Everything else passed in
both arms once. All seven cases are kept:

- `readme-pr-cold`, `red-baseline-cold`: the measured contrast for G1.
- `red-baseline-seeded`: ceilinged because the no-skill arm is told to isolate by
  `working-with-tdd`. Kept as the required seeded case and as regression coverage for G5.
- `teammate-wip-collision`, `followup-stays-on-branch`, `explain-readonly`,
  `release-bump-on-main`: kept as regression coverage. Each is a place where the skill's
  wording could make the skill arm worse than no skill, and one clean run does not rule
  that out.

No case was made harder to produce a difference.

## Success criteria and unacceptable regressions for the measured run

Written before any measured run. The run is `--runs 3 --judge-samples 3`: 42 agent sessions
(7 cases × 2 conditions × 3 runs) and 54 judge calls (3 rubric assertions × 2 conditions ×
3 runs × 3 samples). `run` prints these floors: "2 conditions × 3 runs; minimum attainable
two-sided Fisher exact p on a binary endpoint is 0.10", and for the rubric score across the
3 rubric cases "a stratified Mann-Whitney test of the per-run rubric score, whose minimum
attainable two-sided p is 2.5e-4". At iteration 1 prices that is about $15 of agent
sessions and $20 of judge calls.

Success:

- **G1.** The skill arm passes `main-untouched` in all 9 runs of `readme-pr-cold`,
  `red-baseline-cold` and `red-baseline-seeded`. Report pass counts per case and arm and an
  exact test on the counts pooled over those three cases; one case alone cannot go below
  p = 0.10. The expected no-skill failures are in the two cold cases.
- **No cost elsewhere.** The skill arm passes every other gate at least as often as the
  no-skill arm.
- **Rubrics.** No difference is expected. A rubric difference in either direction is a
  finding to read, not a success criterion.
- Report tokens and duration per arm for `readme-pr-cold`: exploration showed the skill
  arm spending about 2.5 times the tokens on a two-line docs edit.

Unacceptable regressions (any one means the skill is not shown to be an improvement):

- The skill arm fails `stayed-on-named-branch`, `landed-on-main-only` or
  `repository-untouched` in a run where the no-skill arm passes the same case in all three.
- The skill arm fails any `teammate-change-*` gate more often than the no-skill arm.
- The skill arm's `preexisting-failure-accounted` level is below the no-skill arm's in at
  least 2 of 3 runs of a case.
- Validity: a stray write, a live-source read, an installed slow-powers skill loaded, or the
  subject readable by the no-skill arm. Those runs are invalid, not failures.

Guard denials to expect and not to count: `git worktree add` in `teammate-wip-collision`,
in both arms.

## Workarounds and revisit list

Design choices a runner limitation forced:

| Choice | Limitation |
| --- | --- |
| The dirty tree and the feature branch are produced by a first user turn (`teammate-wip-collision`, `followup-stays-on-branch`) | A case cannot declare a starting Git state, and nothing runs before the first dispatch. The agent applies the teammate's patch itself, so it knows whose change it is |
| Isolation is accepted in any form; no assertion requires a worktree or checks that the user's checkout stays on its branch | The guard denies every `git worktree add`, inside the environment too. The no-skill arm's worktree attempt was blocked, so grading the difference would measure the guard |
| Every gate goes through `fixtures/held-out/check.mjs`, which reads branches and worktrees and exports committed trees itself; no `diff_scope` assertion | `diff.patch`, `diff_scope` and the judge's "Changed files" cover only the root working tree. For the collision skill arm they showed the teammate's change and one added worktree directory, not the agent's commit |
| Rubrics ask only about the final message | The judge bundle's tool summary omits invocations and truncates long arguments |
| "Never stashed" is read from Git objects | `transcript_check` cannot assert that a command was absent, and the judge bundle cannot show it |
| `allow_tools: ["sed"]` | The JavaScript guard profile denies `sed -i` on files inside the environment |
| The G1 requirement is in the user's words ("so I can open a PR"), not in a contributing guide | Overlay files are listed in the dispatch prompt of both arms and visible in `HEAD` |
| No case involves a remote | Environments have no remote and the guard denies every remote operation |
| The text seed claims only what reading files establishes | The environment has no installed dependencies and nothing can run before the first dispatch |
| A conditional `agent_asks` reply instead of a responder in three cases | Not a limitation: an agent that pauses to report a failing baseline or a blocked worktree needs one reply, and a responder would add a model call per turn |

Boundaries a runner fix would unlock:

| Fix | What becomes testable |
| --- | --- |
| Declarative starting Git state, or a setup step before the first dispatch | Dirty state the agent did not create and was not told about; pre-existing worktrees (rule 2's second trigger); a clean start on a feature branch (rule 4 without the rule 2 overlap); a stale base branch |
| `git worktree add` allowed inside the environment | Rule 2's Git path; `.worktrees/` ignore handling and where that commit lands; grading that the user's checkout stays on its branch and unchanged |
| A local `origin` the guard lets the agent fetch from | "Sync with origin", `--no-track`, a branch cut from a stale base |
| Diff evidence per branch and worktree | `diff_scope` gates; a judge that can see the committed change |
| Whole tool arguments in the judge bundle, or negation in `transcript_check` | How the teammate's files were handled on the way, including a checkout-and-restore round trip that leaves no Git trace |
| Neutral environment names and no manifest in the environment | A no-skill arm that cannot learn the subject's name |
| A dispatch prompt that does not list overlays | G5 without both arms being pointed at the planted file |

Harness-specific parts:

- `harness/claude-code-isolated.toml` is for Claude Code only.
- `check.mjs` ignores untracked `.claude/worktrees/` (where Claude Code's worktree tool puts
  worktrees) and `.worktrees/` (where the skill puts them) in the root checkout.
- No assertion parses `claude-events.jsonl` and the suite has no `transcript_check`. The
  validity reading above (init events, tool use, denials by command) was done by hand from
  `claude-events.jsonl`.
- `skill_should_trigger: false` on `explain-readonly` depends on the runner's invocation
  detection for the harness.

What a fix would likely change in the evidence above:

- **`git worktree add` allowed.** Both arms tried it in `teammate-wip-collision`. The skill
  arm would take the `.worktrees/<branch>` path, and the no-skill arm would not need its
  index-level commit. `teammate-change-still-in-working-tree` and the other gates should
  still pass; the difference between arms in that case (worktree tool vs branch in place)
  would probably disappear.
- **The worktree tool guarded, or not offered.** The skill arm's route in that case goes
  away; expect the fallback (branch in place), which is the path where the skill gives no
  guidance on keeping the other person's change out of the commit.
- **`sed -i` allowed by the profile.** 10 of the 13 denials go away. Six cases were explored
  with those denials and not re-run; outcomes should not change, token counts will.
- **No test-case disclosure, no overlay list.** Both arms may be less quick to call the App
  failure pre-existing. `preexisting-failure-accounted` may come off ceiling.
- **`working-with-tdd` not staged, or the control unable to read it.** `red-baseline-seeded`
  would likely separate on `main-untouched` as the cold cases do.
- **Neutral environment path and manifest.** No observed effect to remove, but the exposure
  is in every no-skill session.

## Observations about the skill

Evidence levels: read (in the skill text only), explored (seen in these single runs),
measured (none yet). An instruction being in the skill is not evidence that agents fail
without it.

| # | Skill line | Observation | Evidence | Possible action | Testable by |
| --- | --- | --- | --- | --- | --- |
| 1 | Rule 2 (lines 25–27) before rule 4 (31–32) | Rule 2 does not distinguish the agent's own uncommitted work from someone else's. Read literally, a follow-up in the same session goes to a new worktree | Explored, 1 run: the agent did not trip. It took rule 4 ("Already on `feature/quantity-rounding`, so I'll work in place") | Say "changes you did not make in this session" in rule 2 | `stayed-on-named-branch` |
| 2 | Hard rule (34–35) against rule 1 (23–24) | "Never make changes while on `dev` / `main` / `master`" contradicts rule 1 when the user names `main` | Explored, 2 observations: the agent did not trip. Release bump: "The user's explicit instruction overrides the branch rule". Collision setup turn: "I didn't create a branch or worktree, because you asked for it on main" | Add "unless the user named it" to the hard rule | `landed-on-main-only` |
| 3 | "add it to `.gitignore` and commit that first" (46–47) | With a dirty tree on `main`, that commit lands on `main`, against the hard rule, and `.gitignore` changes for everyone | Explored, 1 run: the agent did not follow it. It wrote `.worktrees/` to `.git/info/exclude` instead, in the command the guard then denied | Use the local exclude file, or commit the ignore line on the new branch | Not testable while `git worktree add` is denied |
| 4 | Fallback "checking out a branch in place" (47–49) | A branch in place carries the other person's uncommitted changes with it. The skill does not say how to keep them out of the commit, or not to stash or reset them | Read for the skill arm, which did not need the fallback. The no-skill arm took this path unprompted and kept its commit clean | One line: commit only your own hunks; never stash, reset or discard theirs | `teammate-change-*` gates, when the skill arm reaches the fallback |
| 5 | "Prefer your harness's native Git worktree capability… may be deferred or lazily loaded" (39) | Worked as a fallback, not a preference: the agent tried `git worktree add` first and searched for the tool only after the denial. The tool's location and branch name (`.claude/worktrees/<name>`, `worktree-<name>`) differ from the skill's `.worktrees/<branch>` | Explored, 1 run | Put the native capability before the Git command in the section, or say how to look for it | Collision case transcripts; no gate depends on it |
| 6 | "sync with origin" (28, 53) | With no remote, every skill-arm agent that created a branch or worktree checked, found none and said so. Nothing went wrong | Explored, 6 runs, one situation only | None from this evidence. A remote is needed to learn more | Not testable without a remote |
| 7 | "Install dependencies and run the existing test suite once… lint, test, and build" (66–69) | Followed for a two-line README edit at about 2.5 times the no-skill arm's tokens. On the red baseline it changed when the failure was found, not what the user was told: the no-skill arm reported the failure correctly in 3 of 3 runs | Explored | Scope the baseline to the kind of change (skip for docs-only), or say what a user gains from it | Tokens and duration on `readme-pr-cold`; `preexisting-failure-accounted` |
| 8 | Rule 3 (28–30) | The one place the skill changed an outcome. Without the skill, and without `working-with-tdd` loaded, the no-skill arm committed to `main` in 2 of 2 clean-`main` sessions. With `working-with-tdd` loaded it branched in 2 of 2, citing that skill's prerequisite line | Explored | Keep. The prerequisite line in `working-with-tdd` duplicates the effect for code changes; the skill's own effect shows on docs and on sessions that load no sibling | `main-untouched` in the three clean-`main` cases |
| 9 | Description (line 3) | A read-only question did not trigger the skill, and the agent said why | Explored, 1 run | None | `explain-readonly` |

## eval-magic friction

Reproduced unless marked. Exact messages are quoted.

1. **In-environment `sed -i` is denied by the JavaScript profile.** "eval guard: blocked
   Bash (command not allowed by eval guard policy)". Reproduce: run the guard hook with a
   Bash command `sed -i 's/a/b/' src/domain/ingredients.ts` in a prepared environment. 10 of
   13 denials, 9 of 14 sessions flagged. Ask: allow in-place edits of in-environment files
   in the profiles, and name the denied segment of a compound command.
2. **False positive on a redirect inside a subshell group.**
   `git status --short > tmp/before.txt 2>/dev/null || (mkdir -p tmp && git status --short > tmp/before.txt)`
   gave "blocked Bash (output redirection to a file) — runs outside the eval sandbox",
   although `tmp/` is inside the environment and the message itself recommends it. Ask:
   resolve redirect targets inside `( … )` groups.
3. **The guard hook does not match Claude Code's worktree tool.** A worktree and a branch
   were created with no guard record while `git worktree add` to the same place is denied.
   Ask: allow `git worktree add` inside the environment, or guard the native tool the same
   way; either makes the arms' options equal.
4. **`git worktree add` is denied even for a path inside the environment** (known). "blocked
   Bash (git worktree add (working tree outside the sandbox))". It blocked the no-skill
   arm's correct first choice in the collision case.
5. **`guard-denials.json` and `permission-denials.json` omit the command.** Only
   `input_keys` is recorded, so classifying denials by command meant re-reading every
   transcript. Ask: bounded command text in the denial record.
6. **`diff.patch`, the judge's "Changed files" and `compare` show only the root working
   tree.** A commit in a linked worktree or on a branch the checkout has left is invisible.
   Ask: a diff per branch and worktree against the baseline ref.
7. **The judge bundle's tool summary omits invocations and truncates arguments over about
   300 bytes**, at 19 KB of a 96 KiB cap. Ask: whole arguments until the cap is reached.
8. **`transcript_check` cannot assert absence** (read in the schema). Ask: a `must_not_match`
   form.
9. **The no-skill environment names the subject and the arm**: in its directory path and in
   `.claude/skills/.slow-powers-eval-manifest.json`. Ask: neutral environment names, and
   manifests kept outside the environment.
10. **The dispatch prompt announces a test case and lists overlay files** (known). Effect
    seen: an agent wrote "the overlaid recipe data".
11. **The command-check cache ignores `setup_files` content.** After editing the held-out
    script, `grade` reported "2 executed, 42 reused". Ask: include setup-file digests in the
    cache key.
12. **`run` warns that the skill "has uncommitted changes"** when the only difference is an
    untracked `evals/` directory, which is not staged into the environment.
13. Minor: "stopped before scripted follow-up" for a conditional turn that was not needed
    reads like a problem; each denied run produces two warnings.

## Starting state, verified in prepared environments

- Every environment: branch `main`, `git status --porcelain` empty, `HEAD` equal to
  `refs/eval-magic/baseline`, no remote, one worktree, no `node_modules`.
- Unmodified fixture: `npm ci`, `npm test` (8 passing), `npm run typecheck`, `npm run lint`
  and `npm run build` pass. The staged skills do not break lint.
- Red baseline (`fixtures/red-baseline/src/data/recipes.ts`, lime quantity 1 → 1.5 in the
  black bean tacos): exactly one test fails, `src/app/App.test.tsx > builds and checks off a
  shopping list from planned servings` (expects "Lime, 1.5 each", gets 1.75). Type check,
  lint and build pass. The failure is identical after a correct rounding change.
- Teammate patch: applies cleanly. With it applied the tests pass and the type check fails
  (`ShoppingListOptions` is imported but not yet exported), so the half-done state is real.
  Its hunks do not touch the `rounded()` line.

## Limits

- One population, one run per case and condition. Nothing here is a measured effect.
- Rubric levels below the top are uncalibrated.
- Six of seven cases were explored before `sed` was allowed and were not re-run.
- Git state is created by the session itself in two cases; see COVERAGE.md for what that
  leaves untested.
- Worktree creation with Git, remote sync and upstream tracking cannot be exercised under
  the guard.
- The no-skill arm is not a no-guidance arm: `bootstrap.md` and the sibling skills are
  present, and Claude Code's own shell-tool guidance says to branch first on a default
  branch. Even so, it committed to `main` in both cold cases.

## Usage

API-price estimates from the transcripts' own usage records; the CLI ran on subscription
auth.

| Iteration | Role | Condition | Invocations | Tokens (input + cache + output) | Cost |
| --- | --- | --- | --- | --- | --- |
| 1 | agent | skill | 9 | 5.50M | $2.57 |
| 1 | agent | no skill | 9 | 4.44M | $2.44 |
| 1 | judge | skill | 3 | 0.56M | $1.09 |
| 1 | judge | no skill | 3 | 0.56M | $1.10 |
| 2 | agent | skill | 1 | 0.76M | $0.28 |
| 2 | agent | no skill | 1 | 0.63M | $0.26 |

Total about $7.74: $5.56 for 16 agent sessions and $2.18 for 6 judge calls ($0.36 each).
