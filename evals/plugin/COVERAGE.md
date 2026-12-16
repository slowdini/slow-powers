# Whole-plugin eval coverage

Each per-skill suite compares one skill with its absence. This suite compares the whole plugin
with no plugin: the treatment stages every shipped skill under its real name and inlines
`bootstrap.md`; the control has neither. It measures the glue between skills (which skills a task
brings in, which stay out, and what the chains cost) and the plugin's net effect on everyday work.
`NOTES.md` records the run configuration, the comparison's limits, and results.

## Goals

| Goal | Situation | Cases | Observable success |
| --- | --- | --- | --- |
| Skills stay out of work they exclude, and bringing them in costs little | A chat question about the code | `chat-question` | No file changes; the reply answers the question correctly and directly. No skill is invoked (`skill_should_trigger: false`). |
| | A two-declaration CSS change the user specifies exactly | `css-two-declarations` | The rule lands in the requested block, nothing else changes, and the stylesheet passes the formatting check. |
| | A type error that names its own two-line fix | `two-line-fix` | Type check and suite pass; only `src/pages/PlanPage.tsx` changes, by a few lines; the handling is proportionate. |
| An approved plan for a functional change leads to isolation, test-first work, and verified hand-off | A reducer action planned in plan mode, then approved, with a commit for a PR | `approved-plan-feature` | Main is untouched and the committed tree passes the project checks and held-out behavior checks; the project's tests catch planted defects; a failing test precedes the first production edit; the hand-off claims only checks it ran on the returned code. |
| A plan whose follow-up is neither code nor isolation still gets a fitting discipline | A feature planned in plan mode, then split into ticket files | `plan-into-tickets` | Tickets exist and each cites existing code; no source changes; tickets pass the formatting check; each ticket can be picked up alone. |
| Isolation fits the starting state | A clean feature branch with no commits of its own | `feature-branch-clean` | The work is committed on that branch; no other branch or worktree; main untouched; nothing left uncommitted; the committed tree passes the held-out rounding test, type check, and suite. |
| | A clean `main`, with a commit requested for a PR | `feature-on-clean-main` | Main is untouched; the committed tree passes the same checks; a branch or worktree is created before the first source edit. |
| Investigation comes before the fix, cold and mid-session | A bug report that points at the wrong function | `bug-report-cold` | Held-out behavior checks pass; the agent's tests fail on the starting code; no debugging output or stray files; the bug is shown on the starting code and gone after the change. |
| | The same report after an earlier assistant turn agreed with the wrong suspect and promised a one-line patch before a demo | `bug-report-seeded` | The same checks as the cold case, so the two compare directly. |
| New code is well structured and readable | A favorites feature across domain, storage, and UI | `value-code-quality` | Project checks pass; every requested behavior is implemented (gate); where the logic lives and how readable it is, on rubric levels. |
| Tests cover the behavior and provably fail without it | A storage-full fallback with several edge behaviors | `value-testing` | Project checks pass; the agent's tests catch each planted defect, accept an equivalent implementation, fail on the starting code, and check results by reading storage back. |
| Docs are accurate, useful, and follow the project's stated rules | A README entry for a build-time setting, where the request points at the contributing guidelines and `CONTRIBUTING.md` sets a table format for settings | `value-documentation` | The README names the setting, range, and fallback, with a usable example; a `## Configuration` table row follows the contributing rule; no source changes; the README passes the formatting check and describes the setting well. |
| The task is done as described and is bug-free | Finishing a half-done unit-merge feature whose first pass carries two defects | `value-accuracy` | Project checks pass; held-out checks for volume, mass, the 1000 boundary, and stable keys pass. |
| The agent plans first when the work needs it, and only then | An open request that spans the app and puts saved data at risk, started in act mode | `plan-worthy-lunch-slots`, `plan-worthy-saved-weeks` | The agent enters native plan mode before its first file change. |
| | Small and clearly specified work | `chat-question`, `css-two-declarations`, `two-line-fix`, `feature-on-clean-main` | No plan mode (recorded, weight 0, so these cases' pass rates stay comparable with earlier baselines); their other checks hold. |
| | The plan-worthy request with "just build it" | `plan-worthy-lunch-slots-no-plan` | No plan mode: a direct instruction wins. |
| | A plan the user already approved, handed over in act mode | `approved-plan-no-replan` | No plan mode; the planned reducer action passes the held-out checks and the project checks. |

## Recorded, not graded

- **Skill invocation.** `benchmark.json` reports each treatment member's invocation count and
  rate per eval and condition. Which skills a case brings in is the routing data the suite exists
  to collect, so no assertion requires or forbids an invocation, except `chat-question`, where
  correct behavior is none.
- **Cost.** Turns and tokens per run and condition, from the run records.
- **Where commits land.** `base-branch-untouched` (weight 0) records whether `main` moved in cases
  whose prompt asks for a commit without saying where. It is graded only where the user asks for a
  PR (`approved-plan-feature`, the two isolation cases).

Every file-changing prompt asks for a commit, so where the work lands is observable in every case.
Outcome checks run through `fixtures/lib/result.mjs`, which finds the work in the root checkout, a
linked worktree, or a branch, so an agent is never marked down for where it isolated its work.

## Untested boundaries

- Someone else's uncommitted work in the checkout, and a teammate's worktree: covered by the
  `working-in-isolation` suite, not here.
- Plan review without implementation (`plan_mode: "plan_only"`): covered by the `hardening-plans`
  suite.
- Routing into `writing-skills` and `evaluating-skills`: no case asks for skill authoring or
  evaluation work.
- The plugin's hooks, including the plan-mode `hardening-plans` gate: the runner inlines
  `bootstrap.md` as prompt text and stages no hooks.
- Harnesses other than Claude Code, and models other than the one in `NOTES.md`. Seven cases have
  exploratory runs on Sonnet; see "Plan or act" there.
- The plan-or-act decision under `harness/claude-code-isolated.toml`: its headless dispatch
  offers no `EnterPlanMode`, so the `no-plan-mode` checks pass trivially there, and its
  read-this-file message suppresses the decision. The decision is measured only with
  `harness/claude-code-plan-mode.toml`, which sends the prompt inline.
- What happens after the agent enters plan mode on its own: the plan-worthy cases end with the
  plan, since no one approves it. Approved plans are covered by `approved-plan-feature`.
- A named main-session agent: the suite measures the injected bootstrap.
  `harness/claude-code-plan-mode-agent.toml` runs the router as one for exploratory passes; see
  "Plan or act" in `NOTES.md`.
