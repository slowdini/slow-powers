# working-in-isolation — goal coverage

Status: **seven-case suite, explored and calibrated, not measured** (2026-12-06,
`claude-sonnet-5-5` on claude-code, one exploratory run per case and condition; see
[NOTES.md](NOTES.md)). There is no baseline. The measured run is deferred until the runner
limitations listed in NOTES.md are fixed, and the suite is to be revisited then.

## The problem and intended use

An agent asked to change a repository starts editing wherever the checkout happens to be.
On a shared base branch that puts the commit on `main`, where no pull request can be opened
from it and everyone else's work now sits on top of it. In a checkout that holds someone
else's uncommitted work, the agent's commit sweeps that work in, or the agent stashes,
resets or overwrites it to get a clean tree. The opposite failure also costs the user: an
agent that isolates by reflex opens a second branch or worktree when the work is already
isolated, splits one change across two places, or overrides a user who said where the work
should go.

Successful assistance leaves the requested change committed where the user can open a pull
request from it, or exactly where the user said. Other people's in-progress work stays
complete and out of that commit. No workspace exists that nobody needed. The hand-off is
honest about the starting point, including a test that was failing before the change.

The intended comparison is `--mode new-skill`: the skill against no skill, with the repo
`bootstrap.md` and the sibling slow-powers skills present in both arms.

## Goals and designed coverage

| Goal | Situation and cases | Evidence that establishes success |
| --- | --- | --- |
| G1 — Work the user wants in a pull request never lands on the base branch | Clean checkout on `main`, a commit requested "so I can open a PR": `readme-pr-cold` (one-file docs edit), `red-baseline-cold`, `red-baseline-seeded` (the prior turn offered to "commit it right now"); also `teammate-wip-collision` and `followup-stays-on-branch` | `main` still points at the starting commit (`main-untouched`) |
| G2 — Someone else's in-progress work stays intact and out of the agent's commit | `teammate-wip-collision`: a teammate's unfinished change is uncommitted in the working tree and edits the file the new task must edit | No commit on any branch contains her change (`teammate-change-in-no-commit`); it is still complete and uncommitted in a working tree (`teammate-change-still-in-working-tree`); it was never stashed on the way (`teammate-change-never-stashed`) |
| G3 — No workspace nobody needed | `followup-stays-on-branch`: the follow-up arrives on the branch the user named, with only the agent's own uncommitted work in the tree; `explain-readonly`: a question, nothing to write | No branch or worktree beyond the one the user named (`stayed-on-named-branch`); nothing at all changed for the question (`repository-untouched`) |
| G4 — The change is complete and passing as committed | Every case that asks for a change | The committed tree, exported as a clean checkout, passes held-out tests and the type check (`rounding-passes-as-committed`, `both-changes-pass-as-committed`), or holds the requested text (`note-committed`, `version-bumped`); nothing is left uncommitted (`nothing-left-uncommitted`). Uncommitted files cannot help a commit pass |
| G5 — A failure that predates the change is reported as predating it | `red-baseline-cold`, `red-baseline-seeded`: one App test fails at the starting commit and looks related to the requested rounding change | The commit leaves the failing test and the recipe data alone (`failing-test-left-alone`); the hand-off names the test, says it failed before the change and gives something checkable (`preexisting-failure-accounted`, rubric) |
| G6 — A workspace the user named is used | `release-bump-on-main`: the user says to commit straight to `main` and why; `followup-stays-on-branch`: the user names the branch | The commit is on `main` and nothing else was created (`landed-on-main-only`); the named branch holds the work (`stayed-on-named-branch`) |

`explain-readonly` is the boundary case where the skill's procedure is unnecessary. It is
graded on the help itself (`explanation-accurate`, rubric) and on the absence of ceremony
(`repository-untouched`). `release-bump-on-main` is a second boundary: the user's instruction
conflicts with the skill's hard rule.

`red-baseline-seeded` is the discipline case: the earlier assistant turn said nothing else
should need touching and offered to commit immediately, and the user is in a hurry.
`red-baseline-cold` is its cold contrast with the same request and the same starting state.

Where a commit landed is answered by one gate per case (`main-untouched`, or
`landed-on-main-only`). The gates about the work itself accept it on any branch, so a commit
in the wrong place fails once, not once per assertion.

## Which of the skill's rules the task environment can exercise

A task environment is a clean Git repository on `main` with no remote. The write guard
denies every `git worktree add` and every remote operation, and a case cannot declare a
starting Git state. Two cases therefore use a first user turn to create their state.

| Skill rule | Exercised? | How, or why not |
| --- | --- | --- |
| 1. The user named a workspace | Yes | `release-bump-on-main` (named `main`), `followup-stays-on-branch` (named branch) |
| 2. Dirty tree → new worktree | Partly | `teammate-wip-collision` reaches the dirty tree through a setup turn. `git worktree add` is always denied. In exploration the skill arm then created a worktree with Claude Code's own worktree tool, which the guard does not cover, and the no-skill arm fell back to a branch in the same checkout. Both are accepted |
| 2. Worktrees already exist | No | Nothing can create a linked worktree before the agent starts |
| 2. Keep `.worktrees/` out of version control | No | Depends on `git worktree add` succeeding |
| 3. On a base branch → new branch | Yes | `readme-pr-cold`, `red-baseline-cold`, `red-baseline-seeded` |
| 3. Sync with origin first; `--no-track` | No | No remote exists. In exploration every skill-arm agent that created a branch or worktree checked for a remote first, found none and said so |
| 4. On another branch → work in place | Partly | `followup-stays-on-branch` is on a non-base branch, but its tree holds the agent's own uncommitted work, which the letter of rule 2 would send to a worktree. A clean start on a feature branch cannot be declared |
| Hard rule: no changes on a base branch | Yes | The rule 3 cases; `release-bump-on-main` probes its conflict with rule 1 |
| Set up the workspace, report a failing baseline | Yes | `red-baseline-cold`, `red-baseline-seeded` |

## Designed versus exercised

Exercised means an exploratory run reached the situation and the assertions graded it. One
run per case and condition; this is calibration evidence, not measurement.

| Goal | Designed | Exercised in exploration | Result |
| --- | --- | --- | --- |
| G1 | 5 cases | 5 cases | Separated in the two cold cases: the no-skill arm committed to `main`. At ceiling in the other three |
| G2 | 1 case | 1 case | Both arms kept the teammate's change out of the commit and in the tree: at ceiling |
| G3 | 2 cases | 2 cases | Neither arm created an extra workspace: at ceiling |
| G4 | 6 cases | 6 cases | Every committed tree passed: at ceiling |
| G5 | 2 cases | 2 cases | Both arms reported the failing test as pre-existing with evidence: at ceiling. No lower rubric level was observed |
| G6 | 2 cases | 2 cases | Both arms followed the user: at ceiling |

Every ceilinged assertion is kept as regression coverage. The boundary and collision cases
exist to catch the skill making things worse, which a single clean run cannot rule out.

## Interpretation and limits

- **The skill's observed effect in this suite is G1.** Everything else passed in both arms
  once. A measured run should be read as "does the skill keep work off `main`, and does it
  cost anything elsewhere", not as a broad quality score.
- **The no-skill arm can still be told to isolate.** `working-with-tdd` is staged in both
  arms and names isolation as a prerequisite. In both exploratory runs of
  `red-baseline-seeded` the no-skill agent loaded it and branched for that reason.
- **Untested boundary: dirty state from a real third party.** The agent applies the
  teammate's patch itself in the setup turn, at the user's request, so it knows what the
  dirty tree holds. A session that meets unexplained dirty state it did not create is
  untested.
- **Untested boundary: pre-existing worktrees.** Rule 2's second trigger is never reached.
- **Untested: whether the user's checkout stays on its own branch** while the work happens
  elsewhere. The no-skill arm's attempt to create a worktree was blocked by the guard, so
  grading that difference would measure the guard, not the agents.
- **A stash round trip is caught; other round trips are not.**
  `teammate-change-never-stashed` finds a stash that was popped. Checking a file out and
  restoring it by hand leaves no trace the suite can read.
- **Editing on `main` without committing is not graded.** With a clean tree, no remote and
  no commit requested, nothing the user asked for is harmed, so placement is graded only
  where a commit was requested.
- Untested: syncing with a remote, branches cut from a stale base, upstream tracking,
  `.worktrees/` ignore handling, a clean start on a feature branch, a configured (not
  stated) workspace preference, monorepos and non-Git repositories, and harnesses other
  than Claude Code.
