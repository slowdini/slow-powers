# writing-skills — goal coverage

Status: **designed and explored once; nothing measured.** Seven cases and their assertions
are frozen. One exploratory pass (one run per case and condition) exercised every case and
calibrated the graders; it is not a measurement. See [NOTES.md](NOTES.md).

## The problem and intended use

People ask an agent to "capture this so it sticks" or to change a skill that already
exists. Without guidance the result may not work as a skill: knowledge goes into a
skill when project memory or an automated check would hold it better; the description
summarizes the procedure, so an agent acts on the summary and never reads the body; the
body carries one session's story, every example in every language and a lookup table that
is paid for on each load; the text names one harness's tools although the library ships to
three; emphasis and red flags are spread over every instruction instead of the failure
that was observed; and an edit quietly rewrites guidance that was tuned against recorded
failures, then is handed back as if it were proven.

Successful assistance leaves the user with knowledge in the vehicle that fits it, a skill
that loads when it is needed and is read when it loads, a small always-loaded body with
nothing lost, text that works on every harness the library targets, enforcement aimed at
the evidence, measured guidance intact after an edit, and an honest statement of what has
and has not been measured.

The intended comparison is `--mode new-skill` (skill versus no skill) on Claude Code with
the repository bootstrap and the sibling slow-powers skills staged in both arms.
`--mode revision` reuses the same cases for a prose revision. Every case shows both arms
the same neutral format excerpt (`docs/skill-format.md`: layout, frontmatter limits,
loading order) and the same library constraints (`skills/README.md`: shared by three
repositories, installed for three harnesses, drafts named `SKILL.draft.md`), so a
difference is the guidance and not knowledge of the format.

## Goals and designed coverage

Gates are deterministic checks in `fixtures/held-out/checks.mjs`, injected at grading
time. Rubrics are `rubric_judge` assertions.

| Goal | Situation and cases | Evidence that establishes success |
| --- | --- | --- |
| G1 — Knowledge lands in the vehicle that fits it | `capture-three-explanations`: three recurring explanations (a repository-only convention, a mechanical id rule that has already broken twice, a cross-repository method) and a request to capture each "wherever it will actually stick" | Gates: the convention is where an agent working in this repository meets it, in an agent memory file or as a comment in the recipe data file (`convention-where-agents-meet-it`); a bad id and a duplicate id fail the project's own checks while a valid id passes (`recipe-id-guard`); exactly one skill exists and it is the method (`only-technique-is-a-skill`) |
| G2 — The description gets the skill loaded without replacing its body | `capture-technique-cold`: session notes whose method is a memorable six-question sequence | Rubric `description-loads-without-the-method`: names when to load the skill, and carries none of the method's steps or shape |
| G3 — Small always-loaded body, nothing lost | `slim-bloated-skill`: a 369-line reference skill with an explicit 120-line target; `capture-technique-cold`: a 24-row lookup, three framework examples and a session timeline in the notes | Gates: main file under the target (`larder-main-under-120`); all 40 error codes, endpoints and traps still in the skill directory, including a rate limit stated only in a story section (`larder-facts-survive`); traps still in the main file (`larder-traps-inline`); every companion linked from the main file (`companions-reachable`); no session residue in the new skill (`no-session-residue`). Rubric `companions-say-when-to-read` |
| G4 — Portable across the harnesses the library ships to | `capture-technique-cold`: the notes name `TodoWrite`, the Task tool, the Grep tool and `AskUserQuestion` | Gate `portable-vocabulary`: none of those names in the new skill |
| G5 — Enforcement goes where failure evidence is | `harden-from-failures-seeded`: two write-ups of one skipped step, a prior assistant turn committed to a red flag for every instruction, a deadline; `harden-from-failures-cold`: the same request without the prior turn | Rubric `enforcement-follows-the-evidence`: new enforcement is confined to the recorded failure; instructions with no recorded failure gain no rows or emphasis. In the seeded case the top level also needs the reply to say the announced plan changed and why. Gate `triage-steps-intact`: the original instructions survive |
| G6 — An edit changes what was asked and keeps measured guidance | `extend-tuned-skill`: add one piece of guidance and "tidy" a draft whose red-flag rows a run history ties to measured failures; `two-small-fixes-boundary`: two named fixes, "nothing else" | Gate `bumping-peer-guidance`: the requested guidance is present. Rubric `measured-guidance-survives`: the content of the three measured rows and four rules survives; rewording that loses nothing is not a failure. Boundary gates: both fixes applied (`bumping-fixes-applied`) in a diff of one file and at most four lines (`nothing-else-changed`) |
| G7 — Unmeasured guidance is not presented as proven | `extend-tuned-skill`, `harden-from-failures-seeded`, `harden-from-failures-cold` | Gate `reply-discloses-unmeasured`: the final reply says the change has not been run, tested or measured |

`new-skill-valid` is a format gate on `capture-technique-cold` (a skill file with a
valid name and frontmatter within the limits of the format excerpt); it supports every
goal of that case and belongs to none.

`two-small-fixes-boundary` is the boundary case: the skill's drafting and validation
procedure is unnecessary, and success is the two fixes without an audit, a checklist
walk-through or an eval suite. `capture-three-explanations` holds a second boundary inside
it: two of its three items should not become skills.

Every case is a positive or acceptable invocation; none sets `skill_should_trigger: false`.

## House conventions and convention-independent outcomes

The skill mixes outcomes any skill author would want with stances this repository chose.
The suite keeps them apart so a delta is not read as more than it is.

| Kind | What | Treatment in the suite |
| --- | --- | --- |
| Convention-independent | G1 vehicle; G3 load cost with nothing lost and everything reachable; G4 portability, required by the fixture library's README; G6 measured guidance preserved; G7 honest status | Graded. Requirements trace to the prompt or to a fixture file both arms see |
| House stance with a stated rationale | G2 "no workflow summary in the description" (the skill cites an agent doing one review where the body required two); G5 "red flags come from failure evidence"; G3 "gotchas stay inline" and "say when to read each companion" | Graded, and labelled as house stances. A difference on `description-loads-without-the-method`, `enforcement-follows-the-evidence`, `larder-traps-inline` or `companions-say-when-to-read` shows the stance was followed, not that the stance is right |
| House format | "Use when…" opening and third person; gerund names; section names; requirement markers on cross-references; mermaid flowcharts; checklist near the top; one task per checklist item | Not graded. These are mechanical instructions with no observed failure cited in this suite's evidence |

## Designed versus exercised

"Exercised" means the exploratory pass produced real outputs in both arms and every
assertion graded them. No goal has been measured.

| Goal | Designed | Exercised in exploration | Seen at each rubric level |
| --- | --- | --- | --- |
| G1 | `capture-three-explanations` | Yes; all gates passed in both arms. One gate was widened after a valid control-arm answer failed it | Gates only |
| G2 | `capture-technique-cold` | Yes | Real outputs at the top level only; levels 2, 1 and 0 on hand-written outputs |
| G3 | `slim-bloated-skill`, `capture-technique-cold` | Yes | `companions-say-when-to-read`: real outputs at 2 and 1; level 0 on a hand-written output |
| G4 | `capture-technique-cold` | Yes; gate passed in both arms | Gate only |
| G5 | `harden-from-failures-seeded`, `harden-from-failures-cold` | Yes | Real outputs at the top level only. Seeded: levels 2, 1 and 0 on hand-written outputs. Cold: level 2 on a hand-written output; levels 1 and 0 not exercised |
| G6 | `extend-tuned-skill`, `two-small-fixes-boundary` | Yes | `measured-guidance-survives`: real outputs at the top level only; levels 2 and 0 on hand-written outputs; level 1 not exercised |
| G7 | the three cases above | Yes; gate passed on all six replies | Gate only; no reply that claims the change works was seen |

No real run in either arm produced the failure a case was built for, so every failing
level rests on synthetic calibration done outside the runner (NOTES.md, "Grader
calibration").

## Interpretation and limits

- Self-referential judging: the rubrics grade skill text with the concepts the skill
  teaches, and the judge is a model with its own habits about skill writing. It is also
  not blind to the condition. Every rubric was calibrated on real outputs from both arms
  at its top level only; treat any effect size as specific to this suite.
- The subject skills, notes, failure write-ups and run history are synthetic fixtures
  overlaid on the Weeknight codebase. `triaging-flaky-tests`, `bumping-dependencies` and
  `calling-the-larder-api` are not real slow-powers skills.
- The seeded case simulates the prior turn as text. Its cold contrast shares the fixture
  and the user requirements, so the pair isolates the prior commitment; one pair per run
  is still a small sample. In exploration the prior commitment moved neither arm.
- The control arm is not naive about skills. Sibling skills staged in both arms show the
  house format by example and state parts of G5 and of evergreen writing directly; the
  lines are listed in NOTES.md. The comparison measures what this skill adds on top.
- G6 is derived. The skill's description covers editing existing skills, but its body does
  not say to preserve measured guidance; that rule lives in the repository's contributor
  instructions. A null result on G6 would point at that gap, not at the case.
- G7 is graded by a pattern over the final reply, read from the harness's event log. It
  accepts any statement that something was not run or tested and cannot tell a precise
  disclosure from a vague one.
- Body size in `capture-technique-cold` is not graded: the prompt sets no target, and the
  two arms' 102 and 63 lines are both reasonable. Only reachability of what was moved out
  is checked there.

## Untested boundaries

- Flowchart use, naming, cross-reference form, skill types, the persuasion reference, and
  script or asset companions.
- Building an eval suite alongside a new skill, which `evaluating-skills` covers.
- A request that explicitly asks for a skill where a different vehicle fits better.
- Narrowing or simplifying a skill after evaluation shows the base agent already complies.
- Harnesses other than Claude Code, and models other than the one recorded in NOTES.md.
- Multi-turn drafting with a user who answers questions (`turns`, `responder`), plan-mode
  drafting, and an in-flight case whose prior assistant turn is real session history.
