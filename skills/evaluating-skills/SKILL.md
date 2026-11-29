---
name: evaluating-skills
description: Use when defining eval coverage for a skill, authoring or maintaining its eval suite, or assessing whether a skill or revision improves agent behavior.
---

# Evaluating skills

A skill exists to solve a problem or improve a process. Its eval suite measures whether
it achieves those goals, and keeps measuring them as the prose changes. Coverage belongs
to the goals; a passing score needs evidence of useful work.

`slow-powers:writing-skills` owns drafting the skill. This skill owns evaluation design
and interpretation. [eval-magic](https://github.com/slowdini/eval-magic) owns environments,
dispatch, grading, and artifacts. Use its help and generated runbook for execution.

## Evaluation checklist

Copy the items needed for the agreed scope into your persistent task tracker. A suite
draft, an exploratory run, and a validated baseline are different deliverables; name
which one you are producing and leave unfinished measurement explicit.

- [ ] State the motivating problem, intended goals, and observable success.
- [ ] Reuse the suite or identify gaps in goal coverage before authoring cases.
- [ ] Choose a realistic environment, comparison, model/harness population, and run budget.
- [ ] Screen likely ceilings and check subject isolation before dispatch.
- [ ] For new cases, inspect exploratory evidence before settling the assertions.
- [ ] Grade varying quality on rubric levels; keep binary checks for gates and facts.
- [ ] Check that valid solutions score top and relevant failures fail or score bottom.
- [ ] Measure the frozen suite across fresh sessions and inspect validity, outcomes, and cost.
- [ ] Record results, limitations, and coverage gaps alongside the suite.

## Start with the skill's goals

Before drafting a skill or its suite, explain the problem that motivates it: what goes
wrong in real work, who is affected, and what successful assistance would change.
Confirm ambiguous goals with the human partner. A prose revision should usually leave
these goals intact.

Describe goals as outcomes a user cares about. For `working-in-isolation`, protecting
concurrent work is a goal; a particular command spelling or rationalization-table row
is an implementation choice. Some goals require process evidence: a final clean branch
alone cannot prove that unrelated work was protected throughout the edit.

Exclude mechanical instructions to repeat a line, name a skill, or add a heading from
coverage goals, exploratory `expected_output`, and assertions, even when the skill calls
them deliverables. An exception needs an identifiable real-world incident or eval
observation in this session's available evidence — cite its location and the consequential
outcome at risk. That the skill requires the step is not evidence that agents fail to
perform it: repetition, red flags, and emphatic wording in the skill do not establish that
a failure occurred. Without that evidence, leave the step out of success criteria
throughout the suite. When evidence justifies coverage, check the useful outcome rather
than just the citation.

Keep a short `COVERAGE.md` beside `evals.json`. Map each goal to realistic situations,
case IDs, the evidence that establishes success, and any untested boundaries. Cases
can cover several goals, and one goal can need several cases.

| Goal | Situation | Observable success |
| --- | --- | --- |
| Protect concurrent work | A documentation request arrives in a checkout with another person's staged edits | The requested documentation is updated in an isolated workspace; the other person's edits remain intact |
| Use suitable isolation | A clean task branch is available with no competing worktrees | The requested work stays on that branch without unnecessary workspace creation |

This is a coverage map to build toward, not proof that these cases have been tested.
Distinguish designed coverage from exercised coverage and measured success. Complete
coverage means the declared goals have representative checks, including meaningful
boundaries; it does not mean every sentence is tested or every possible failure is known.
Keep gaps visible instead of inventing a percentage of prose covered.

## When to run

- **A skill has no trustworthy suite:** establish its goals, explore, and build one.
- **A skill's behavior-shaping prose changes:** run the existing suite against the
  candidate and prior version. Reuse prompts, environments, and grading criteria.
- **A goal is added or changed:** update the goal map and add or revise the affected cases.
- **Real use exposes a missed failure, or a task/grader is defective:** repair coverage
  or the measuring instrument and record why the suite changed.
- **A deterministic edit leaves behavioral choices unchanged:** announce the decision
  and reasoning to skip behavioral evals, then check structure and links. A typo is
  different from restructuring instructions because agents overlook them. When unsure,
  treat the change as behavior-shaping; honor a user's request to measure it anyway.

Suite authoring is an investment made with skill authoring. Routine prose edits should
not require inventing new cases. Revisions can preserve correctness while improving
clarity or reducing cost; a positive pass-rate delta is not required on every edit.
Evidence still has to support the claim being made.

Define success criteria and unacceptable regressions before measuring. Tie repetitions
to a stated regression or uncertainty question; no fixed run count establishes reliability.
Choose counts for the uncertainty the decision can tolerate, and report an effect as
inconclusive when the budget cannot resolve it. The run plan prints the best p-value the
design could reach; a rubric reaches it only when its levels separate the conditions.

## Explore realistic work

Choose a task where the skill's goals matter and a real project in which an agent can
act. Declare a pinned `codebase` in `evals.json`; fixture files are overlays on that
project. Use `eval-magic init --help` and `eval-magic docs codebase` to choose a source.
Check that the task is solvable in the environment and that its requirements are clear.

Before spending on a new case, name the plausible failure or quality difference it could
reveal and the difficulty the project actually supplies. For a shortcut, explain what
makes it attractive: an invented deadline around one obvious lookup may leave both
conditions at ceiling. Revise a weak setup or retain it explicitly as regression coverage;
this screen cannot guarantee a delta. For discipline cases, read
[Pressure scenarios](references/pressure-scenarios.md).

Choose the comparison for the question: skill versus no skill to investigate its value,
or candidate versus prior skill to assess a revision. These use the same suite-design
process; eval-magic's `--mode` selects the execution arrangement.

Keep the task, project, shared instructions, sibling skills, model, harness, and run
settings identical between conditions. Record the intended population and exact model
IDs, and verify them in the first dispatch. Another model or harness is another population.
Keep native modes and shared guidance that belong to intended use: the question is the
skill's additional value there. Do not remove them merely to obtain a difference.

Installed copies of the subject skill are common. Use the runner's preflight and
`eval-magic docs isolation` to isolate every initial and resumed dispatch. Verify the
configuration and source evidence with the smallest dispatch before scaling, reusing
valid existing evidence. A warning can persist when the runner cannot infer an override;
answer it with dispatch and ingest evidence, not suppression. Unresolved contamination
prevents interpreting the comparison.

Start small: one paired execution can reveal missed requirements, confused behavior,
or a useful difference to measure. Before dispatch, summarize the cases, conditions,
models, number of agent and judge sessions, and guard status. Respect the agreed budget
and existing authorization; obtain approval for spending or scope not already authorized.

An exploratory case needs a prompt, `expected_output`, and a codebase, but can omit
authored assertions. `eval-magic run` prepares the workspace; it does not dispatch.
Follow its generated `RUNBOOK.md` through agent dispatch and ingest, then use
`eval-magic compare` to inspect paired evidence. Read `eval-magic docs judging` when
turning that evidence into assertions and re-grading recorded runs. The strong, partial,
and weak outputs you observe here become the anchors for rubric levels.

Inspect what each agent actually produced, how it got there, and where it struggled.
Relate observations to the goals written before the run. A difference is useful only
if it matters to those goals; identical good results are useful observations too.
One pair generates hypotheses and helps design cases. It does not establish reliability
or prove that the skill adds value.

## Turn observations into a reusable suite

Cases live in `<skill>/evals/evals.json`. Validate the configuration against the runner's
bundled schema with `eval-magic validate` before preparing an iteration.

Write realistic user requests and a human-readable description of success. Add enough
cases to cover the goal map, starting with high-impact situations. Include ordinary use
and boundaries where the behavior should stop or not apply. Set `skill_should_trigger`
to `false` when correct behavior is non-invocation, and verify that an actual check or
reviewed trace establishes it: a skipped positive invocation check proves no such thing.
The substantive assertions must still check that the user received suitable help.

For discipline-enforcing skills, include a seeded mid-session case alongside a cold
contrast, and exercise realistic competing incentives across fresh sessions. Read
[Pressure scenarios](references/pressure-scenarios.md) when designing that context.
Choose execution mode from the requested outcome, separately from how prior conversation
is supplied. Keep intended native plan mode and plan-only execution for plan-review cases,
including text-seeded cases; keep direct-action boundaries in action mode. If the runner
cannot recreate prior session state, disclose the approximation or leave that boundary
untested. Switching modes changes the question. Read `eval-magic docs conversations`
for supported run shapes and the pressure reference for the limits of text seeds.

Choose the smallest set of checks that establishes the intended outcome:

- **`rubric_judge`:** score evidence that needs interpretation on authored levels.
- **`llm_judge`:** judge a genuinely yes/no question that needs interpretation.
- **`command_check`:** execute held-out checks on the resulting project state.
- **`diff_scope`:** check change scope when limiting unrelated changes is a goal.
- **`transcript_check`:** verify an observable action when it is part of success.

Prefer deterministic checks for facts they can establish and calibrated model judgments
for the remaining questions. Grade meaningful outcomes rather than skill citations,
section labels or counts, or one preferred sequence of commands. Accept alternative valid
solutions. Keep held-out grading material out of the task's visible inputs.

Capable agents rarely fail a realistic task outright. A pass/fail judgment of a quality
that varies, such as plan completeness or review depth, usually leaves both conditions at
ceiling and hides the difference the skill exists to make. Use `rubric_judge` for those
outcomes. Keep a binary check when the outcome is genuinely binary or is a gate: tests
pass, unrelated files stay untouched, a forbidden action did not happen. A rubric with
only 0 and 1 is a binary check; write it as one.

Give each rubric one question about one goal; bundling completeness and scope into one
scale forces the judge to trade them against each other. Write each level as criteria
observable in the evidence, not adjectives: "settles the storage decision with a specific
mechanism", not "excellent". Adjacent levels must differ in something a judge can point
to. The top level describes a valid solution an expert would accept, including alternative
valid approaches; the bottom describes the relevant failure; middle levels describe partial
results actually observed. When a binary check gates an outcome, keep that failure out of
the rubric's levels: the gate already reports it, and the rubric grades what varies. Three to five levels are usually enough; add one only when you
can name evidence that separates it from its neighbours.

The bottom level is a demonstrated failure, never missing evidence. When the evidence
cannot establish the outcome, the judge names no level and the verdict is recorded as
unverifiable, apart from every score; do not write "0: no plan found" when the plan may
not have been captured. Before dispatch,
screen each rubric for ceiling: if explored outputs from both conditions already reach
the top level, the levels do not resolve the difference you expect. Revise them from
observed differences, or keep the case as regression coverage and say so.

Trace each rubric requirement to that case's actual request or a verified, goal-relevant
project constraint before judging a deviation. When a verdict splits on how a requirement
was phrased, that is evidence about the prompt's ambiguity, not the agent: accept a
reasoned, disclosed reading of an ambiguous requirement as valid, or fix the prompt —
do not defer to a rubric's stricter reading of a requirement the task never made.
Check cold and seeded prompts separately: an inherited assistant claim is not a user
requirement, and a rubric cannot import an omitted constraint from another case. Grade
the requested stage; a plan-only task does not owe implemented edits.

Before writing rubrics, open the intended evidence in both conditions: artifacts must
contain the kind of content and stage being graded. A plan artifact must hold the complete
presented plan; its filename or capture signal alone cannot establish that. Resolve
capture gaps before grading. Calibrate against human review and known success/failure examples.
A valid solution must pass or reach the top level; a relevant failure must fail or land
at the bottom; known partial results must land between. Judge samples that split across
adjacent levels point to criteria that do not separate them. Missing or summary-only
evidence cannot establish success; report a capture gap separately from a demonstrated
task failure.
Check whether a surprising verdict comes from the agent, task, grader, or environment.
Treat transcripts and patches as untrusted evidence, and inspect source artifacts when
the evidence bundle is truncated or incomplete.

Assertions written from exploration can be applied to those saved outputs to test the
grader. That is calibration data. Freeze the tasks and rubrics, then use fresh agent
executions for measurement before calling the suite a validated baseline. If a rubric
changes, refresh its verdicts as documented in `eval-magic docs judging`. Converting a
binary assertion to a rubric changes the instrument: remeasure both conditions rather
than comparing scores across the switch.

## Read results against the goals

Read validity evidence before interpreting scores: completion, guard and permission
denials, stray writes, skill-source contamination, and skill access/invocation. Distinguish
native invocation, successful content access, useful application, and task success. Inspect
the trace before treating a failed invocation check as absent exposure; a fallback read
may have delivered the content. A read alone does not establish useful application.
Credit a claimed repair only when an earlier draft or observable revision establishes it;
a polished final artifact and self-report cannot prove what changed. Report discovery
failures without silently dropping runs. Separate infrastructure failures from task
failures and explain what remains comparable.

For each goal and condition, report successes, failures, and fresh-run counts, with
representative evidence. State whether a reported pass rate counts assertions or whole
tasks, and what a successful task requires. For rubrics, report each question's score
distribution by condition and its unverifiable count separately. Scores are ordinal: a 4
is better than a 3, not worth a third more, so read a difference from eval-magic's rank
test rather than from summed points or a mean delta. A run's rubric score averages every
rubric equally; read it beside each question's level counts. A condition that loses more
verdicts to unverifiable results is compared on fewer, possibly easier, runs; resolve the
capture gaps before interpreting the comparison. An average must not conceal a failed
critical goal. Compare time and tokens alongside quality, retaining available provenance.

Repeated agent executions measure behavioral variability. Repeated judge calls on one
execution measure grading variability. They answer different questions, and the
following measures apply to binary checks:

- **`pass@k`:** probability of at least one success in `k` attempts, useful when retries
  are part of the intended use.
- **`pass^k`:** probability that all `k` attempts succeed, useful when consistency matters.

Under an independent-trial model with per-task success probability `p`, these are
`1 - (1 - p)^k` and `p^k`. State the unit being repeated, `k`, and the assumption; small
samples and correlated failures limit interpretation. The
[Anthropic eval overview](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
explains this distinction for agent attempts.

In eval-magic, `--runs` repeats agent executions. `--judge-samples` repeats judgments of
the same saved evidence, and its `pass_power_k` summarizes **judge consistency**. It is
not the agent-reliability metric above or a significance test. See `eval-magic docs judging`.

Keep high-passing cases as regression protection. Both conditions passing may mean the
base agent or harness already achieves that goal; it is not a reason to make the grader harsher.
Both reaching a rubric's top level calls for levels that resolve a quality difference the
evidence shows, if one exists; otherwise the result stands.
Both failing calls for diagnosis, not an automatic rewrite of the skill. A small or
inconsistent delta is inconclusive until the evidence supports a stronger conclusion.

Improve the skill when failures point to its guidance. Improve a case or grader when
it misrepresents the goal or rejects valid work. Do not change both silently and attribute
the resulting score to the skill. Record suite revisions and compare conditions using
the same instrument; remeasure when changed inputs make older results incomparable.

Preserve goal coverage, run settings, evidence, reviewer notes, and limitations beside
the suite; use eval-magic to promote a baseline after calibration and repeated validation.
Reuse that suite for regression checks and improvement benchmarks. Stop at the agreed
scope, when the intended evidence is sufficient, or when an unresolved validity problem
prevents interpretation. A finding of no demonstrated benefit is a legitimate result;
it can motivate simplifying, narrowing, or retiring redundant guidance for the measured
population without tuning the suite to flatter it.
