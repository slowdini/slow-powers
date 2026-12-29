import { expect, test } from "bun:test";
import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "./spec";

const pluginPath = path.join(REPO_ROOT, "cline/plugins/slow-powers.js");
const plugin = (await import(pluginPath)).default;

test("Cline registers just the goals as a session rule", () => {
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
