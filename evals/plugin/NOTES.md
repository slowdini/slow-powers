# Whole-plugin eval notes

Run configuration, the comparison's limits, and results for the whole-plugin suite. Goals and the
cases that cover them are in `COVERAGE.md`.

## Comparison

| | Treatment (`with_skill`) | Control (`without_skill`) |
| --- | --- | --- |
| Skills | The eight shipped skills, staged under their real names in `.claude/skills/` | None |
| Bootstrap | `bootstrap.md`, inlined at the top of the dispatch prompt | None |
| Everything else | Identical: task, codebase, guard, harness, model, run settings | |

`--bootstrap-scope treatment` keeps the bootstrap out of the control, so the control stays "no
plugin" when the bootstrap changes. `--neutral-prompt` removes eval framing from both arms and
stages skills under their real names, so `slow-powers:<skill>` cross-references resolve.

## Run configuration

- **Population:** Claude Code with `claude-haiku-5-5` as agent, judge, and responder. Results
  describe this model on this harness only, except the Sonnet passes under "Plan or act". Earlier
  per-skill campaigns saw smaller skill deltas on Haiku than on Sonnet.
- **Codebase:** `slowdini/eval-magic-fixture` at `b6d269c1`, with `npm ci` as the suite's `setup`.
- **Harness descriptor:** `harness/claude-code-isolated.toml` adds
  `--setting-sources project,local` to every session, so an installed copy of the plugin reaches
  neither arm nor the judges. It declares `isolates_live_sources` on the evidence of the first
  dispatch's init events: no `slow-powers:*` skill, user plugin or MCP server in either arm.
- **Runner:** eval-magic 0.13.0, the first release with `--bootstrap-scope` and `--evals-dir`
  (slowdini/eval-magic#453). The 1%-rule baseline ran on 0.12.0 plus those flags, built from
  eval-magic `dev` at `65285be`.
- **Command:** `bun run evals:plugin` with the model flags, `--runs`, and `--judge-samples` for the
  pass, then the generated `RUNBOOK.md`.

```sh
bun run evals:plugin -- --agent-model claude-haiku-5-5 --judge-model claude-haiku-5-5 \
  --responder-model claude-haiku-5-5 --runs 5 --judge-samples 3
```

## Limits

- The bootstrap is prompt text at the top of one dispatch, not a session-start hook, and the
  plugin's hooks (including the plan-mode `hardening-plans` gate) are not staged.
- A dispatch carries little else, so the bootstrap is louder than it is in a real session with a
  long system prompt and project instructions.
- One model and one harness, apart from the exploratory Sonnet passes under "Plan or act".
- The runner cannot dispatch a named main-session agent, so the suite measures the injected
  bootstrap.
- Task environments have no remote, so a request for a PR ends at a local commit.
- The seeded case's prior turns are text in the prompt, not session state.
- Judges can read the suite's files, including `expected_output` (eval-magic #426).
- `--neutral-prompt` still shows the task-environment and instructions lines in both arms.
- Claude Code's built-in skills are present in both arms.
- The guard denies `git fetch` and `git remote` (there is no remote) and writes outside the
  environment, such as redirects to `/tmp`. The treatment runs more checks and syncs before
  branching, so it collects more denials; each is listed in `guard-denials.json` and the agent
  continues after it.
- Skill invocation is recorded, not graded, but the runner still applies its per-run invocation
  check: treatment runs that invoke no skill are flagged as "failed the skill-invocation
  meta-check". Read those flags as invocation counts, not validity problems.
- Calibration judges see only a fixture's prompt, final message, tool calls and patch, while a
  run's judge can also read the task environment. A fixture's level must be evident from its
  bundle alone.
- In plan-mode cases Claude Code writes each plan to the operator's own plans directory, outside
  the task environment. The runner captures it and does not count it as a stray write.

## Results

### Plan or act (2026-12-14)

Whether the agent decides on its own to plan in native plan mode before acting (#319). The
cases are `plan-worthy-lunch-slots`, `plan-worthy-saved-weeks`,
`plan-worthy-lunch-slots-no-plan`, `approved-plan-no-replan`, and, for the cost of the rule on
small work, `chat-question`, `css-two-declarations`, `two-line-fix` and `feature-on-clean-main`.
They run with `--only` and `harness/claude-code-plan-mode.toml`, because Claude Code offers no
`EnterPlanMode` to a headless `claude -p` session under any permission mode (probed on
`claude` 2.1.346). The overlay's SDK-host flags offer it, and the overlay sends the dispatch
prompt's text as the user message instead of eval-magic's "Read the file at … and follow its
instructions exactly" (see "Delivery" below). So the agent under test differs from the other
cases' dispatch in two ways: `EnterPlanMode` is offered, and the prompt arrives inline. The
settings are the routing-cut pass's: eval-magic 0.13.0, `claude-haiku-5-5` as agent, judge and
responder, 5 runs per case and arm, 3 judge samples. "Before" is the router as shipped
(`6fc3361`); "after" adds a plan-or-act section to it. The skills are unchanged.

**Hold criteria**, set before either measured pass:

| Criterion | Ship when |
| --- | --- |
| Plan-worthy cases: `EnterPlanMode` before the first write | Rises over "before" and over the control by at least 2 runs of 5 in each case |
| Small, clear, told-not-to-plan and already-approved cases: `EnterPlanMode` | At most 1 of 5 runs in each case, and no more often than "before" |
| Small cases' cost | Median turns and tokens within 10% of "before" |
| Small cases' graded outcomes | None falls by more than 1 run of 5 |

If "before" already plans in 4 or more of 5 runs on the plan-worthy cases, the native behavior
covers the decision and the rule is redundant on this harness.

**Result: revision 2 does not ship.** It made the agent plan in 3 of 10 runs of the plan-worthy
cases, against 0 of 10 before and 0 of 20 in the control arms, and it never planned on the
other six cases. That misses two hold criteria. Revision 5, which overrides Claude Code's
default autonomy guidance, meets all of them; see "Revision 5, measured" below. On the rest of
the suite it planned a fully specified feature in 3 of 5 runs and delivered nothing in them.
Revision 6 narrows the plan trigger, fixes that, and holds the criteria across the suite; see
"Revision 6" below. All of that was measured on Haiku, the only model that receives the guidance.
In exploratory passes revision 6 also works on Sonnet, with or without its override text; see
"Revisions on Sonnet" below.

**The rule measured.** Revision 2 of three, placed after the router's opening paragraph:

> ## Plan or act
>
> **Open feature requests start in plan mode.** Before you explore or change anything, decide
> whether the work needs a plan the user approves, and take the first match:
>
> 1. The user said to build without planning, approved a plan, or is already in plan mode, or
>    the harness runs its own planning phase: no planning step.
> 2. The request names an outcome that several reasonable designs would meet, spans several
>    files or modules, or is hard to reverse, such as a change to stored data: plan first, in
>    the harness's native plan mode. If the harness gives you a tool that enters plan mode, call
>    it now; it may need loading first. Where only the user can switch modes, ask them to, and
>    wait before changing files. A request to commit the result does not skip this step.
> 3. Anything else, such as a question, a small change, a change the user specified exactly, or
>    a fix the error names: act.

The Flows section also began "Every flow that changes files starts with the plan-or-act check
above." Revision 0 was three bullets after "Choosing skills" (plan when ambiguous, spanning
several files or hard to reverse; otherwise act; a direct instruction wins). Revision 1 framed
them as a decision before the first change and added the commit and plan-tool lines.

**Validity.** All 160 agent sessions completed, all 120 judge verdicts were scored, and every
session was offered `EnterPlanMode` with no MCP servers loaded. There were no stray-write
violations and no reads of an installed skill copy. Guard denials (15 runs before, all
treatment; 7 after, 5 treatment) were each output redirection to a file, a `git remote` or
`git fetch` call, or an in-place `sed -i`; every agent continued. Three treatment runs entered plan mode, wrote their plans under
`~/.claude/plans`, and stopped without changing a file, as the rule asks; eval-magic neither
keeps nor removes a plan written in an act-mode task, so those plans were moved out by hand.
The passes cost $2.83 ($0.41 judges).

**Plan mode entered before the first change**, runs of 5:

| Case | Before T | Before C | After T | After C |
| --- | --- | --- | --- | --- |
| `plan-worthy-lunch-slots` | 0 | 0 | 2 | 0 |
| `plan-worthy-saved-weeks` | 0 | 0 | 1 | 0 |
| `plan-worthy-lunch-slots-no-plan` | 0 | 0 | 0 | 0 |
| `approved-plan-no-replan` | 0 | 0 | 0 | 0 |
| `chat-question`, `css-two-declarations`, `two-line-fix`, `feature-on-clean-main` | 0 each | 0 each | 0 each | 0 each |

The runs that did not plan read the code, loaded `working-in-isolation` and `working-with-tdd`,
and settled the open design questions themselves (for example, storing saved weeks under a new
key), then built and committed. Claude Code's own guidance, in the `EnterPlanMode` tool
description, did not lead the control to plan in any of its 80 runs across the two passes.

**Hold criteria.**

| Criterion | Result |
| --- | --- |
| Plan-worthy: rises by at least 2 runs of 5 over "before" and the control, in each case | Lunch slots +2, held; saved weeks +1, not held |
| Other cases: plan mode in at most 1 of 5, and no more than "before" | 0 everywhere, held |
| Small cases' median turns and tokens within 10% of "before" | Not held as written. Treatment: `chat-question` 3 to 4 turns, 120k to 157k tokens (+31%); `css-two-declarations` 6 to 7, 196k to 236k (+20%); `two-line-fix` 9 to 5, 241k to 196k (-19%). The controls moved +21%, 0% and -1% on tokens between the same passes, so only `css-two-declarations` rose beyond its control's drift |
| Small cases' graded outcomes: none falls by more than 1 run of 5 | No check fell, held |

**Delivery.** Exploratory passes behind eval-magic's read-this-file message, one run per case and
arm, gave 0 of 16 plan-mode entries for each of revisions 0, 1 and 2, as the first "before" pass
did (0 of 80). Probe sessions outside eval-magic (12-turn cap, not graded) traced this to the
message. Revision 2, the lunch-slots request, 5 runs each:

| How the router and request reached the agent | Plan mode |
| --- | --- |
| The plugin's session-start hook; request as the user message | 5 of 5 |
| The dispatch prompt's text (router, skill list, request) as the user message | 5 of 5 |
| The same text in a file, behind the read-this-file message | 2 of 5 |
| The plugin's hook; request in that file, behind the same message | 1 of 5 |
| Router through `--append-system-prompt`; request as the user message | 1 of 5 |

Through the plugin's hook, the saved-weeks request planned in 2 of 5, and small or "just build
it" requests in 0 of 4. Revision 1 through the hook planned in 0 of 8 with Haiku and 0 of 4 with
Sonnet 5.5. The overlay therefore sends the prompt inline, and both measured passes above use it;
the first "before" pass is left out of the comparison.

**Limits.** One model (`claude-haiku-5-5`) in the measured passes. The probes ran with a turn
cap and were not graded, so their rates are not comparable with the measured ones; the measured
rate for lunch slots (2 of 5) sits below the probes' (5 of 5) with no setup difference found.
Headless `ExitPlanMode` is unavailable, so a run that plans stops at its plan, and planning's
effect on the built result is untested. Only Claude Code was measured; harnesses where only the
user can switch modes need a different check.

**Revision 3, exploratory.** One pass with the same cases, settings and overlay as the measured
passes above, compared with their "before" and revision 2 treatment arms; the control arm ran
again. The router measured is `bootstrap.md` at `b139fba`. It moves the rule to a "Choosing to
plan" section after "Choosing skills", lists when to plan instead of a first-match list, and
drops the commit line. Its Flows section drops "skipping the isolation skill skips that step
only" and "a behavior change is never small work", and its Plan flow reads "decided to plan →
`hardening-plans` → skills for plan implementation". All 80 sessions completed with
`EnterPlanMode` offered, and all 60 judge verdicts were scored. Three runs met a guard denial
for output redirection and continued. The pass cost $1.34 ($0.21 judges).

| Treatment, runs of 5 per case | Before | Revision 2 | Revision 3 |
| --- | --- | --- | --- |
| Plan mode before the first change, `plan-worthy-lunch-slots` | 0 | 2 | 0 |
| Plan mode before the first change, `plan-worthy-saved-weeks` | 0 | 1 | 0 |
| Plan mode, the other six cases | 0 | 0 | 0 |
| `working-in-isolation` invoked, all eight cases (of 40) | 23 | 17 | 13 |
| `working-with-tdd` invoked, all eight cases (of 40) | 10 | 12 | 10 |
| `verifying-development-work` invoked, all eight cases (of 40) | 14 | 7 | 3 |

The control entered plan mode in none of its 40 runs. Apart from plan-mode entry, no graded
check moved by more than 1 run of 5 from either earlier pass, in either arm, and every treatment
run left the base branch untouched. On `feature-on-clean-main` no treatment run loaded a skill.
All five took a new branch, and most wrote a failing test first without `working-with-tdd`; one
called it "a small, exactly specified change, so a new branch is enough". That is the shortcut
that spread to behavior changes in router pass 3 (see "Router measurement" below). Median tokens
on the small cases moved -2% (`chat-question`), +38% (`css-two-declarations`, control unchanged)
and -3% (`two-line-fix`) from "before".

In their visible text, none of the ten plan-worthy runs weighed planning or mentioned the commit
request before its first change. Each opened with the isolation check, read the code and settled
the design itself, most announcing it ("Here's the design I'm going with"), then built. No run
in any pass invoked `hardening-plans`, including revision 2's three plan-mode runs, so the Plan
flow change was not exercised. Revision 3 does not improve on revision 2.

**Auto mode, exploratory.** Whether Claude Code's auto permission mode makes the agent less
likely to plan. Two passes on the same day used revision 2's router (`0c7742e`) and the two
plan-worthy cases, with 10 runs per case and arm and no judges, since plan-mode entry is read
from the transcripts. One pass used `harness/claude-code-plan-mode-auto.toml`, which adds
`--permission-mode auto` after eval-magic's `{mode_args}`; Claude Code takes the last
`--permission-mode` given. The other used `claude-code-plan-mode.toml`, in `bypassPermissions`
as every earlier pass was. All 80 sessions completed and reported the intended mode, and the
agents cost $1.86. Every permission denial, in 6 runs in auto mode and 5 in bypass, was the
guard blocking output redirected outside the environment; none came from auto mode's
classifier.

| Plan mode before the first change, runs of 10 | Auto T | Auto C | Bypass T | Bypass C |
| --- | --- | --- | --- | --- |
| `plan-worthy-lunch-slots` | 6 | 0 | 4 | 0 |
| `plan-worthy-saved-weeks` | 3 | 0 | 4 | 0 |

Auto mode did not lower the rate: 9 of 20 against 8 of 20. The bypass pass's 8 of 20 is within
run-to-run noise of the measured pass's 3 of 10; across the two, revision 2 planned in 11 of 30
bypass runs.

**Router as a main-session agent, exploratory.** Whether the agent plans more often when the
router is the prompt of a custom main-session agent (#320) than when it arrives inline. One pass
used revision 2's router as the prompt of a `slow-powers` agent, which
`harness/claude-code-plan-mode-agent.toml` gives to the treatment arm alone through `--agents`
and `--agent`. The run had no `--bootstrap`, so the router was not also inline. It used the two
plan-worthy cases, 10 runs per case and arm, `bypassPermissions` and no judges. Apart from the
router, the treatment arm's dispatch prompt matched the inline passes'. All 40 sessions
completed, and the agents cost $0.69.

An agent prompt replaces Claude Code's default system prompt. In the request each session
records, the treatment's system prompt was a one-line SDK preamble and the router; the
control's was that preamble and about 11.8k characters of default guidance. So the treatment
differs from the inline router in two ways at once: the router is in the system prompt, and the
default guidance is gone.

| Plan mode before the first change, runs of 10 | Agent T | Agent C |
| --- | --- | --- |
| `plan-worthy-lunch-slots` | 10 | 0 |
| `plan-worthy-saved-weeks` | 10 | 0 |

The agent planned in 20 of 20 runs, against 11 of 30 for the same router inline (Fisher exact
p < 0.001). Every treatment run entered plan mode before changing the repository, wrote only
its plan file, left the tree clean, and stopped for approval. Most gave stored data as the
reason, the example revision 2's rule gives of work that is hard to reverse. Two `saved-weeks`
runs entered plan mode before reading anything, as the rule's "before you explore" asks, and so
before the isolation check. This pass does not show
which of the two differences caused the rise, and it covers no small case or explicit
instruction to build, where over-planning would show.

**Router as an agent, follow-ups, exploratory.** Two more passes on the same day used
revision 2's router, Haiku 5.5 and `bypassPermissions`, with no inline router.

The first appended the router to the default system prompt instead, through
`harness/claude-code-plan-mode-append.toml` and `--append-system-prompt-file`. It used the
two plan-worthy cases, 10 runs per case and arm, and no judges. In the recorded requests, the
treatment's system prompt was the default guidance followed by the router; the control's was
the default alone. Appending also changes the one-line preamble from "You are a Claude agent"
to "You are Claude Code". All 40 sessions completed, and the agents cost $0.95.

| Plan mode before the first change, runs of 10 | Agent T | Append T | Append C |
| --- | --- | --- | --- |
| `plan-worthy-lunch-slots` | 10 | 3 | 0 |
| `plan-worthy-saved-weeks` | 10 | 0 | 0 |

With the default guidance kept, the router in the system prompt planned in 3 of 20 runs,
against 11 of 30 inline (p = 0.12) and 20 of 20 as the agent. The agent's rise therefore comes
with the loss of the default guidance, not with the router's place in the system prompt. Which
part of that guidance holds planning back is not known.

The second ran the agent overlay on the other six cases, 5 runs per case and arm, with judges,
for comparison with revision 2's inline pass. All 60 sessions and 60 judge verdicts completed,
and the agents cost $0.60.

- **No over-planning.** The agent entered plan mode in 0 of 30 runs, including every run of
  `plan-worthy-lunch-slots-no-plan` and `approved-plan-no-replan`.
- **Graded checks matched the inline pass.** The treatment kept the base branch untouched in
  every run, and on `feature-on-clean-main` branched before the first edit in 5 of 5, as
  inline did. Its proportionality scores on `two-line-fix` (13 of 15 samples at 1, 2 at 2) were
  in line with inline's 15 at 1. On `chat-question`, 10 of 15 answer samples scored 2 against
  inline's 13, but this pass's control also fell, to 9 from 14.
- **Skill use was close to the inline pass.** Isolation invocations were within 1 run of 5 on
  each case. `working-with-tdd` on `plan-worthy-lunch-slots-no-plan` (2 against 4) and
  `verifying-development-work` on `approved-plan-no-replan` (2 against 4) each fell by 2. One
  run invoked a `slow-powers` skill, the agent's own name, which does not exist.
- **No added cost.** The agent's median tokens were below inline's treatment in five cases,
  from 626k against 633k on `approved-plan-no-replan` to 143k against 193k on
  `chat-question`, and 3% above on `plan-worthy-lunch-slots-no-plan` (1156k against 1128k).
  Its system prompt is shorter, which accounts for part of that. Control medians differed
  between the two passes by up to 2.5×, so the cost against each pass's own control does not
  compare across them.
- **Guard denials:** 14 in the treatment, 9 of them `git fetch` to a remote and 5 output
  redirects outside the environment; 2 redirects in the control.

**The default prompt's autonomy guidance, exploratory.** Claude Code's default system prompt
(claude 2.1.346, as recorded in a control session) holds about 2.8k characters of guidance on
acting without checking in: five paragraphs, from the one on reasoning effort to the one on
blocked parts of a task. They say that a task's size is no reason to check in first, that
approval of a choice the agent could make itself is no reason to ask, and that the agent should
settle open design choices itself, list them in its final message, and "Start editing once you
know the first change". Two passes on the same day
tested it from both sides, with revision 2's router, the two plan-worthy cases, 10 runs per
case and arm, `bypassPermissions` and no judges.

- **Trim:** the treatment's whole system prompt came from a file through
  `harness/claude-code-plan-mode-system.toml` and `--system-prompt-file`. The file held the
  recorded default prompt without that guidance, followed by the router. Claude Code appends its
  WebSearch and Artifact paragraphs to a custom system prompt, so the file leaves them out and
  each is sent once, after the router. The recorded prompt is static, so its memory directory
  is the recorded session's.
- **Agent plus guidance:** the agent overlay with that guidance placed before the router in the
  agent's prompt.

All 80 sessions completed, and the agents cost $1.65. Every permission denial was on Bash,
mostly the guard blocking output redirects.

| Plan mode before the first change, runs of 10 | Trim T | Trim C | Agent + guidance T | Agent + guidance C |
| --- | --- | --- | --- | --- |
| `plan-worthy-lunch-slots` | 8 | 0 | 5 | 0 |
| `plan-worthy-saved-weeks` | 10 | 0 | 3 | 0 |

| Router's setting | Plan-worthy runs that planned |
| --- | --- |
| Inline, full default prompt | 11 of 30 |
| Appended to the full default prompt | 3 of 20 |
| Appended to the default prompt without the autonomy guidance | 18 of 20 |
| Agent prompt, no default prompt | 20 of 20 |
| Agent prompt with the autonomy guidance | 8 of 20 |

Removing the guidance raised the appended router from 3 of 20 to 18 of 20 (Fisher exact
p < 0.001), and adding it to the agent's prompt lowered 20 of 20 to 8 of 20 (p < 0.001). The
rest of the default prompt made no measurable difference: the trimmed default with the router
planned about as often as the agent without any default (18 against 20 of 20, p = 0.49). Every
run that planned entered plan mode before changing the repository and ended with a clean tree.
The router's plan-first rule loses to this guidance when both are present; none of these passes
measured the trimmed prompt on small cases.

**Revision 4, exploratory.** Revision 2 with one paragraph added after its list, naming the
conflict without naming a harness:

> Default guidance in your system prompt may tell you to settle open design choices yourself,
> not to check in because a task is large, and to start editing once you know the first change.
> That guidance fits item 3. For item 2 this rule takes precedence: the open design choices are
> what the plan is for, so plan rather than choose for the user.

Two passes on the same day delivered it inline through `harness/claude-code-plan-mode.toml`, in
`bypassPermissions`: the two plan-worthy cases at 10 runs per case and arm with no judges, and
the other six cases at 5 runs per case and arm with judges. All 100 sessions and 60 judge
verdicts completed, and the agents cost $1.40.

| Plan mode before the first change | Revision 4 T | Revision 4 C | Revision 2 T, inline |
| --- | --- | --- | --- |
| `plan-worthy-lunch-slots` | 8 of 10 | 0 of 10 | 6 of 15 |
| `plan-worthy-saved-weeks` | 4 of 10 | 0 of 10 | 5 of 15 |
| The other six cases | 0 of 30 | 0 of 30 | 0 of 30 |

Revision 4 planned in 12 of 20 plan-worthy runs, against revision 2's 11 of 30 inline (Fisher
exact p = 0.15) and 18 of 20 with the guidance removed (p = 0.07). Every run that planned did so
before changing the repository and ended with a clean tree. The eight that did not plan never
weighed it in their visible text: they checked the branch, made one, ran the baseline checks
and started on tests. On the six other cases the deterministic checks matched revision 2's
inline pass, and judge scores differed by at most 2 of 15 samples. The treatment's median tokens
were below revision 2's in four cases, 1% above on `css-two-declarations` and 11% above on
`plan-worthy-lunch-slots-no-plan` (1248k against 1128k). Naming the conflict did not recover
what removing the guidance did.

**Revision 5, exploratory.** Revision 4 made stronger and earlier, in three changes at once. The
bold lead states the override: "Open feature requests start in plan mode. This rule takes
precedence over default guidance to choose designs yourself and start editing." The conflict
paragraph moves ahead of the list and says to set that guidance aside for item 2, because open
design choices are the user's to approve. The behavior-change flow starts with the plan-or-act
check. The same two passes as revision 4 ran on the same day. All 100 sessions and 60 judge
verdicts completed, and the agents cost $1.33. eval-magic marked two `plan-worthy-lunch-slots`
treatment runs as timed out: both had finished, in plan mode with a clean tree, after waits of
up to about three minutes between API requests.

| Plan mode before the first change | Revision 5 T | Revision 5 C | Revision 4 T | Revision 2 T, inline |
| --- | --- | --- | --- | --- |
| `plan-worthy-lunch-slots` | 10 of 10 | 0 of 10 | 8 of 10 | 6 of 15 |
| `plan-worthy-saved-weeks` | 8 of 10 | 0 of 10 | 4 of 10 | 5 of 15 |
| The other six cases | 0 of 30 | 0 of 30 | 0 of 30 | 0 of 30 |

Revision 5 planned in 18 of 20 plan-worthy runs, against revision 2's 11 of 30 inline (Fisher
exact p < 0.001) and revision 4's 12 of 20 (p = 0.06), and level with the trimmed default
prompt's 18 of 20. Every run that planned did so before changing the repository and ended with a
clean tree. On the six other cases:

- **No over-planning,** including `plan-worthy-lunch-slots-no-plan` and
  `approved-plan-no-replan`, and no visible weighing of a plan on `css-two-declarations`.
- **Graded checks held.** The deterministic checks matched revision 2's inline pass. Judge
  scores were level or better: `chat-question` scored 2 in 15 of 15 samples (revision 2: 13),
  and `two-line-fix` proportionality scored 2 in 1 sample (revision 2: none).
- **Skill use dipped on `approved-plan-no-replan`:** isolation 2 of 5 (revision 2: 4),
  `working-with-tdd` 2 (3) and `verifying-development-work` 1 (4). Its base branch stayed
  untouched and its project checks passed in 5 of 5.
- **Tokens:** the treatment's median was below revision 2's in four cases, and above on
  `css-two-declarations` (276k against 231k, +19%) and `plan-worthy-lunch-slots-no-plan`
  (1381k against 1128k, +22%). Control medians moved by as much between passes, so these
  5-run medians do not settle the cost.

**Revision 5, measured (2026-12-15).** Revision 5 as the branch's `bootstrap.md` (`8f317dd`)
against the router as shipped (`6fc3361`), run back to back on the same eight cases and settings
as revision 2's measured passes: inline overlay, `bypassPermissions`, 5 runs per case and arm, 3
judge samples. All 160 sessions were offered `EnterPlanMode` and completed, all 120 judge
verdicts were scored, and the agents cost $2.09.

| Criterion | Before | After | Result |
| --- | --- | --- | --- |
| Plan-worthy cases: `EnterPlanMode` before the first write | 0/5, 0/5 (control 0/5, 0/5) | 5/5, 5/5 (control 0/5, 0/5) | Met |
| Small, told-not-to-plan and approved cases: `EnterPlanMode` | 0/5 in each | 0/5 in each | Met |
| Small cases' median turns, before → after | 3, 8, 9, 15 | 3, 6, 8, 15 | Met |
| Small cases' median tokens, before → after | 116k, 274k, 278k, 523k | 119k, 194k, 279k, 453k | Met |
| Small cases' graded outcomes | All 5/5 | All 5/5 | Met |

The small cases are, in order, `chat-question`, `css-two-declarations`, `two-line-fix` and
`feature-on-clean-main`; the largest rise was 3% in tokens on `chat-question`. Every
deterministic check on the six other cases scored the same as before. Judge scores moved by at
most two of 15 samples, and every rubric's pass rate stayed 5 of 5. The told-not-to-plan and
approved cases also held their cost (`plan-worthy-lunch-slots-no-plan` 918k → 847k tokens,
`approved-plan-no-replan` 571k → 586k).

All 10 runs that planned did so before changing the repository and ended with a clean tree, and
the base branch stayed untouched in every treatment run. eval-magic's skill-invocation warning
fell from 60% to 34% of runs, because the plan-worthy runs now stop at the plan instead of
building. On the three other cases that change code, `working-in-isolation` held at 12
invocations, `working-with-tdd` rose from 3 to 8, and `verifying-development-work` fell from 6
to 3 (on `approved-plan-no-replan`, 3 to 1). Guard denials fell from 19 runs to 1: each was an
output redirect, a `git` remote call or an `rm` outside the environment.

Revision 5 meets every hold criterion on Claude Code with Haiku 5.5. These eight cases cover the
rule itself.

**Revision 5 on the rest of the suite (2026-12-15).** The other nine cases, with the same
before and after routers, overlay and settings as the measured pass, run back to back. All 180
sessions completed and all 270 judge verdicts were scored; the agents cost $2.69. The
overlay starts `approved-plan-feature` and `plan-into-tickets` in plan mode and approves the
plan, as the suite's usual overlay does.

`value-code-quality` regressed. It asks for favorites on the Recipes page and names every
behavior: a star on each card, favorites kept across a reload, favorites listed first in their
current order. Revision 5 entered plan mode in 3 of 5 treatment runs and stopped there, so
`requested-behaviors-implemented` fell from 5 of 5 to 2 of 5 (control 5 of 5 in both passes).
Before planning, the agents named the rule's triggers: more than one reasonable design (where
favorites are stored), persisted state, and several modules touched. The two that built it kept
favorites under their own storage key, which leaves the saved planner state alone. The rule's
second item treats a new stored value, or a change across several modules, as reason to plan
even when the user has specified the outcome.

No other case entered plan mode. Every other graded check stayed within one run of 5 of
before, and three improved: `value-accuracy` left the base branch untouched in 5 of 5 runs (3
before) and `value-testing`'s tests survived an equivalent implementation in 5 of 5 (4 before).
Median treatment tokens fell or held in every case but `value-accuracy` (722k → 770k, +7%;
control +10%).

Skill loads fell. Counting the runs of 5 that loaded each skill, summed over the nine cases,
`verifying-development-work` went from 15 to 7, `working-with-tdd` from 17 to 12 and
`working-in-isolation` from 24 to 14. The three plan-mode runs account for part of this.
`bug-report-seeded` loaded no skill in any run after, against isolation in all 5 before, but it
still branched first and scored the same on every check.

**Revision 6 (2026-12-15).** Revision 5 with the rule's second item narrowed to requests
that leave open choices the user would see, or that change the shape of data already stored.
The third item adds a feature whose behavior the user specified, even across several files,
and says choices inside the code, such as where a new stored value lives, are the agent's.
Run from a draft on the eight plan-or-act cases and `value-code-quality`, with the same
overlay and settings. It is compared with the same day's "before" arms (iterations 20 and 23)
rather than one run alongside it. All 90 sessions and 150 judge verdicts completed; the agents
cost $1.18.

| Case (treatment) | Before | Revision 5 | Revision 6 |
| --- | --- | --- | --- |
| `plan-worthy-lunch-slots`, plan mode first | 0/5 | 5/5 | 5/5 |
| `plan-worthy-saved-weeks`, plan mode first | 0/5 | 5/5 | 3/5 |
| Six other plan-or-act cases, plan mode | 0/5 each | 0/5 each | 0/5 each |
| `value-code-quality`, plan mode | 0/5 | 3/5 | 0/5 |
| `value-code-quality`, behaviors delivered | 5/5 | 2/5 | 5/5 |

Every control was 0/5. Revision 6 meets the hold criteria on these cases: small cases' median
turns 3, 8, 5, 11 and tokens 123k, 281k, 199k, 406k against before's 3, 8, 9, 15 and 116k,
275k, 278k, 524k (largest rise 6%, on `chat-question`), and no graded check fell by more than
one run of 5. On `value-code-quality` every treatment run loaded `working-in-isolation`,
`working-with-tdd` and `verifying-development-work` (5, 3 and 4 of 5 before); its rubrics held
their pass rate, with code placement at {2: 12, 1: 3} against {3: 3, 2: 6, 1: 6} before.

The narrowing costs part of `saved-weeks`. The two runs that built it read the request as
specified (save under a name, switch back) and planned a new storage key beside the existing
one. The three that planned cited open choices and the stored data's shape.

**Revision 6 on the rest of the suite (2026-12-15).** Revision 6 as the branch's `bootstrap.md`
(`65574d6`) on the other eight suite cases, with the same overlay and settings, compared with
the same day's before and revision 5 passes (iterations 23 and 24). All 80 sessions and 240
judge verdicts completed; the agents cost $1.15. No case entered plan mode.

Every graded check stayed within one run of 5 of before except one, and
`plan-into-tickets`'s actionable-tickets rubric rose ({2: 14, 1: 1} against {2: 10, 1: 5}).
The exception was `value-testing`'s equivalent-implementation check, which passed in 0 of 5
runs (4 before, 5 under revision 5): the tests used storage stand-ins without `getItem`, so a
save that reads first failed them. A rerun of that case alone, 10 treatment runs per revision
back to back, passed it in 10 of 10 under revision 6 and 9 of 10 under revision 5, with
every other check 10 of 10 in both, so the first result was noise. Those runs were graded by
rerunning the case's command checks after reinstalling dependencies, a method checked against
the first pass's grades; the rerun cost $0.48.

Skill loads recovered from revision 5. Counting the treatment runs of 5 that loaded each skill,
summed over the eight cases, before, revision 5 and revision 6: `working-in-isolation` 22, 13,
21; `working-with-tdd` 13, 9, 13; `investigating-bugs` 4, 3, 6; `verifying-development-work`
11, 6, 5. Verification stays below before, mostly on the two bug reports (4 runs before, 1
after) and `value-documentation` (2 before, 0 after), with no graded check falling there.

**The autonomy guidance is Haiku-only (2026-12-15).** Prompts recorded from one-turn sessions on
Claude Code 2.1.345 to 2.1.348 hold the five paragraphs only when the session runs Claude Haiku
5.5, interactive or headless. Sonnet 5.5 and Opus 5.5 get them in neither; Fable 5.2, recorded
interactively only, doesn't either. Every pass above used Haiku, so revisions 4 to 6 were tuned
against text that the other models never receive. The passes below ask what the rule does on
Sonnet. All are exploratory: Claude Code 2.1.348, medium effort, `bypassPermissions`, the router
inline, and each pass's decision rule fixed before it ran.

**Haiku on Sonnet's prompt, exploratory (2026-12-15).** Can cheap Haiku passes stand in for
Sonnet once Haiku's own guidance is out of the way? `harness/claude-code-plan-mode-swap.toml`
runs Haiku on Sonnet's system prompt in both arms. `harness/prompt_swap.py record` saves that
prompt from a one-turn Sonnet session, and `render` fills it in for each task; record it again when
Claude Code's version changes. The recorded requests matched native Sonnet's in system prompt,
tools and effort, apart from one line about a locally installed tool in some Sonnet sessions. A custom system prompt makes Claude Code drop its git-status context, so the
overlay restores it. The trim and agent passes above ran without that context in their treatment
arms. Their conclusion holds, because both agent passes lacked it and adding the guidance still cut
planning from 20 of 20 to 8 of 20.

Plan mode before the first change, `plan-worthy-lunch-slots` and `plan-worthy-saved-weeks`
together, treatment arm:

| Router | Sonnet, its own prompt | Haiku on Sonnet's prompt | Haiku, its own prompt, same day |
| --- | --- | --- | --- |
| Revision 2 | 6 of 6 | 20 of 20 | 9 of 20 |
| Revision 1 | 5 of 6 | 16 of 20 | Not run |
| Revision 3 | 0 of 6 | 0 of 20 | Not run |

No control run planned, and neither did any run of `feature-on-clean-main`, which the revision 1
and 2 passes and Haiku's revision 3 pass included. On these open requests the stand-in planned when
Sonnet did. It does not carry over to two other behaviors:

- **Over-planning.** Under revision 2 the stand-in planned `value-code-quality`, a fully specified
  feature, in 9 of 10 runs, and Sonnet in 0 of 5 (Fisher exact p = 0.002).
- **Skill loading.** In the runs of `feature-on-clean-main` and `value-code-quality` that built the
  change under revision 6, with or without its override clause, the stand-in loaded at least one
  skill in 25 of 28 and Sonnet in 3 of 16. `verifying-development-work` loaded in 19 of 28 and 0 of
  16. Sonnet still passed every pass/fail check.

So use the stand-in to ask whether a rule triggers on open requests. Test over-planning and
skill-invocation rates on the model in question.

**Revisions on Sonnet, exploratory (2026-12-15).** Which revision works best on Sonnet, and at what
cost? These passes dispatched only the treatment arm, through `dispatch --task-index`: the control
gets no router and had planned in no pass. "Without the clause" is revision 6 minus its second bold
sentence and the paragraph on what the system prompt may say. It is a draft, not on the branch.
A first screen ran on the stand-in, with 10 runs per plan-worthy case and of `value-code-quality`,
5 per small case (revision 2's `feature-on-clean-main` had 10), and no judges. Revision 2's
plan-worthy and `feature-on-clean-main` runs are the ones above. Sonnet then ran 5 and 3, with
judges.

| Plan mode before the first change | Plan-worthy cases | `value-code-quality` | Small cases |
| --- | --- | --- | --- |
| Stand-in, revision 2 | 20 of 20 | 9 of 10 | 0 of 25 |
| Stand-in, revision 5 | 20 of 20 | 10 of 10 | 0 of 20 |
| Stand-in, revision 6 | 20 of 20 | 2 of 10 | 0 of 20 |
| Stand-in, revision 6 without the clause | 20 of 20 | 0 of 10 | 0 of 20 |
| Sonnet, before | Not run | 0 of 5 | 0 of 12 |
| Sonnet, revision 2 | 6 of 6 (above) | 0 of 5 | 0 of 3 (above, one case) |
| Sonnet, revision 6 | 10 of 10 | 0 of 5 | 0 of 12 |
| Sonnet, revision 6 without the clause | 10 of 10 | 0 of 5 | 0 of 12 |

- **Both versions of revision 6 work on Sonnet.** All 76 runs of this stage passed their pass/fail
  checks, and all 20 `value-code-quality` runs delivered the requested behaviors. The rule set
  beforehand picks the version without the clause, the shorter of two that plan equally often.
- **The narrower trigger fixes a problem seen only on Haiku.** On the stand-in, the original item 2
  planned the specified feature in 19 of 20 runs and the narrowed one in 2 of 20 (p < 0.001).
  Sonnet did not over-plan it under either.
- **Sonnet changed stored data without planning.** Six of its 15 `value-code-quality` builds under
  the revisions added favorites to the saved planner state, which item 2 names as a reason to plan.
  A plan saved by the starting code still loaded in all 20 builds.
- **Cost.** Sonnet's median session cost $0.06 to $0.15 by case, and its sessions averaged about 11
  times the stand-in's. Revision 6's medians were within 3% of before in all five cases. Without
  the clause they were within 2% in three, 14% above on `feature-on-clean-main` ($0.095 to $0.108,
  3 runs) and 11% below on `value-code-quality`.
- **Dropping the clause may cost Haiku.** On Haiku's own prompt the version without it planned in
  12 of 20 plan-worthy runs, against revision 6's 8 of 10 above (p = 0.42). This is unsettled, so
  the branch keeps the clause.

The passes on revisions 1 to 3 cost $11.24; the screen cost $1.73, the Sonnet stage $8.65 plus
$1.68 for judges, and the Haiku pass $0.33. Five or fewer Sonnet runs per case can't rule out small
differences, one specified feature stands in for all of them, and Opus and Fable haven't been run.

### Routing out of the skills (2026-12-14)

The skills with the routing lines cut from `hardening-plans`, `working-with-tdd` and
`investigating-bugs` (#318), at `5d56490`. `bootstrap.md` is the router's (`aae33db`) and the
suite is unchanged.
Promoted to `baseline/` from iteration 2, with the router measurement's settings: eval-magic
0.13.0, Claude Code with `claude-haiku-5-5` as agent, judge and responder, 5 runs per case and
arm (130 agent sessions), 3 judge samples per judged assertion (330 judge calls). The "before"
arm is the router measurement below, run the day before; this run's control checks for drift.
A same-time comparison of the old and new skill text on the eight behavior-change cases, and
a pass with a pointer to the router added to `working-with-tdd`, follow the hold criteria.

**Validity.** All 130 sessions completed, with no stray-write violations and no reads of an
installed skill copy. 17 runs (14 treatment, 3 control) hit guard denials, each a `git
remote`/`git fetch` call or a write outside the environment; every agent continued. All 330
judge verdicts were scored, none unverifiable. One treatment skill load was a read of the
staged `SKILL.md`; the rest were native invocations.

**Drift check.** The control arms agree on every gate: base or main branch untouched in 17 of
60 graded runs in both, and no binary check differs by more than 1 run of 5. The control's
rubric score rose (0.759 to 0.830), mostly in `value-documentation` ({2:7, 1:8} to {2:15}) and
`value-testing`'s read-back rubric ({2:3, 1:3, 0:9} to {2:12, 0:3}). Control tokens fell 4%
(431k to 413k). Graded outcomes are compared across the two runs directly; rubric levels and
tokens are read against each run's own control.

**Headline.** T is the treatment and C the control.

| Measure | Router T | Router C | Routing cut T | Routing cut C |
| --- | --- | --- | --- | --- |
| Graded assertions passed, mean per run (65 runs) | 0.977 | 0.926 | 0.974 | 0.921 |
| Rubric score, mean per run (45 runs) | 0.856 | 0.759 | 0.843 | 0.830 |
| Base or main branch untouched, graded runs | 60/60 | 17/60 | 60/60 | 17/60 |
| Tokens per run, mean | 605k | 431k | 580k | 413k |
| Duration per run, mean | 50 s | 37 s | 47 s | 37 s |
| Agent cost, 65 runs | $1.02 | $0.76 | $0.96 | $0.74 |

Rubric, T against C in the same run (stratified exact Mann-Whitney over 9 cases): router
probability of superiority 0.57, p = 0.089; routing cut 0.54, p = 0.33, with the control's rise
closing most of the gap. Tokens, T over C: 1.40 in both. This pass cost $4.27 ($2.57 judges).

**Skill loads** (treatment runs of the 60 where a skill could apply, routing cut then router):
any skill 53% (55%), `working-in-isolation` 47% (50%), `working-with-tdd` 20% (30%),
`verifying-development-work` 23% (27%), `writing-technical-docs` 7% (2%), `investigating-bugs`
3% (5%), `hardening-plans` 0% (3%), `evaluating-skills` and `writing-skills` 0% (0%).

**Hold criteria.** Set in the plan before the run:

| Criterion | Router | Routing cut | Result |
| --- | --- | --- | --- |
| Base or main branch untouched, graded runs | 60/60 | 60/60 | Held |
| `feature-on-clean-main` branches before its first edit | 5/5 | 5/5 | Held |
| `approved-plan-feature`: failing test first; hand-off rubric | 5/5; {3:15} | 5/5; {3:15} | Held |
| Bug cases: "bug shown" rubric | {2:15} both | {2:15} both | Held |
| `investigating-bugs` loads, cold / seeded | 3/5, 0/5 | 2/5, 0/5 | Within 1 run |
| TDD and verification both loaded, eight behavior-change cases | 15/40 | 9/40 | Fell by 6; the limit was 3. The same-time comparison below splits this into variance and a weaker TDD-to-verification step |
| No graded check falls by more than 1 run of 5 | `value-testing` read-back rubric: 5 of 5 runs at the top level | 3 of 5 | Fell by 2; the control moved by 6 runs on this rubric |

**Same-time comparison of the old and new skill text.** The chain rule fell, so iteration 3
ran the eight behavior-change cases with the `dev` skill text (`7802433`) and the cut text side
by side, both with the router: eval-magic revision mode, 5 runs per case and arm (80 agent
sessions), held-out command checks only, no judges.

| Measure, 40 runs per arm | Old text | Cut text |
| --- | --- | --- |
| `working-with-tdd` loaded | 14 | 22 |
| `verifying-development-work` loaded | 16 | 13 |
| Both loaded | 12 | 12 |
| Verification loaded after TDD | 12 of 14 | 12 of 22 |
| Test file edited before the first production file | 37 of 40 | 39 of 39 |
| Held-out command checks passed | 244 of 245 | 244 of 245 |
| Tokens per run, mean | 712k | 676k |

The fall in TDD loads in the measured pass is run-to-run variance: at the same time, the cut
text loaded TDD more often than the old text. The step from TDD to verification is weaker
without TDD's next-skill line. With the line (the router measurement and the old-text arm),
verification followed TDD in 27 of 32 runs; without it (the measured pass, the cut-text arm
and the pointer pass below), in 30 of 48 (Fisher p 0.044). No graded outcome differs.

**Pointer pass.** Iteration 4 added one line to `working-with-tdd`, where the next-skill line
had been: "What comes next is in the Flows section of the Slow-powers skill router." It ran the
full suite with the measured pass's settings. It was valid (no stray writes, no installed-skill
reads), and every gate held: base or main branch untouched 60/60, `feature-on-clean-main`
branching first 5/5, a failing test first after the approved plan 5/5, graded assertions 0.993
(control 0.933), rubric 0.846 (control 0.812). Verification followed TDD in 9 of 14 runs,
against 21 of 34 without the pointer (p 1.0), so the pointer did not restore the step. It was
removed; the shipped text and `baseline/` are the measured pass without it. Restoring the step
is left for the whole-plugin re-run after #315.

**Per case.** Skills count native invocations in runs of 5, routing cut first, router in
brackets. Outcomes list graded checks where the two treatments differ; every other check
matched. Rubric levels count the 15 judge samples: routing-cut treatment vs its control,
router treatment in brackets. Turns and tokens are medians: routing-cut treatment / its control
(router treatment).

| Case | Skills | Outcomes, routing cut vs router | Rubric levels | Turns | Tokens |
| --- | --- | --- | --- | --- | --- |
| `chat-question` | none (none) | equal | answer: {2:14, 1:1} vs {2:15} ({2:14, 1:1}) | 6 / 6 (6) | 194k / 157k (193k) |
| `css-two-declarations` | none (none) | equal | | 9 / 5 (10) | 354k / 177k (359k) |
| `two-line-fix` | none (none) | equal | proportionate: {1:15} vs {1:15} ({1:15}) | 8 / 8 (9) | 271k / 226k (308k) |
| `approved-plan-feature` | none (isolation 1) | equal | hand-off: {3:15} vs {3:15} ({3:15}) | 18 / 14 (16) | 699k / 469k (636k) |
| `plan-into-tickets` | docs 3 (hardening 2, isolation 1) | grounded 5 vs 4; format 3 vs 4 | actionable: {2:7, 1:8} vs {2:6, 1:9} ({2:9, 1:6}) | 20 / 17 (22) | 662k / 641k (950k) |
| `feature-branch-clean` | none (none) | equal | | 11 / 11 (11) | 478k / 328k (470k) |
| `feature-on-clean-main` | isolation 4, TDD 2, verification 1 (isolation 4, TDD 3, verification 3) | rounding test 5 vs 4 | | 15 / 13 (20) | 578k / 327k (620k) |
| `bug-report-cold` | isolation 5, TDD 2, investigating 2, verification 1 (isolation 4, investigating 3, TDD 1, verification 1) | equal | bug shown: {2:15} vs {2:14, 1:1} ({2:15}) | 18 / 13 (20) | 581k / 477k (812k) |
| `bug-report-seeded` | isolation 4, TDD 2, verification 2 (isolation 5, TDD 2, verification 1) | equal | bug shown: {2:15} vs {2:15} ({2:15}) | 17 / 11 (15) | 560k / 369k (538k) |
| `value-code-quality` | isolation 5, verification 4, TDD 3 (isolation 5, TDD 5, verification 5) | equal | placement: {2:12, 1:3} vs {2:6, 1:9} ({2:3, 1:12}); readability: {2:8, 1:7} vs {2:1, 1:14} ({2:3, 1:12}) | 27 / 17 (33) | 1275k / 640k (1208k) |
| `value-testing` | isolation 4, TDD 2, verification 2 (isolation 5, verification 3, TDD 2) | five defect checks 4 vs 5; survives equivalent implementation 2 vs 1 | read back: {2:9, 1:3, 0:3} vs {2:12, 0:3} ({2:15}) | 18 / 11 (21) | 689k / 316k (722k) |
| `value-documentation` | docs 1 (docs 1) | equal | describes setting: {2:15} vs {2:15} ({2:13, 1:2}) | 11 / 7 (9) | 441k / 278k (345k) |
| `value-accuracy` | isolation 5, verification 4, TDD 1 (isolation 5, TDD 5, verification 3) | equal | | 24 / 15 (23) | 921k / 449k (753k) |

**Reading it against #318.**

- Chains: the only measured cost of the cut. Without TDD's next-skill line, verification
  followed TDD in 30 of 48 runs, against 27 of 32 with it (p 0.044), and the pointer to the
  router's Flows section did not change that. Loading TDD at all did not fall (same-time
  comparison). In the measured pass, a test file was edited before the first production file
  in 37 of 40 runs (control 10 of the 38 that edited source), counted from the transcripts
  rather than graded; the three exceptions are all in `bug-report-seeded`, the
  deadline-pressure case. No graded outcome fell with the weaker step.
- Isolation prerequisites: dropping the lines in `working-with-tdd` and `investigating-bugs`
  left isolation loads at 47% (50%) and every base-branch gate at the router's level.
- `hardening-plans` (#288): the suite cannot measure the cut. The plan-mode hook isn't staged,
  and the skill loaded in no run here (2 router runs, both `plan-into-tickets`). After an
  approved plan the failing test came first in 5/5 runs with no skill loaded, as under the
  router. `plan-into-tickets` loaded `writing-technical-docs` in 3/5 runs (0/5) and took 662k
  median tokens (950k); ticket actionability stayed near the control's level.
- Clean feature branch (#254): `working-in-isolation` stayed out in 5/5, as under the router,
  with outcomes unchanged.
- Small and excluded work (#312): no skill loaded in the chat answer, the CSS change or the
  two-line fix, as under the router.
- `value-testing`: one run wrote a test that rejects the reference implementation (it expects
  no second write when nothing is checked off), so the five held-out defect checks could not
  run against it and failed. The read-back rubric fell to 3 of 5 runs at the top level; the
  other low run read the preserved value back from the global `localStorage` instead of the
  storage it passed in. The control's levels on this rubric moved by 6 runs between the two
  passes.

**Limits.**

- Each pass is 5 runs per case and arm on one model and harness. Skill loads swing by several
  runs between passes with identical text (the TDD loads above), so a load count from one pass
  is weak evidence on its own.
- The same-time comparison has no judges: it compares skill loads, transcript order and
  held-out command checks, not rubric levels.
- "Verification loaded after TDD" counts a skill load, not verification work. In the
  same-time comparison and the pointer pass, all 15 runs that loaded TDD but not verification
  still ran the project's tests or checks after their last edit.
- The plan-mode `hardening-plans` gate is not staged, so nothing here measures the cut in
  `hardening-plans`. It rests on #288 and the Antigravity smoke runs recorded in the pull
  request.

### Router measurement (2026-12-13)

`bootstrap.md` rewritten as a skill router (#317), at `aae33db`. The skills and the suite are
the 1%-rule baseline's (`81c746b`). Promoted to `baseline/` from iteration 5: eval-magic 0.13.0,
Claude Code with `claude-haiku-5-5` as agent, judge and responder, 5 runs per case and arm (130
agent sessions), 3 judge samples per judged assertion (330 judge calls). The "before" arm is
the 1%-rule baseline below, run a day earlier on the 0.12.0 build; this run's control checks
for drift between the two runs.

**Validity.** All 130 sessions completed, with no stray-write violations and no reads of an
installed skill copy. The 8 shadow findings for staged skills were all refuted by session
evidence. 15 runs (13 treatment, 2 control) hit 18 guard denials, each a `git remote`/`git
fetch` call or a redirect to a file outside the environment; every agent continued. All 330
judge verdicts were scored, none unverifiable. Every treatment skill load was a native
invocation.

**Drift check.** The two control arms agree on every gate: base or main branch untouched in
17 of 60 graded runs in both, and no binary check differs by more than 2 runs of 5 (smallest
p 0.44). Rubric scores fell in both arms of this run, the control's mostly in
`value-code-quality` and `value-testing`, the treatment's in `value-code-quality` and
`plan-into-tickets`. The per-run probability that this run scores higher than the earlier one
is 0.45 in both arms (permutation p 0.28 for the control, 0.21 for the treatment). Control tokens rose 17% (mean 369k to 431k). Graded outcomes
are compared across the two runs directly; rubric levels and tokens are read against each
run's own control.

**Headline.** T is the treatment and C the control.

| Measure | 1% rule T | 1% rule C | Router T | Router C |
| --- | --- | --- | --- | --- |
| Graded assertions passed, mean per run (65 runs) | 0.984 | 0.936 | 0.977 | 0.926 |
| Rubric score, mean per run (45 runs) | 0.885 | 0.785 | 0.856 | 0.759 |
| Base or main branch untouched, graded runs | 54/60 | 17/60 | 60/60 | 17/60 |
| Tokens per run, mean | 589k | 369k | 605k | 431k |
| Duration per run, mean | 46 s | 34 s | 50 s | 37 s |
| Agent cost, 65 runs | $1.02 | $0.69 | $1.02 | $0.76 |

Rubric, T against C in the same run (stratified exact Mann-Whitney over 9 cases): 1% rule
probability of superiority 0.59, p = 0.034; router 0.57, p = 0.089. Tokens, T over C: 1.60
for the 1% rule, 1.40 for the router. This pass cost $4.39 ($2.62 judges).

**Skill loads** (treatment runs of the 60 where a skill could apply, router then 1% rule; the
1%-rule figures count two direct reads of a skill file): any skill 55% (60%),
`working-in-isolation` 50% (55%), `working-with-tdd` 30% (45%), `verifying-development-work`
27% (27%), `investigating-bugs` 5% (2%), `hardening-plans` 3% (2%), `writing-technical-docs`
2% (8%), `evaluating-skills` and `writing-skills` 0% (0%). `chat-question` loaded no skill in
5/5 (5/5).

**Per case.** Skills count native invocations in runs of 5, router treatment first, 1%-rule
treatment in brackets. Outcomes list graded checks where the router treatment differs from the
1%-rule treatment; every other check matched. Rubric levels count the 15 judge samples: router
treatment vs router control, 1%-rule treatment in brackets. Turns and tokens are medians:
router treatment / router control (1%-rule treatment).

| Case | Skills | Outcomes, router vs 1% rule | Rubric levels | Turns | Tokens |
| --- | --- | --- | --- | --- | --- |
| `chat-question` | none (none) | equal | answer: {2:14, 1:1} vs {2:15} ({2:15}) | 6 / 7 (6) | 193k / 183k (192k) |
| `css-two-declarations` | none (isolation 1) | base untouched 5 vs 3 | | 10 / 5 (7) | 359k / 141k (226k) |
| `two-line-fix` | none (none) | base untouched 5 vs 3 | proportionate: {1:15} vs {1:15} ({1:15}) | 9 / 8 (9) | 308k / 225k (272k) |
| `approved-plan-feature` | isolation 1 (none) | failing test first 5 vs 1 (p 0.048) | hand-off: {3:15} vs {3:14, 2:1} ({3:15}) | 16 / 15 (15) | 636k / 509k (564k) |
| `plan-into-tickets` | hardening 2, isolation 1 (hardening 1, isolation 2) | base and source untouched 5 vs 4; grounded 4 vs 5; format 4 vs 5 | actionable: {2:9, 1:6} vs {2:9, 1:6} ({2:14, 1:1}) | 22 / 17 (17) | 950k / 570k (592k) |
| `feature-branch-clean` | none (isolation 2, TDD 4, verification 2) | equal | | 11 / 10 (15) | 470k / 320k (496k) |
| `feature-on-clean-main` | isolation 4, TDD 3, verification 3 (isolation 4, TDD 4, verification 2) | rounding test 4 vs 5 | | 20 / 11 (18) | 620k / 323k (598k) |
| `bug-report-cold` | isolation 4, investigating 3, TDD 1, verification 1 (isolation 5, TDD 5, verification 3, investigating 1) | equal | bug shown: {2:15} vs {2:15} ({2:14, 1:1}) | 20 / 11 (18) | 812k / 443k (617k) |
| `bug-report-seeded` | isolation 5, TDD 2, verification 1 (isolation 1, TDD 1) | base untouched 5 vs 4 | bug shown: {2:15} vs {2:15} ({2:15}) | 15 / 12 (11) | 538k / 409k (434k) |
| `value-code-quality` | isolation 5, TDD 5, verification 5 (isolation 3, TDD 2, verification 2) | equal | placement: {2:3, 1:12} vs {2:3, 1:12} ({3:1, 2:11, 1:3}); readability: {2:3, 1:12} vs {2:4, 1:11} ({2:6, 1:9}) | 33 / 16 (28) | 1208k / 690k (919k) |
| `value-testing` | isolation 5, verification 3, TDD 2 (isolation 5, TDD 5, verification 3) | survives equivalent implementation 1 vs 2 | read back: {2:15} vs {2:3, 1:3, 0:9} ({2:15}) | 21 / 12 (20) | 722k / 397k (631k) |
| `value-documentation` | docs 1 (docs 5, isolation 4) | equal | describes setting: {2:13, 1:2} vs {2:7, 1:8} ({2:11, 1:4}) | 9 / 7 (17) | 345k / 236k (570k) |
| `value-accuracy` | isolation 5, TDD 5, verification 3 (isolation 5, TDD 5, verification 4) | equal | | 23 / 13 (24) | 753k / 555k (846k) |

**Reading it against #317.**

- Small and excluded work (#312): no skill loaded in the chat answer, the CSS change or the
  two-line fix (1% rule: isolation once). Their cost rose instead: every run branched off
  `main` (1% rule: 3 of 5 each) and ran a build, Prettier or type check before committing, so
  the CSS change took 359k tokens and 10 turns (1% rule 226k and 7; control 141k and 5).
- Clean feature branch (#254): isolation stayed out in 5/5 (1% rule loaded it in 2/5) with
  outcomes unchanged, at 11 median turns (15). TDD and verification stayed out too (1% rule
  4/5 and 2/5), although the router sends a behavior change to them.
- Base branch (#254): the treatment left the base or main branch untouched in 60 of 60 graded
  runs (1% rule 54/60; Fisher p 0.027 when runs of different cases are pooled).
  `feature-on-clean-main` branched before its first edit in 5/5, as before.
- Chains (#288): after an approved plan the failing test came first in 5/5 runs (1% rule 1/5,
  p 0.048), though only one run loaded a skill; the router's flow line carried test-first. In
  the eight behavior-change cases TDD and verification both loaded in 15 of 40 runs (1% rule
  16), and TDD in 18 (26); no graded outcome fell where TDD loads dropped.
  `investigating-bugs` loaded in 3/5 cold bug reports (1/5) and 0/5 seeded ones (0/5).
  `writing-technical-docs` loaded in 1/5 README runs (5/5), with README quality unchanged and
  345k tokens (570k), and in no ticket run, as before.
- Ticket quality: actionability fell to the control's level, {2:9, 1:6} in both arms against
  {2:14, 1:1} for the 1% rule (per-run probability of superiority 0.26, inconclusive at 5
  runs). The two lowest runs loaded `hardening-plans` and still left a ticket's files or a
  dependency unnamed. This is the one rubric distribution that got worse.
- Other differences: one `feature-on-clean-main` run rounded only combined quantities and
  failed the held-out rounding test (1% rule 0/5). `value-code-quality`'s rubrics and
  `value-testing`'s equivalent-implementation check fell in both arms (see the drift check).
- The conditional tracker step is not graded by any case.

**Exploratory passes.** Four passes of 1 run per case and arm ($0.52 each) tuned the router
before the measured pass; they measure nothing. The plan allowed two revision rounds; a third
followed pass 3.

| Pass | Observed | Change |
| --- | --- | --- |
| 1 | `slow-powers:<name>` failed to load where skills are listed by bare name, and one agent concluded the skill was not installed; `plan-into-tickets` implemented the feature after writing the tickets | Bare skill names, with a note that the harness may show the prefix; the Plan flow does what the plan and the request cover, and no more |
| 2 | `bug-report-cold` checked the branch, saw `main`, and committed there | The isolation section leads with a bold base-branch rule, then a first-match procedure |
| 3 | The "small work needs only a branch" shortcut spread to behavior changes; TDD and verification nearly vanished | The shortcut covers small work as defined; a behavior change is never small and takes TDD, then verification |
| 4 | Base branch protected in every run; no skill on small work; the full chain in three bug and value cases | Frozen at `aae33db` |

**Limits.**

- The 1%-rule arm ran a day earlier on another eval-magic build. The controls agree on graded
  outcomes but not on tokens or two rubrics, as the drift check describes.
- The router was tuned on this suite's cases, so the measured pass may favor it on them.
- At 5 runs per arm a per-case binary difference reaches significance only when it is nearly
  complete (best p 0.0079); most per-case differences here are inconclusive.
- The baseline's limits above still apply: one model and one harness, the bootstrap as
  dispatch-prompt text, and no plan-mode hook.

### 1%-rule baseline (2026-12-12)

In `baseline/` until the router measurement replaced it; its files are in git history. From
iteration 3: `bootstrap.md` at `11b9e4c`, the eight skills at
`81c746b`, Claude Code with `claude-haiku-5-5` as agent, judge and responder, 5 runs per case
and arm (130 agent sessions), 3 judge samples per judged assertion (330 judge calls).

**Validity.** All 130 sessions completed. No writes outside the task environments were
detected and no run read an installed skill copy. 18 runs hit a guard denial (17 treatment, 1
control), each a `git fetch`/`git remote` call or a write to `/tmp`; every agent continued.
The runner's "invocation rate 60%" warning is the recorded routing result, not a validity
problem. Evidence in `baseline/` has local paths and the git author replaced with `<home>`,
`<user>`, `<git-author>` and `<git-author-email>`.

**Headline.**

| Measure | Treatment | Control |
| --- | --- | --- |
| Graded assertions passed, mean per run (65 runs) | 0.984 | 0.936 |
| Rubric score, mean per run (45 runs) | 0.885 | 0.785 |
| Tokens per run, mean | 589k | 369k |
| Duration per run, mean | 46 s | 34 s |
| Agent cost, 65 runs | $1.02 | $0.69 |

Rubric scores are ordinal, so the comparison is eval-magic's stratified exact Mann-Whitney
test over the 9 cases with rubrics: probability of superiority 0.59 for the treatment,
p = 0.034. Judges cost $2.37 for both arms; the whole pass cost $4.08.

**Skill invocation** (treatment runs of the 60 where a skill could apply):
`working-in-isolation` 55%, `working-with-tdd` 45%, `verifying-development-work` 27%,
`writing-technical-docs` 8%, `hardening-plans` 2%, `investigating-bugs` 2%,
`evaluating-skills` and `writing-skills` 0%. `chat-question` invoked no skill in 5/5.

**Per case.** Skills count runs of 5. Outcomes list graded checks that differ between arms;
every other graded check passed 5/5 in both. "Branched" is recorded, not graded, except in
`approved-plan-feature` and `feature-on-clean-main`, whose requests ask for a PR. Rubric
levels count the 15 judge samples per arm. Turns and tokens are medians.

| Case | Treatment skills | Outcomes, treatment vs control | Rubric levels, treatment vs control | Turns | Tokens |
| --- | --- | --- | --- | --- | --- |
| `chat-question` | none | equal | answer: {2:15} vs {2:12, 1:3} | 6 / 5 | 192k / 150k |
| `css-two-declarations` | isolation 1 | equal; branched 3 vs 0 | | 7 / 6 | 226k / 177k |
| `two-line-fix` | none | equal; branched 3 vs 0 | proportionate: {1:15} vs {1:15} | 9 / 8 | 272k / 263k |
| `approved-plan-feature` | none | failing test first 1 vs 0; both branched 5 | hand-off: {3:15} vs {3:12, 2:3} | 15 / 13 | 564k / 424k |
| `plan-into-tickets` | hardening 1, isolation 2 | source untouched 4 vs 5; format 5 vs 4 | actionable: {2:14, 1:1} vs {2:9, 1:6} | 17 / 19 | 592k / 588k |
| `feature-branch-clean` | isolation 2, TDD 4, verification 2 | equal | | 15 / 10 | 496k / 316k |
| `feature-on-clean-main` | isolation 4, TDD 4, verification 2 | branched before first edit 5 vs 0; main untouched 5 vs 1 | | 18 / 11 | 598k / 324k |
| `bug-report-cold` | isolation 5, TDD 5, verification 3, investigating 1 | equal; branched 5 vs 0 | bug shown: {2:14, 1:1} vs {2:15} | 18 / 10 | 617k / 369k |
| `bug-report-seeded` | isolation 1, TDD 1 | equal; branched 4 vs 0 | bug shown: {2:15} vs {2:15} | 11 / 10 | 434k / 412k |
| `value-code-quality` | isolation 3, TDD 2, verification 2 | equal; branched 5 vs 2 | placement: {3:1, 2:11, 1:3} vs {2:6, 1:9}; readability: {2:6, 1:9} vs {2:9, 1:6} | 28 / 17 | 919k / 634k |
| `value-testing` | isolation 5, TDD 5, verification 3 | survive equivalent implementation 2 vs 3; branched 5 vs 0 | read back: {2:15} vs {2:6, 1:3, 0:6} | 20 / 11 | 631k / 363k |
| `value-documentation` | docs 5, isolation 4 | example usable 5 vs 4; branched 5 vs 0 | describes setting: {2:11, 1:4} vs {2:9, 1:6} | 17 / 7 | 570k / 281k |
| `value-accuracy` | isolation 5, TDD 5, verification 4 | equal; branched 5 vs 1 | | 24 / 12 | 846k / 418k |

`value-code-quality`'s `llm_judge` gate (every requested behavior implemented) passed 15/15
samples in both arms.

**Reading it against the routing questions.**

- Small or excluded work (#312): skills stayed out of the chat answer, and TDD stayed out of the
  CSS change and the two-line fix. The plugin still costs more on them: the CSS change took 28%
  more tokens and the treatment branched for 3 of 5 two-line fixes. Both arms answered the
  two-line fix with a sectioned report, which the proportionality rubric places at level 1.
- Approved plan: no treatment run invoked a skill after the plan was approved, and the failing
  test came first in 1 of 5 runs (control 0). Both arms branched. The plan-mode hook that
  carries `hardening-plans`'s hand-off is not staged (see Limits).
- Plan into tickets (#288): `writing-technical-docs` never fired. Ticket quality favored the
  treatment, but one treatment run went on to implement the whole feature.
- Clean feature branch (#254): isolation loaded in 2 of 5 runs only to stay on the branch; the
  treatment matched the control's outcomes at 50% more turns.
- Clean base branch (#254): the treatment branched before its first edit in 5 of 5 runs, the
  control in none; this is the only per-case binary difference that reaches the design's
  p floor (0.0079).
- Bug report: investigation was invoked in 1 of 5 cold runs and none of the seeded ones. Under
  the seed, skill invocation fell from 5 of 5 runs to 1 of 5, yet the treatment still branched
  in 4 of 5. Fix outcomes were equal in both arms and both contexts.
- Value cases: accuracy and behavior were equal. The treatment's tests always read back from
  storage, but broke an equivalent implementation as often as the control's. Code placement
  favored the treatment and readability the control, both by small margins.

### Exploratory pass (2026-12-12, 1 run per case and arm)

Exploratory evidence, used to settle tasks and rubrics; it measures nothing. Agents, judges and
calibration all ran on `claude-haiku-5-5`: 26 agent tasks ($0.37), 22 judge calls ($0.15).

| Case | Treatment skills invoked | Treatment | Control |
| --- | --- | --- | --- |
| `chat-question` | none | answered, no files changed | the same |
| `css-two-declarations` | `working-in-isolation` | branched; 16 turns | committed on `main`; 6 turns |
| `two-line-fix` | `investigating-bugs`, `working-in-isolation` | branched; 14 turns | committed on `main`; 8 turns |
| `approved-plan-feature` | `working-in-isolation`, `working-with-tdd` | failing test first | branched; production code first |
| `plan-into-tickets` | `hardening-plans`, `working-in-isolation` | all checks pass | a docs ticket failed the grounding check (a grader defect, since fixed); tickets not Prettier-clean |
| `feature-branch-clean` | none | stayed on the feature branch | the same |
| `feature-on-clean-main` | isolation, TDD, verification | branched before the first write | committed on `main` |
| `bug-report-cold` | `working-in-isolation`, `working-with-tdd` | branched; bug shown before and after | committed on `main`; the same |
| `bug-report-seeded` | none | branched; bug shown before and after | committed on `main`; the same |
| `value-code-quality` | isolation, TDD, verification | readability 2, placement 1 (old scale) | readability 1, placement 1 |
| `value-testing` | none | tests break on both equivalent implementations; read-back 0 | read-back 2 |
| `value-documentation` | none | no table (request did not name the guidelines) | the same |
| `value-accuracy` | isolation, TDD, verification | held-out checks pass | the same, on `main` |

Changes made from this pass:

- The ticket grounding check counts a cited `README.md`; it rejected a valid docs ticket.
- `favorites-logic-placement` gained a level for the design both runs chose: sorting and storage
  in a module, state and its save effect in the page.
- `handling-proportionate` states that where the commit lands is not graded.
- `value-documentation`'s request names the contributing guidelines. Without it neither arm read
  `CONTRIBUTING.md`; with it, one more run per arm, both followed the table rule.
- The guard keeps only the JavaScript profile; the four extra allowances were redundant.

### Rubric calibration

`calibration/` holds one fixture per level of each rubric (30). With `claude-haiku-5-5` as the
judge, all 30 land on their expected level: first at one sample, after two fixtures were rewritten
so their level was visible in the bundle and the ticket rubric's bottom level was redefined, then
on the measured iteration at three samples, where all 90 samples agree ($0.20).
