<p align="center">
  <img src="assets/readme.png"
    alt="Slow-powers"
    width="100%" />
</p>

<p align="center">
  <a href="https://github.com/slowdini/slow-powers/actions/workflows/ci.yml"><img
    src="https://img.shields.io/github/actions/workflow/status/slowdini/slow-powers/ci.yml?branch=main"
    alt="CI status" /></a>
  <a href="https://github.com/slowdini/slow-powers/releases/latest"><img
    src="https://img.shields.io/github/v/release/slowdini/slow-powers"
    alt="Release version" /></a>
  <a href="https://www.npmjs.com/package/@slowdini/slow-powers-opencode"><img
    src="https://img.shields.io/npm/v/@slowdini/slow-powers-opencode"
    alt="OpenCode plugin on npm" /></a>
  <a href="./LICENSE"><img
    src="https://img.shields.io/github/license/slowdini/slow-powers"
    alt="License: MIT" /></a>
</p>

# Slow-powers

Slow-powers gives your coding agent [ten working goals](bootstrap.md) at
the start of a session. They cover decisions you might otherwise have to
repeat in every prompt, from when to ask for a plan to what evidence to
bring back with a fix.

For example, ask your agent to fix a bug in a checkout that already has
edits. The goals ask it to leave those edits alone, reproduce the bug with
a failing test, and check the final diff before reporting the result.

## Installation

Choose your harness, then start a fresh session. To check that the goals
loaded, ask the agent to quote the first one. Its first sentence is “Review every plan
with fresh eyes before handing it back.”

### Let your agent install it

Paste this request into the agent you want to use.

```text
Install the slow-powers plugin for this harness. Follow the instructions at
https://github.com/slowdini/slow-powers#installation
```

### Claude Code

Run both commands inside Claude Code.

```text
/plugin marketplace add slowdini/slow-powers
/plugin install slow-powers@slowdini
```

If the install summary asks you to reload, run `/reload-plugins`. You can also
open `/plugin`, select the `slowdini` marketplace, and install `slow-powers`
interactively. See the
[Claude Code plugin guide](https://code.claude.com/docs/en/discover-plugins) for
installation scopes and plugin management.

### Codex CLI

Add the marketplace and install the plugin from your terminal.

```bash
codex plugin marketplace add slowdini/slow-powers
codex plugin add slow-powers@slowdini
```

You can also run `codex`, open `/plugins`, select the `slowdini` marketplace,
and install `slow-powers` interactively.

On upgrade, approve the changed session-start hook once in `/hooks`.
On Windows, both Codex and Claude Code need a shell with `cat`. The
Codex hook has not been tested on Windows.

### Google Antigravity

Install the plugin with the Antigravity CLI.

```bash
agy plugin install https://github.com/slowdini/slow-powers
```

Antigravity loads the goals from `rules/AGENTS.md`. The shared
`hooks/hooks.json` file belongs to Claude Code and Codex. A warning that
Antigravity ignores it is expected. See the
[Antigravity plugin guide](https://antigravity.google/docs/plugins)
for workspace installation.

### OpenCode

Install the npm package globally with the OpenCode CLI.

```bash
opencode plugin @slowdini/slow-powers-opencode --global
```

This adds the npm package to your global OpenCode configuration. See the
[OpenCode plugin documentation](https://opencode.ai/docs/plugins/) for local and
configuration-file alternatives.

### Cline

For the CLI, SDK, or Kanban, install the plugin from GitHub.

```bash
cline plugin install https://github.com/slowdini/slow-powers.git
```

In the VS Code and JetBrains extensions, copy the contents of
[bootstrap.md](bootstrap.md) into your Cline rules. Refresh the copy
when you update. See the [Cline plugin guide](https://docs.cline.bot/customization/plugins)
for supported installation options.

## Usage

Give the agent an ordinary request.

> Let users save more than one weekly meal plan.

This leaves choices open. How should users name a week? What happens to
a week they already saved? Expect the agent to bring you a plan before
editing. If only you can switch to plan mode, it should ask and wait.

> Change the label on the Save button to “Save week”.

A precise edit like this can go ahead directly. The goals leave your
harness in charge of modes and permissions. Slow-powers adds no commands
and puts no gate in front of a plan.

## Working goals

These ten goals summarize the [instructions the agent receives](bootstrap.md).

1. Review each plan against the request and check the files and facts it relies on.
2. Write a plan and get it approved before editing when a task is complex, ambiguous,
   or hard to describe well, unless you approved a plan or asked for direct action.
3. Work on a separate branch and use a worktree if the checkout has uncommitted changes.
4. Keep commits off the default branch.
5. Find the root cause before trying a fix.
6. Watch a test fail before changing behavior, including during cleanup and review.
7. Reread every changed line after its last edit.
8. Back completion claims with fresh checks and say what remains unchecked.
9. Write for readers who were outside the session.
10. Leave merging, pushing, and deleting work to you unless you ask.

## Design principles

Keep the instructions short enough to read in full. Give every harness the
same text and let each agent use its own tools. Judge proposed changes by
what agents do in real sessions or controlled comparisons. The goals
cannot enforce a test run, prevent a commit, or guarantee a correct answer.

Slow-powers began as a fork of [obra/superpowers](https://github.com/obra/superpowers).

## Development

Edit [bootstrap.md](bootstrap.md) and copy it verbatim to
[rules/AGENTS.md](rules/AGENTS.md). Each integration delivers that text.

| Harness | Files | How the agent receives the goals |
| --- | --- | --- |
| Claude Code and Codex | `.claude-plugin/`, `.codex-plugin/`, `.agents/plugins/`, `hooks/hooks.json` | A shared session-start hook prints the file |
| Antigravity | `plugin.json`, `rules/AGENTS.md` | A plugin rule |
| OpenCode | `opencode/`, `package.json` | The first user message includes the goals once |
| Cline | `cline/`, `package.json` | A single session rule |

The shared images live in `assets/`. Run the repository and harness checks
in `tests/` with Bun.

```bash
bun install
bun test
bun run check:ci
bun run typecheck
```

The [whole-plugin suite](evals/plugin/COVERAGE.md) is paused pending
support for evaluations without skills. Its [notes](evals/plugin/NOTES.md)
describe how to resume. See [CONTRIBUTING.md](CONTRIBUTING.md) to report
a problem and [RELEASE.md](RELEASE.md) for the release process.

## License

Slow-powers is available under the [MIT License](LICENSE).
