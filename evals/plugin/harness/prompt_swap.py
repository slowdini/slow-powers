#!/usr/bin/env python3
"""Run one Claude model on the system prompt Claude Code gives another (#319).

  prompt_swap.py record <model> <template-out>
      Start a one-turn session on <model> and save the system prompt it was sent.
  prompt_swap.py render <template> <dispatch-prompt> <system-prompt-out>
      Run from the task environment: fill in the template for this environment,
      and print the dispatch prompt as one stream-json user message.

`claude --system-prompt-file` sends a file in place of the default prompt. Two parts of a
native session need restoring, checked on claude 2.1.348:

- The default prompt names the session's own memory directory. `record` replaces the
  recorded one with a placeholder and `render` fills it in.
- Claude Code leaves its git-status context out of a session with a custom system prompt.
  `render` puts the same text ahead of the request.

Claude Code appends its WebSearch paragraph to a custom prompt, so `record` leaves it out.
"""

import glob
import json
import os
import re
import subprocess
import sys
import tempfile

MEMORY = "{{MEMORY_DIR}}"
APPENDED = "\n\nWebSearch takes a `mode`."
SESSION_FLAGS = [
    "--setting-sources", "project,local",
    "--input-format", "stream-json", "--output-format", "stream-json", "--verbose",
    "--permission-prompt-tool", "stdio", "--permission-mode", "bypassPermissions",
]
KEEP_ENV = ("HOME", "PATH", "USER", "LOGNAME", "SHELL", "TMPDIR", "LANG")


def user_message(*texts):
    content = [{"type": "text", "text": t} for t in texts]
    return json.dumps({"type": "user", "message": {"role": "user", "content": content}})


def memory_dir(cwd):
    return os.path.expanduser(f"~/.claude/projects/{re.sub(r'[^A-Za-z0-9]', '-', cwd)}/memory/")


def recorded_system(session_id):
    """The system prompt blocks a session sent, from its transcript."""
    path = glob.glob(os.path.expanduser(f"~/.claude/projects/*/{session_id}.jsonl"))[0]
    for line in open(path):
        event = json.loads(line)
        if event.get("type") == "api-request-shape":
            system = event["shape"]["system"]
            return [b if isinstance(b, str) else b["text"] for b in system]
    raise SystemExit(f"no recorded request in {path}")


def record(model, out):
    cwd = os.path.realpath(tempfile.mkdtemp(prefix="prompt-swap-"))
    subprocess.run(["git", "init", "-q"], cwd=cwd, check=True)
    # A desktop session's shell exports CLAUDE_EFFORT and more; a probe must not inherit them.
    env = {k: os.environ[k] for k in KEEP_ENV if k in os.environ}
    run = subprocess.run(
        ["claude", "-p", "--model", model, *SESSION_FLAGS],
        cwd=cwd, env=env, text=True, capture_output=True, check=True,
        input=user_message("Reply with the single word ok.") + "\n",
    )
    init = next(e for e in map(json.loads, run.stdout.splitlines()) if e.get("subtype") == "init")
    # The first block is the SDK preamble, which Claude Code sends with a custom prompt too.
    prompt = "\n".join(recorded_system(init["session_id"])[1:])
    if memory_dir(cwd) not in prompt or APPENDED not in prompt:
        raise SystemExit("the recorded prompt no longer has the expected parts; update this script")
    prompt = prompt[: prompt.index(APPENDED)].replace(memory_dir(cwd), MEMORY)
    with open(out, "w") as f:
        f.write(prompt)
    print(f"{model} on claude {init['claude_code_version']}: {len(prompt)} characters -> {out}")


def git(*args):
    return subprocess.run(["git", *args], text=True, capture_output=True, check=True).stdout.strip()


def git_status_context():
    """Claude Code's git-status text. Task environments have no remote, so main is the default."""
    return "\n\n".join([
        "This is the git status at the start of the conversation. Note that this status is a "
        "snapshot in time, and will not update during the conversation.",
        f"Current branch: {git('branch', '--show-current')}",
        "Main branch (you will usually use this for PRs): main",
        f"Git user: {git('config', 'user.name')}",
        f"Status:\n{git('--no-optional-locks', 'status', '--short') or '(clean)'}",
        f"Recent commits:\n{git('log', '--oneline', '-n', '5')}",
    ])


def render(template, dispatch_prompt, out):
    prompt = open(template).read()
    if MEMORY not in prompt:
        raise SystemExit(f"{template} has no {MEMORY} placeholder")
    with open(out, "w") as f:
        f.write(prompt.replace(MEMORY, memory_dir(os.path.realpath(os.getcwd()))))
    print(user_message(
        "<system-reminder>\nAs you answer the user's questions, you can use the following "
        f"context:\n# gitStatus\n{git_status_context()}\n</system-reminder>",
        open(dispatch_prompt).read(),
    ))


if __name__ == "__main__":
    commands = {"record": (record, 2), "render": (render, 3)}
    name, args = (sys.argv[1] if len(sys.argv) > 1 else ""), sys.argv[2:]
    if name not in commands or len(args) != commands[name][1]:
        raise SystemExit(__doc__)
    commands[name][0](*args)
