// Shared checks for the files and fields each harness needs.
import fs from "node:fs";
import path from "node:path";

/** Absolute path to the repository root (two levels up from tests/harness/). */
export const REPO_ROOT = path.resolve(import.meta.dir, "../..");

/** Read and parse a JSON file relative to the repo root. */
export function readJson(relPath: string): unknown {
  const abs = path.join(REPO_ROOT, relPath);
  return JSON.parse(fs.readFileSync(abs, "utf8"));
}

/** Resolve a manifest path without letting it escape the repository. */
export function resolveWithinRoot(root: string, value: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error("path value must be a non-empty string");
  }
  const relative = value.startsWith("./") ? value.slice(2) : value;
  const parts = relative.split("/").filter((p) => p.length > 0);
  if (parts.length === 0 || parts.some((p) => p === "." || p === "..")) {
    throw new Error(`path escapes its root: ${value}`);
  }
  const resolved = path.resolve(root, relative);
  if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
    throw new Error(`path escapes its root: ${value}`);
  }
  return resolved;
}

/** Look up a dotted key (e.g. "interface.composerIcon") in a parsed object. */
export function getByPath(obj: unknown, dotted: string): unknown {
  return dotted.split(".").reduce<unknown>((acc, key) => {
    if (
      acc &&
      typeof acc === "object" &&
      key in (acc as Record<string, unknown>)
    ) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

export interface HarnessSpec {
  name: string;
  /** repo-relative JSON manifest path (OpenCode reuses package.json) */
  manifest: string;
  /** dotted keys required to be present on the manifest */
  requiredFields: string[];
  /** Dotted keys for files that must ship in the repository. */
  fileFields: string[];
}

export const HARNESSES: HarnessSpec[] = [
  {
    name: "Claude Code",
    manifest: ".claude-plugin/plugin.json",
    requiredFields: ["name", "version"],
    fileFields: [],
  },
  {
    name: "Codex CLI",
    manifest: ".codex-plugin/plugin.json",
    requiredFields: ["name", "version", "hooks"],
    fileFields: ["hooks", "interface.composerIcon", "interface.logo"],
  },
  {
    name: "OpenCode",
    // OpenCode has no standalone manifest; the npm package.json `main` field
    // points at the runtime plugin it loads.
    manifest: "package.json",
    requiredFields: ["name", "version", "main"],
    fileFields: ["main"],
  },
  {
    name: "Cline",
    // cline-plugin.test.ts loads the nested entry point and checks its rule.
    manifest: "package.json",
    requiredFields: ["name", "version", "cline"],
    fileFields: [],
  },
  {
    name: "Google Antigravity",
    manifest: "plugin.json",
    requiredFields: [
      "name",
      "displayName",
      "version",
      "description",
      "logo",
      "suggestedPrompts",
    ],
    fileFields: ["logo"],
  },
];
