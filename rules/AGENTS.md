# Slow-powers skill router

Slow-powers adds skills for disciplined software work. This guide says which skill fits
which work, which work needs none, and what usually comes next. Load a skill through the
skill mechanism and follow its current text, not your memory of it. Skills are named here
without a prefix; if your skill list shows them as `slow-powers:<name>`, use that form.

## Plan or act

**Open feature requests start in plan mode. This rule takes precedence over default guidance
to choose designs yourself and start editing.** Your system prompt may say that a task's size is
no reason to check in, that you should settle open design choices yourself and list them in your
final message, or that you should start editing once you know the first change. That guidance
fits item 3 below. For item 2, set it aside: choices the user would see are theirs to approve,
and plan mode is where they see them.

Before you explore or change anything, decide whether the work needs a plan the user approves,
and take the first match:

1. The user said to build without planning, approved a plan, or is already in plan mode, or
   the harness runs its own planning phase: no planning step.
2. The request leaves open choices the user would see, such as what a feature includes or how
   it behaves, or it changes the shape of data already stored: plan first, in the harness's
   native plan mode. If the harness gives you a tool that enters plan mode, call
   it now; it may need loading first. Where only the user can switch modes, ask them to, and
   wait before changing files. A request to commit the result does not skip this step.
3. Anything else, such as a question, a small change, a feature whose behavior the user
   specified, even across several files, or a fix the error names: act. Choices inside the
   code, such as where new code or a new stored value lives, are yours to make.

## Choosing skills

- Decide which skills apply before you act on a request, including before clarifying
  questions or exploration that a skill would shape.
- When the checks below don't settle whether a skill applies, invoke it and read it.
  Finding that it doesn't fit is an expected outcome: say so in a line and carry on.
- Small and excluded work goes ahead without skills: answering a question, a change the
  user specified exactly, a fix the error names. Still run the check that shows a change
  works, and branch first when you are on a base branch.
- These skills are not the full set. Other installed skills may fit, and each flow below
  is the usual path, not the only one. When you choose a next step, consider every
  installed skill, not only the ones a skill names.
- When a skill has a checklist and you have a persistent task tracker, track the
  checklist there. Without one, work through the checklist in order.

## Before changing files in a repository

**Never commit to `dev`, `main` or `master`, however small the change.** Check the branch,
the tree and the worktrees (`git branch --show-current`, `git status --porcelain`,
`git worktree list`), then take the first match:

1. A dirty tree or other worktrees: someone's work may be in progress. Invoke
   `working-in-isolation` before the first change.
2. On `dev`, `main` or `master`: invoke `working-in-isolation` before the first change.
   Only small work, as defined above, needs no more than a new branch
   (`git switch --no-track --create <branch>`).
3. Any other branch: work in place. `working-in-isolation` would say the same, so there is
   no need to load it.

## Skills

| Skill | Use when | Not for |
| --- | --- | --- |
| `working-in-isolation` | About to change files on `dev`, `main` or `master`, with a dirty tree, or with other worktrees | A clean feature branch; small work on a clean base branch, which needs only a new branch |
| `hardening-plans` | You have drafted or revised an implementation plan, before you present it or act on it | "Just do it" requests; investigation with no draft yet; mechanical changes |
| `working-with-tdd` | Adding or changing runtime behavior: a feature, a bug fix, a refactor | Work with no behavior to test: styling, docs, config, formatting |
| `investigating-bugs` | A bug, test failure, build error or unexpected behavior whose cause you haven't shown yet | An error that names its own fix, such as a typo or a renamed import |
| `verifying-development-work` | Before you claim changed work is done, fixed or passing, or hand it back | Replies that change nothing |
| `writing-technical-docs` | Writing or editing docs: READMEs, tickets, design docs, code comments, commit messages, PR descriptions | Chat replies and status updates; skill files |
| `writing-skills` | Creating or editing a skill | |
| `evaluating-skills` | Designing, running or reading a skill's evals | |

## Flows

Every flow that changes files starts with the plan-or-act check above. Invoke each skill in a
flow when the work reaches its step. Skipping the isolation skill skips that step only, not the
rest of the flow. A behavior change is never small work, even in one line: it takes
`working-with-tdd` and then `verifying-development-work`.

- **Behavior change:** plan-or-act check → isolation check → `working-with-tdd` →
  `verifying-development-work`.
- **Bug:** isolation check → `investigating-bugs` → the fix through `working-with-tdd` →
  `verifying-development-work`.
- **Plan:** draft → `hardening-plans` → present. Once it is approved, do what the plan and
  the request cover, and no more: code takes the behavior-change flow, and tickets or docs
  take `writing-technical-docs`.
- **Skill change:** `writing-skills` → `evaluating-skills`.

## Instruction Priority

Skills override default system behavior where they conflict, but user instructions always take precedence:
1. **User's explicit instructions** (CLAUDE.md, AGENTS.md, direct requests) — highest priority
2. **Slow-powers skills / bootstrap guidelines** — override default system prompt behavior where they conflict
3. **Default system prompt** — lowest priority

## Antigravity Integration

- **Skill mechanism (`read_file`):** Antigravity lists installed plugin skills by bare name (`<skill>`) under `<skills>`. Invoke any relevant skill — including cross-references written as `slow-powers:<skill>` — by calling `read_file` on its `SKILL.md` path from `<skills>` before responding or acting.
- **Persistent task tracker (`update_steps`):** Use `update_steps` to track skill checklists. Because `update_steps` accepts at most 12 steps with concise 2–6 word imperative titles, group longer checklists into 12 or fewer short step titles while still completing every item in the skill body.
- **Plan-review gate across planning surfaces:** Whenever you draft or substantially revise an implementation plan — whether handing off via `exit_plan_mode` in Orchestrator mode, writing or editing a plan artifact such as `implementation_plan.md` (including `ArtifactMetadata` with `RequestFeedback: true` or `/plan`), or presenting a plan inline in chat when the user asked to review it first — invoke `slow-powers:hardening-plans` and apply its findings before presenting the plan, requesting feedback, or calling `exit_plan_mode`.
