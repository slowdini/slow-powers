import { describe, expect, test } from "bun:test";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { VERSION_LOCKED_MANIFESTS } from "../../scripts/manifest-files";
import {
  getByPath,
  HARNESSES,
  type HookSpec,
  REPO_ROOT,
  readJson,
  resolveWithinRoot,
} from "./spec";

const PACKAGE_VERSION = (readJson("package.json") as { version: string })
  .version;

function localMarkdownTargets(markdownPath: string): string[] {
  const markdown = fs.readFileSync(markdownPath, "utf8");

  return [...markdown.matchAll(/\[[^\]]*]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g)]
    .map((match) => match[1])
    .filter((target): target is string => target !== undefined)
    .filter(
      (target) =>
        !target.startsWith("#") &&
        !target.startsWith("mailto:") &&
        !/^[a-z][a-z0-9+.-]*:\/\//i.test(target),
    )
    .map((target) => target.split(/[?#]/, 1)[0])
    .filter((target): target is string => target !== undefined);
}

describe("repository tooling", () => {
  test("Biome force-ignores eval-magic artifacts", () => {
    const config = readJson("biome.json") as {
      files?: { includes?: string[] };
    };

    expect(config.files?.includes).toContain("!!.eval-magic");
  });
});

test("the plugin suite references existing fixture and held-out files", () => {
  const evalsPath = path.join(REPO_ROOT, "evals/plugin/evals.json");
  const config = JSON.parse(fs.readFileSync(evalsPath, "utf8")) as {
    evals?: Array<{
      files?: string[];
      files_root?: string;
      id?: string;
      assertions?: Array<{ id?: string; setup_files?: string[] }>;
    }>;
  };
  const missing: string[] = [];

  for (const ev of config.evals ?? []) {
    const name = ev.id ?? "(unknown eval)";
    const filesRoot = path.join(path.dirname(evalsPath), ev.files_root ?? ".");
    for (const file of ev.files ?? []) {
      if (!fs.existsSync(path.join(filesRoot, file))) {
        missing.push(`${name}: ${file}`);
      }
    }
    // Held-out files resolve against the suite's directory, not files_root.
    for (const assertion of ev.assertions ?? []) {
      for (const file of assertion.setup_files ?? []) {
        if (!fs.existsSync(path.join(path.dirname(evalsPath), file))) {
          missing.push(`${name}/${assertion.id ?? "(unknown)"}: ${file}`);
        }
      }
    }
  }

  expect(missing).toEqual([]);
});

describe("session instructions", () => {
  test("the plugin exposes no skills", () => {
    expect(fs.existsSync(path.join(REPO_ROOT, "skills"))).toBe(false);
    expect(
      getByPath(readJson(".codex-plugin/plugin.json"), "skills"),
    ).toBeUndefined();
  });

  test("Claude Code and Codex share only the session-start hook", () => {
    const { hooks } = readJson("hooks/hooks.json") as { hooks: object };
    expect(Object.keys(hooks)).toEqual(["SessionStart"]);
    expect(getByPath(readJson(".codex-plugin/plugin.json"), "hooks")).toEqual([
      "./hooks/hooks.json",
    ]);
  });
});

describe("Cline plugin manifest (package.json cline field)", () => {
  test("cline.plugins declares resolvable entry files with only the rules capability", () => {
    const manifest = readJson("package.json") as {
      cline?: { plugins?: { paths?: unknown; capabilities?: unknown }[] };
    };
    const plugins = manifest.cline?.plugins ?? [];
    expect(plugins.length).toBeGreaterThan(0);
    for (const plugin of plugins) {
      expect(Array.isArray(plugin.paths)).toBe(true);
      for (const entry of plugin.paths as string[]) {
        expect(typeof entry).toBe("string");
        const resolved = resolveWithinRoot(REPO_ROOT, entry);
        expect(fs.existsSync(resolved)).toBe(true);
        expect(fs.statSync(resolved).isFile()).toBe(true);
      }
      expect(plugin.capabilities).toEqual(["rules"]);
    }
  });
});

describe("Antigravity plugin layout", () => {
  const ALLOWED_PLUGIN_FIELDS = new Set([
    "name",
    "displayName",
    "version",
    "description",
    "logo",
    "suggestedPrompts",
    "author",
    "homepage",
    "repository",
    "disabled",
  ]);

  test("plugin.json uses only documented top-level fields and valid author/prompts", () => {
    const manifest = readJson("plugin.json") as Record<string, unknown>;
    const unknownFields = Object.keys(manifest).filter(
      (key) => !ALLOWED_PLUGIN_FIELDS.has(key),
    );
    expect(unknownFields).toEqual([]);

    const author = manifest.author;
    if (author !== undefined && typeof author === "object" && author !== null) {
      const authorObj = author as Record<string, unknown>;
      expect(typeof authorObj.name).toBe("string");
      expect(
        Object.keys(authorObj).every((k) => k === "name" || k === "url"),
      ).toBe(true);
      if (authorObj.url !== undefined) {
        expect(String(authorObj.url).startsWith("https://")).toBe(true);
      }
    }

    const prompts = manifest.suggestedPrompts;
    expect(Array.isArray(prompts)).toBe(true);
    const promptList = prompts as unknown[];
    expect(promptList.length).toBeGreaterThanOrEqual(1);
    expect(promptList.length).toBeLessThanOrEqual(3);
    for (const prompt of promptList) {
      expect(typeof prompt).toBe("string");
      expect((prompt as string).trim().length).toBeGreaterThan(0);
    }
  });

  test("Antigravity loads its rule without any hooks", () => {
    expect(fs.existsSync(path.join(REPO_ROOT, "hooks.json"))).toBe(false);
  });

  test("rules/AGENTS.md equals bootstrap.md and satisfies Antigravity constraints", () => {
    const bootstrap = fs.readFileSync(
      path.join(REPO_ROOT, "bootstrap.md"),
      "utf8",
    );
    const rulesPath = path.join(REPO_ROOT, "rules/AGENTS.md");
    expect(fs.existsSync(rulesPath)).toBe(true);

    const agyRules = fs.readFileSync(rulesPath, "utf8");
    expect(agyRules).toBe(bootstrap);
    expect(Buffer.byteLength(agyRules, "utf8")).toBeLessThan(24_000);

    const missing = localMarkdownTargets(rulesPath)
      .map((target) => path.resolve(path.dirname(rulesPath), target))
      .filter((target) => !fs.existsSync(target))
      .map((target) => path.relative(REPO_ROOT, target));
    expect(missing).toEqual([]);
  });
});

describe("version lockstep", () => {
  test.each([...VERSION_LOCKED_MANIFESTS])(
    "%s version matches package.json (%s)",
    (relPath) => {
      const manifest = readJson(relPath) as {
        version?: string;
        plugins?: { version?: string }[];
      };
      if (manifest.version !== undefined) {
        expect(manifest.version).toBe(PACKAGE_VERSION);
      }
      for (const plugin of manifest.plugins ?? []) {
        if (plugin.version !== undefined) {
          expect(plugin.version).toBe(PACKAGE_VERSION);
        }
      }
    },
  );
});

describe.each(HARNESSES)("$name harness", (harness) => {
  test("manifest is valid JSON with required fields", () => {
    const manifest = readJson(harness.manifest);
    for (const field of harness.requiredFields) {
      expect(getByPath(manifest, field)).toBeDefined();
    }
  });

  if (harness.pathFields.length > 0) {
    test.each(harness.pathFields)(
      "declared path $field resolves to an existing $kind within the repo",
      ({ field, kind }) => {
        const manifest = readJson(harness.manifest);
        const value = getByPath(manifest, field);
        const values = Array.isArray(value) ? value : [value];
        expect(values.length).toBeGreaterThan(0);
        for (const item of values) {
          expect(typeof item).toBe("string");
          const resolved = resolveWithinRoot(REPO_ROOT, item as string);
          expect(fs.existsSync(resolved)).toBe(true);
          const stat = fs.statSync(resolved);
          expect(kind === "dir" ? stat.isDirectory() : stat.isFile()).toBe(
            true,
          );
        }
      },
    );
  }

  if (harness.hooks) {
    test("SessionStart prints exactly bootstrap.md", () => {
      assertHookWiring(harness.hooks as HookSpec);
    });
  }
});

function assertHookWiring(hooks: HookSpec): void {
  const manifest = readJson(hooks.path) as {
    hooks?: {
      SessionStart?: { matcher?: string; hooks?: { command?: string }[] }[];
    };
  };

  const groups = manifest.hooks?.SessionStart;
  expect(Array.isArray(groups) && groups.length > 0).toBe(true);
  const matcher = (groups as NonNullable<typeof groups>)[0].matcher ?? "";
  for (const event of ["startup", "resume", "clear", "compact"]) {
    expect(matcher.split("|")).toContain(event);
  }
  const command = (groups as NonNullable<typeof groups>)[0].hooks?.[0]?.command;

  if (!command) throw new Error("Missing SessionStart command");
  const output = execSync(command, {
    cwd: import.meta.dir,
    env: { ...process.env, CLAUDE_PLUGIN_ROOT: REPO_ROOT },
  });
  expect(output).toEqual(fs.readFileSync(path.join(REPO_ROOT, "bootstrap.md")));
}
