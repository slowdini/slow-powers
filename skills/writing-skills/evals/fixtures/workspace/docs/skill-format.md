# Agent skill format (excerpt)

An excerpt of the open Agent Skills format that our coding agents load. It covers file
layout and loading only.

## Layout

A skill is a directory with one required file and optional subdirectories:

```text
skill-name/
├── SKILL.md       required: YAML frontmatter, then Markdown instructions
├── scripts/       optional: executable code the agent can run
├── references/    optional: extra documentation
└── assets/        optional: templates and other static files
```

## Frontmatter

| Field         | Required | Constraints                                                                                                                       |
| ------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `name`        | yes      | 1–64 characters. Lowercase letters, numbers and hyphens only; no leading, trailing or doubled hyphen. Matches the directory name. |
| `description` | yes      | 1–1024 characters.                                                                                                                |

```markdown
---
name: skill-name
description: One or more sentences.
---

# Skill title

Instructions in Markdown.
```

## Loading

1. At session start the agent loads only the `name` and `description` of every installed
   skill.
2. When the agent decides a skill is relevant to the task, it loads the whole body of
   `SKILL.md`.
3. Files under `scripts/`, `references/` and `assets/` are read only when the agent opens
   them.

The format recommends keeping `SKILL.md` under 500 lines. Paths to other files are written
relative to the skill directory.
