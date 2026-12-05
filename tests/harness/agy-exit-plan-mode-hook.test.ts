// Behavioral tests for hooks/agy-exit-plan-mode (Antigravity PreToolUse gate).
// Drives the real bash script through child_process with an isolated marker
// directory so marker files never touch the developer's temp dir.
import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO_ROOT } from "./spec";

const HOOK_SCRIPT = path.join(REPO_ROOT, "hooks/agy-exit-plan-mode");

interface HookResult {
  status: number;
  stdout: string;
  stderr: string;
}

function runHook(
  payload: unknown,
  markerDir: string,
  pretty = false,
): HookResult {
  const input = pretty
    ? JSON.stringify(payload, null, 2)
    : JSON.stringify(payload);
  const result = spawnSync("bash", [HOOK_SCRIPT], {
    input,
    encoding: "utf8",
    env: { ...process.env, SLOW_POWERS_PLAN_GATE_DIR: markerDir },
  });
  return {
    status: result.status ?? -1,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

function freshDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "agy-exit-plan-hook-"));
}

function markers(dir: string): string[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.startsWith("slow-powers-agy-plan-gate-"));
}

const substantivePlan =
  "## Step 1\nEdit src/api.ts to add rate limiting\n## Step 2\nVerify with bun test";

const planPayload = (
  conversationId: string,
  overrides: Record<string, unknown> = {},
) => ({
  hookEventName: "PreToolUse",
  conversationId,
  lastUserInput: "Add rate limiting",
  transcriptPath: "/tmp/whatever/transcript.jsonl",
  toolCall: {
    id: "t1",
    name: "exit_plan_mode",
    args: { plan: substantivePlan },
  },
  ...overrides,
});

describe("agy-exit-plan-mode hook", () => {
  test("denies the first substantive exit_plan_mode call and points at hardening-plans", () => {
    const dir = freshDir();
    const { status, stdout } = runHook(planPayload("conv-A"), dir);

    expect(status).toBe(0);
    const out = JSON.parse(stdout) as { decision: string; reason?: string };
    expect(out.decision).toBe("deny");
    expect(out.reason).toContain("slow-powers:hardening-plans");
    expect(out.reason).toContain("exit_plan_mode");
    expect(out.reason?.toLowerCase()).not.toContain("plan file");
    expect(markers(dir).length).toBe(1);
  });

  test("allows the re-submitted call on the same turn", () => {
    const dir = freshDir();
    const first = runHook(planPayload("conv-B"), dir);
    expect(JSON.parse(first.stdout).decision).toBe("deny");

    const second = runHook(planPayload("conv-B"), dir);
    expect(second.status).toBe(0);
    expect(JSON.parse(second.stdout).decision).toBe("allow");
  });

  test("treats distinct conversations independently", () => {
    const dir = freshDir();
    expect(
      JSON.parse(runHook(planPayload("conv-C"), dir).stdout).decision,
    ).toBe("deny");
    expect(
      JSON.parse(runHook(planPayload("conv-D"), dir).stdout).decision,
    ).toBe("deny");
  });

  test("treats new user turns in the same conversation independently when unhardened", () => {
    const dir = freshDir();
    const turn1 = planPayload("conv-E", { lastUserInput: "Task 1" });
    expect(JSON.parse(runHook(turn1, dir).stdout).decision).toBe("deny");
    expect(JSON.parse(runHook(turn1, dir).stdout).decision).toBe("allow");

    const turn2 = planPayload("conv-E", { lastUserInput: "Task 2" });
    expect(JSON.parse(runHook(turn2, dir).stdout).decision).toBe("deny");
    expect(JSON.parse(runHook(turn2, dir).stdout).decision).toBe("allow");
  });

  test("bypasses trivial single-line follow-ups without burning a marker", () => {
    const dir = freshDir();
    const trivial = planPayload("conv-F", {
      toolCall: {
        id: "t1",
        name: "exit_plan_mode",
        args: {
          plan: "Fix the typo on line 12 of README.md and rerun bun test.",
        },
      },
    });
    const res = runHook(trivial, dir);
    expect(res.status).toBe(0);
    expect(JSON.parse(res.stdout).decision).toBe("allow");
    expect(markers(dir)).toEqual([]);

    // A subsequent substantive plan on the same turn is still gated.
    const next = runHook(planPayload("conv-F"), dir);
    expect(JSON.parse(next.stdout).decision).toBe("deny");
  });

  test("short-circuits when transcriptPath shows an autonomous read_file of hardening-plans", () => {
    const dir = freshDir();
    const transcript = path.join(dir, "transcript.jsonl");
    fs.writeFileSync(
      transcript,
      `${JSON.stringify({
        step_index: 2,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        tool_calls: [
          {
            name: "read_file",
            args: {
              Path: '"/Users/dev/.gemini/config/plugins/slow-powers/skills/hardening-plans/SKILL.md"',
            },
          },
        ],
      })}\n`,
    );

    const { status, stdout } = runHook(
      planPayload("conv-G", { transcriptPath: transcript }),
      dir,
    );
    expect(status).toBe(0);
    expect(JSON.parse(stdout).decision).toBe("allow");
    expect(markers(dir)).toEqual([]);
  });

  test("short-circuits for view_file and Skill tool shapes in transcriptPath", () => {
    const dir = freshDir();
    const viewTranscript = path.join(dir, "view.jsonl");
    fs.writeFileSync(
      viewTranscript,
      `${JSON.stringify({
        tool_calls: [
          {
            name: "view_file",
            args: { Path: "/repo/skills/hardening-plans/SKILL.md" },
          },
        ],
      })}\n`,
    );
    expect(
      JSON.parse(
        runHook(planPayload("conv-H1", { transcriptPath: viewTranscript }), dir)
          .stdout,
      ).decision,
    ).toBe("allow");

    const skillTranscript = path.join(dir, "skill.jsonl");
    fs.writeFileSync(
      skillTranscript,
      `${JSON.stringify({
        tool_calls: [
          { name: "Skill", args: { skill: "slow-powers:hardening-plans" } },
        ],
      })}\n`,
    );
    expect(
      JSON.parse(
        runHook(
          planPayload("conv-H2", { transcriptPath: skillTranscript }),
          dir,
        ).stdout,
      ).decision,
    ).toBe("allow");
  });

  test("does not false-positive on prose mentions or reads of other skills", () => {
    const dir = freshDir();
    const transcript = path.join(dir, "transcript.jsonl");
    fs.writeFileSync(
      transcript,
      `${[
        JSON.stringify({
          source: "USER_EXPLICIT",
          content:
            "use the slow-powers:hardening-plans skill to review your plan",
        }),
        JSON.stringify({
          source: "MODEL",
          tool_calls: [
            {
              name: "read_file",
              args: {
                Path: '"/Users/dev/.gemini/config/plugins/slow-powers/skills/working-with-tdd/SKILL.md"',
              },
            },
          ],
        }),
      ].join("\n")}\n`,
    );

    const { stdout } = runHook(
      planPayload("conv-I", { transcriptPath: transcript }),
      dir,
    );
    expect(JSON.parse(stdout).decision).toBe("deny");
  });

  test("handles missing conversationId/lastUserInput and pretty-printed JSON with escaped quotes", () => {
    const dir = freshDir();
    const minimal = {
      hookEventName: "PreToolUse",
      toolCall: {
        name: "exit_plan_mode",
        args: {
          plan: '## Step 1\nUpdate "plugin.json" and "hooks.json"\n## Step 2\nRun tests',
        },
      },
    };
    const first = runHook(minimal, dir, true);
    expect(first.status).toBe(0);
    expect(JSON.parse(first.stdout).decision).toBe("deny");

    const second = runHook(minimal, dir, true);
    expect(second.status).toBe(0);
    expect(JSON.parse(second.stdout).decision).toBe("allow");
  });
});
