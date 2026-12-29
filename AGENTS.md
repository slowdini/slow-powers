# Slow-powers

Slow-powers gives coding agents a short list of working goals at session start.
The same text goes to all five harnesses.

## What lives here

- `bootstrap.md` is the source of the goals.
- `.claude-plugin/`, `.codex-plugin/`, and `.agents/plugins/` hold the Claude Code
  and Codex manifests. Both harnesses use `hooks/hooks.json` to print the goals.
- `plugin.json` and `rules/AGENTS.md` deliver the Antigravity plugin.
- `opencode/` adds the goals to the first user message. `cline/` registers a rule
  for the CLI, SDK, and Kanban. Both ship in `@slowdini/slow-powers-opencode`.
- `tests/` checks the integrations. `evals/plugin/` holds the regression suite.
  See [the suite notes](evals/plugin/NOTES.md) for its status and restart procedure.
- `.clinerules/` holds the shared Cline Memory Bank rule. Each developer keeps
  their own ignored `memory-bank/` directory.

## Editing the right files

- Edit repository instructions in this root `AGENTS.md`. `CLAUDE.md` is a symlink.
- Edit the working goals in `bootstrap.md`, then run `cp bootstrap.md rules/AGENTS.md`.
  Antigravity needs an exact copy. Keep the README summary in sync.
- Read and edit only this repository's source files. Never read or edit the
  installed Slow-powers plugin. Its version can differ from the checkout.

## Pull request requirements

- When changing a goal, explain what prompted the change and show evaluation
  results or evidence from real sessions in the pull request. Distinguish an
  exploratory observation from a measured comparison.
- Keep the goals usable across harnesses. Describe actions the agent can take
  without naming a tool that only one harness provides.
- Test changes in at least one harness and name it in the pull request. Test
  each harness whose integration you change. Report checks you could not run.
- To check delivery, start a fresh session in plan mode. Ask the agent to
  quote the first goal and present a small plan. Check the quote against
  `bootstrap.md` and confirm the plan reaches the user without a plugin block.

## Local development

```bash
bun install   # also activates git hooks via the `prepare` script
bun test
bun run check:ci
bun run typecheck
```

`bun install` runs the `prepare` script, which installs the git hooks
(pre-commit runs typecheck + lint-staged; pre-push runs the test suite).

`bun scripts/bump-version.ts <version>` updates every manifest in lockstep.

For a local Cline check, run `cline plugin install ./ --cwd <scratch-dir>`.
Start a session in that directory and uninstall the workspace plugin afterward.

Run `agy plugin validate ./` at the repository root to validate Antigravity.
Expect one rule and no hooks. The validator warns that it ignores this
repository's root `AGENTS.md` and the shared `hooks/hooks.json`. For live
testing, put the plugin under `.agents/plugins/slow-powers/` in a scratch
workspace to keep the global installation intact.
