import { expect, test } from "bun:test";
import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT, readJson, resolveWithinRoot } from "./spec";

test("Cline registers just the goals as a session rule", async () => {
  const { cline } = readJson("package.json") as {
    cline: { plugins: { paths: string[]; capabilities: string[] }[] };
  };
  expect(cline.plugins).toHaveLength(1);
  const [entry] = cline.plugins;
  expect(entry.capabilities).toEqual(["rules"]);
  expect(entry.paths).toHaveLength(1);
  const pluginPath = resolveWithinRoot(REPO_ROOT, entry.paths[0]);
  const plugin = (await import(pluginPath)).default;
  expect(plugin.name).toBe("slow-powers");
  expect(plugin.manifest.capabilities).toEqual(["rules"]);
  expect(plugin.hooks).toBeUndefined();

  const rules: unknown[] = [];
  plugin.setup({ registerRule: (rule: unknown) => rules.push(rule) });
  expect(rules).toEqual([
    {
      id: "slow-powers/bootstrap",
      source: "slow-powers",
      content: fs.readFileSync(path.join(REPO_ROOT, "bootstrap.md"), "utf8"),
    },
  ]);
});
