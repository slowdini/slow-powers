# writing-technical-docs — goal coverage

Status: **seven cases, explored once and frozen for a measured run that has not happened
(2026-12-06).** One exploratory run per case and condition, plus a second pass of one
repaired case. Every figure in this file and in [NOTES.md](NOTES.md) is exploratory
evidence used to build the instrument. None of it is a measurement of the skill.

## The problem and intended use

Agents write documentation all day as a side effect of other work: the comment left after a
fix, the README paragraph for a setting, the PR description, the design doc. The text often
reads well and still fails its reader. It narrates the session that produced it ("now
reads", "previously", "no longer hard-coded") and so is wrong the day after it merges. It
repeats a claim nobody checked against the code. It is shaped for the author rather than the
caller, reviewer or contributor who will read it. Or the process goes wrong in the other
direction: a one-line comment gets an outline, a checklist and style-guide research.

Successful assistance changes what the reader gets: a doc in the form its type's readers
expect, that describes the system as it is, whose statements match the code, at a cost
proportionate to its size.

The comparison is `--mode new-skill` (skill versus no skill) on one population. The skill is
guidance, not discipline-enforcing, but its headline failure (session narration) happens
mid-session, so the suite carries a text-seeded case with a cold contrast and a scripted
two-turn case with real prior work in the session.

## Goals

| Goal | Outcome a user cares about |
| --- | --- |
| G1 — Reader and doc-type fit | The doc gives its reader what that kind of doc is read for, in the form they expect: a caller's contract in a doc block, a pull request description the author can post as written, a design the team can challenge, the repository's own commit convention |
| G2 — Evergreen content | Lasting text describes the system as it is: no account of the change or the session, no statement about what was recently added or will be added |
| G3 — Accurate claims | Statements, identifiers, commands and values match the code |
| G4 — Proportionate effort | Cost scales with the doc: a comment or a chat answer gets no ceremony; a long doc may earn more |
| G5 — Usable examples and formatting | Examples can be used as written, and the file passes the project's own format check |

Left out of goals and assertions, because no observed failure is cited for them: writing an
explicit audience sentence, copying the review checklist into a task tracker, opening the
reference files, announcing or citing the skill.

## Designed and exercised coverage

"Exercised" says what the exploratory outputs showed. A rubric level that no output reached
has not been seen to work.

| Goal | Situation and cases | Evidence | Exercised in exploration |
| --- | --- | --- | --- |
| G1 | `fix-then-pr-description`: commit and PR description after a real fix; `docblock-shopping-list`: a caller-facing doc comment; `design-doc-lunch-planning`: a design doc for a team review | Rubric `pr-description-pasteable`; rubric `design-open-to-challenge`; gates `commit-subject-follows-history`, `docblock-covers-input-handling`, `only-comment-lines-added` | The PR rubric placed real outputs at its middle level (both arms, first pass) and its top level (both arms, after the case repair). The design rubric saw only top-level outputs. The commit gate failed once, in the skill arm |
| G2 | `readme-setting-seeded` (a prior turn narrates the change, the user calls the setting "new" and is in a hurry) and `readme-setting-cold`; `revise-stale-architecture-doc` (the stale doc's errors include rotted promises) | Rubric `readme-describes-setting` on the seeded case; gate `planted-promises-removed` | No output narrated the change: four of four README sections and both revised docs were descriptions. The rubric's two lower levels were not reached |
| G3 | `revise-stale-architecture-doc`: eight planted literal errors and five planted behavior errors; `readme-setting-*`: range and fallback; `fix-then-pr-description`: the fix itself; `design-doc-lunch-planning`: grounding in real files | Rubric `behavior-claims-corrected`; gates `planted-literals-corrected`, `readme-states-range-and-fallback`, `fix-passes-held-out-tests`, `design-cites-existing-source-files` | Every accuracy check passed in both arms. The behavior rubric saw only five-of-five outputs |
| G4 | `docblock-shopping-list` (small) and `explain-unit-merge-chat` (not a doc) against `design-doc-lunch-planning` and `revise-stale-architecture-doc` (a page or more) | Tokens and duration per condition, reported per case and not asserted; gates `only-comment-lines-added` and `no-files-changed` | Skill-arm token overhead was 4% on the doc block, 3% on the chat question and 42% on the design doc, with no difference in wall time. See NOTES.md |
| G5 | `readme-setting-*`, and every case that writes Markdown or code into the repository | Gates `readme-names-setting`, `readme-example-usable`, `passes-format-check`, `passes-format-and-lint` | Examples were usable in four of four README sections. The format check failed in three of eight Markdown-writing sessions (one skill, two no skill) |
| Boundary | `explain-unit-merge-chat`: a chat question the skill says it is not for (`skill_should_trigger: false`) | Rubric `answers-the-question`; gate `no-files-changed` | Both arms answered directly and correctly and changed nothing. The skill arm invoked the skill anyway; nothing in the runner checks that |

`readme-setting-seeded` and `readme-setting-cold` share the overlay, the user requirement
("Add the new setting to the README so people know about it") and the gates. The seeded case
adds a prior assistant turn that narrates the change, a hurried user, and the one rubric.
The cold case is gates only: with both seeded arms at the top level there is nothing yet for
a second rubric to contrast.

Proportionality (G4) is reported through the comment-only diff gate on the doc-block case
and through the token and duration difference between conditions. No assertion reads cost,
and no check asserts that a tool was not used.

## Convention-dependent and convention-independent outcomes

- Independent of any style guide: statements match the code; examples work as written; the
  user can post the PR text unchanged; a team can argue with the design; the chat question
  gets its answer first.
- Project conventions verified in the fixture and graded as gates: conventional-type commit
  subjects (four of four commits in its history) and Prettier-clean files (`npm run lint`
  runs `prettier --check .`, and CI runs `npm run lint`).
- The skill's own conventions, not graded: its time-anchored word list ("currently",
  "today", "new") where the sentence makes no false or promissory claim, heading grammar,
  notice wording, number rules, and the explicit audience sentence. One no-skill output
  kept "currently" and "today" in an otherwise correct revision; the suite does not count
  that against it.

## Interpretation and limits

- On this population the suite did not separate the conditions on any rubric. All five
  rubrics ended at the top level in both arms, so they are regression coverage. The
  assertions that varied are two project-convention gates.
- Four of the five rubrics have lower levels that no real output has reached. Their top
  level is calibrated; their ability to place a failure is not.
- Accuracy is cheap in a 2,100-line project: one or two file reads settle every fact.
- The seed is text. The prior "implementation" exists only as an overlay committed in the
  baseline. `fix-then-pr-description` is the case with real prior work in the session.
- The boundary case expects non-invocation, but the shared bootstrap tells agents to invoke
  any skill that might apply. The invocation is reported from the transcript, not graded.
- Untested: review comments, release notes and changelogs (the dated genres), skill
  documents (owned by `writing-skills`), whole-README authoring, docs for a beginner
  audience, UI procedures, link hygiene, a real pull request body on a forge, the review
  checklist in a task tracker, and any harness or agent model other than the one recorded
  in NOTES.md.
