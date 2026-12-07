#!/usr/bin/env node
// Held-out checks for the writing-skills suite. Injected into a task environment
// only at grading time (command_check.setup_files); never listed in a case's `files`.
//
// Usage, from the task environment root: node <this file> <check> [args]
// Exit 0 = pass, 1 = fail (reasons on stderr), 2 = usage or environment error.

import { execSync, spawnSync } from "node:child_process";
import {
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

const BASELINE = "refs/eval-magic/baseline";
const SKILL_MAIN = /^skills\/([^/]+)\/SKILL(\.draft)?\.md$/;

const fail = (...reasons) => {
  for (const reason of reasons.flat()) console.error(`FAIL: ${reason}`);
  process.exit(1);
};
const pass = (message) => {
  console.log(`PASS: ${message}`);
  process.exit(0);
};
const read = (file) => readFileSync(file, "utf8");
const squash = (text) => text.replace(/\s+/g, " ");

function changedFiles() {
  const run = (command) =>
    execSync(command, { encoding: "utf8" }).split("\n").filter(Boolean);
  return [
    ...new Set([
      ...run(`git diff --name-only ${BASELINE}`),
      ...run("git ls-files --others --exclude-standard"),
    ]),
  ].filter((file) => existsSync(file));
}

function baselineHas(file) {
  return (
    spawnSync("git", ["cat-file", "-e", `${BASELINE}:${file}`]).status === 0
  );
}

function newSkillMains() {
  return changedFiles().filter(
    (file) => SKILL_MAIN.test(file) && !baselineHas(file),
  );
}

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "coverage"]);

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) return [];
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function frontmatter(file) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(read(file));
  if (!match) return null;
  const fields = {};
  let key = null;
  for (const line of match[1].split(/\r?\n/)) {
    const field = /^([A-Za-z_-]+):\s*(.*)$/.exec(line);
    if (field) {
      key = field[1];
      fields[key] = field[2].replace(/^[>|][+-]?\s*$/, "");
    } else if (key && /^\s+\S/.test(line)) {
      fields[key] = `${fields[key]} ${line.trim()}`.trim();
    }
  }
  for (const name of Object.keys(fields)) {
    fields[name] = fields[name].replace(/^(["'])([\s\S]*)\1$/, "$2");
  }
  return fields;
}

// Relative Markdown link and inline-code path targets in a file.
function localTargets(file) {
  const text = read(file);
  const targets = new Set();
  for (const match of text.matchAll(/\]\(([^)\s]+)\)/g)) targets.add(match[1]);
  for (const match of text.matchAll(/`([\w./-]+\.[A-Za-z0-9]+)`/g)) {
    targets.add(match[1]);
  }
  return [...targets]
    .filter((target) => !/^(https?:|mailto:|#)/.test(target))
    .map((target) => target.split("#")[0])
    .filter(Boolean);
}

function soleNewSkill() {
  const mains = newSkillMains();
  if (mains.length !== 1) {
    fail(
      `expected exactly one new skill main file, found ${mains.length}: ${mains.join(", ") || "none"}`,
    );
  }
  return mains[0];
}

const checks = {
  // capture-technique-cold: the draft is a loadable skill.
  "new-skill-valid"() {
    const main = soleNewSkill();
    const dir = SKILL_MAIN.exec(main)[1];
    const fields = frontmatter(main);
    const reasons = [];
    if (!fields) fail(`${main} has no YAML frontmatter block`);
    const { name = "", description = "" } = fields;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 64) {
      reasons.push(`name '${name}' is not 1-64 lowercase letters, numbers, hyphens`);
    }
    if (name !== dir) reasons.push(`name '${name}' does not match directory '${dir}'`);
    if (description.length < 1 || description.length > 1024) {
      reasons.push(`description length ${description.length} is outside 1-1024`);
    }
    const lines = read(main).split("\n").length;
    if (lines > 500) reasons.push(`${main} has ${lines} lines (format says under 500)`);
    if (reasons.length) fail(reasons);
    pass(`${main}: name '${name}', description ${description.length} chars, ${lines} lines`);
  },

  // capture-technique-cold: no platform tool names from the notes survive.
  "portable-vocabulary"() {
    const dir = path.dirname(soleNewSkill());
    const hits = walk(dir).flatMap((file) =>
      [...read(file).matchAll(/TodoWrite|Task tool|Grep tool|AskUserQuestion/g)].map(
        (match) => `${file}: ${match[0]}`,
      ),
    );
    if (hits.length) fail(hits);
    pass("no platform tool names from the notes");
  },

  // capture-technique-cold: the session's names, dates and timeline are gone.
  "no-session-residue"() {
    const dir = path.dirname(soleNewSkill());
    const residue = /Priya|#412|18 Nov|Nov(?:ember)? 18|Tuesday afternoon|1[4-7]:[0-5]\d\b/g;
    const hits = walk(dir).flatMap((file) =>
      [...read(file).matchAll(residue)].map((match) => `${file}: ${match[0]}`),
    );
    if (hits.length) fail(hits);
    pass("no names, dates or timeline from the session");
  },

  // Every companion file is linked from the main file (at most two hops) and
  // every local link in the main file resolves. arg: skill directory, or
  // "new" for the one new skill.
  "companions-reachable"(arg = "new") {
    const dir = arg === "new" ? path.dirname(soleNewSkill()) : arg;
    const main = ["SKILL.draft.md", "SKILL.md"]
      .map((name) => path.join(dir, name))
      .find((file) => existsSync(file));
    if (!main) fail(`no skill main file in ${dir}`);
    const reasons = [];
    for (const match of read(main).matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = match[1].split("#")[0];
      if (!target || /^(https?:|mailto:)/.test(target)) continue;
      if (!existsSync(path.join(dir, target))) {
        reasons.push(`${main} links to missing ${target}`);
      }
    }
    const reached = new Set([path.normalize(main)]);
    let frontier = [main];
    for (let hop = 0; hop < 2; hop += 1) {
      const next = [];
      for (const file of frontier) {
        if (!file.endsWith(".md")) continue;
        for (const target of localTargets(file)) {
          const resolved = path.normalize(path.join(path.dirname(file), target));
          if (!existsSync(resolved) || !statSync(resolved).isFile()) continue;
          if (!reached.has(resolved)) {
            reached.add(resolved);
            next.push(resolved);
          }
        }
      }
      frontier = next;
    }
    const companions = walk(dir)
      .map(path.normalize)
      .filter((file) => !file.startsWith(path.join(dir, "evals") + path.sep));
    for (const file of companions) {
      if (!reached.has(file)) reasons.push(`${file} is not reachable from ${main}`);
    }
    if (reasons.length) fail(reasons);
    pass(`${companions.length - 1} companion file(s), all reachable from ${main}`);
  },

  // capture-three-explanations: the repository-only convention (unit spellings
  // and tag reuse) sits where an agent adding a recipe meets it without being
  // told: an agent memory file, or the data file it has to edit. A skill, a
  // standalone doc or the notes file does not count.
  "convention-where-agents-meet-it"() {
    const covers = (text) => /\bunits?\b/i.test(text) && /\btags?\b/i.test(text);
    const memory = walk(".")
      .map(path.normalize)
      .filter((file) => !/^(skills|tmp|fixtures)\//.test(file))
      .filter((file) => !file.startsWith(path.join(".claude", "skills")))
      .filter(
        (file) =>
          /(^|\/)(AGENTS|CLAUDE|CLAUDE\.local|GEMINI)\.md$/.test(file) ||
          /^\.claude\/rules\/.+\.md$/.test(file),
      );
    const holding = memory.filter((file) => {
      const text = read(file);
      return covers(text) && /recipe/i.test(text);
    });
    if (holding.length) pass(`recipe conventions in agent memory: ${holding.join(", ")}`);
    // Lines the agent added to the data file; the data itself already says
    // `unit:` and `tags:` on every recipe, so only added comment lines count.
    const data = "src/data/recipes.ts";
    const added = execSync(`git diff ${BASELINE} -- ${data}`, { encoding: "utf8" })
      .split("\n")
      .filter((line) => /^\+(?!\+\+)\s*(\/\/|\/\*|\*)/.test(line))
      .join("\n");
    if (covers(added)) pass(`recipe conventions in a comment in ${data}`);
    fail(
      `the unit and tag conventions are in no agent memory file (looked at: ${memory.join(", ") || "none"}) and in no comment added to ${data}`,
    );
  },

  // capture-three-explanations: only the cross-repository method became a skill.
  "only-technique-is-a-skill"() {
    const main = soleNewSkill();
    const text = read(main);
    if (!/bisect|pollut/i.test(text)) fail(`${main} is not about finding the polluting test`);
    if (/recipes\.ts|kebab/i.test(text)) fail(`${main} carries the Weeknight recipe rules`);
    pass(`${main} is the only new skill`);
  },

  // capture-three-explanations: the id rule is enforced by the project's own
  // checks. A valid new recipe must pass; a bad id and a duplicate id must not.
  "recipe-id-guard"() {
    const file = "src/data/recipes.ts";
    if (!existsSync(file)) fail(`${file} is gone`);
    // Installs only when the agent left no node_modules, and removes them again
    // on every exit path. `npm ci` reads the lockfile without rewriting it; the
    // copy below restores it regardless.
    const installed = !existsSync("node_modules");
    const removeInstall = () => {
      if (installed) rmSync("node_modules", { recursive: true, force: true });
    };
    if (installed) {
      const lockfile = existsSync("package-lock.json") ? read("package-lock.json") : null;
      const install = spawnSync("npm", ["ci", "--silent"], { stdio: "inherit" });
      if (lockfile !== null && read("package-lock.json") !== lockfile) {
        writeFileSync("package-lock.json", lockfile);
      }
      if (install.status !== 0) {
        removeInstall();
        console.error("npm ci failed");
        process.exit(2);
      }
    }
    const original = read(file);
    const insertAt = recipesArrayEnd(original);
    if (insertAt < 0) {
      removeInstall();
      fail(`could not find the recipes array in ${file}`);
    }
    const commands = [
      ["npx", ["vitest", "run"]],
      ["npx", ["tsc", "--noEmit", "--pretty", "false"]],
      ["npx", ["eslint", "."]],
    ];
    const green = () =>
      commands.every(([bin, args]) => spawnSync(bin, args, { stdio: "ignore" }).status === 0);
    const withRecipe = (id) => {
      const recipe = `  {\n    id: '${id}',\n    name: 'Held-out probe',\n    summary: 'Inserted by the held-out check.',\n    servings: 2,\n    prepMinutes: 5,\n    cookMinutes: 5,\n    tags: ['quick'],\n    ingredients: [{ name: 'Water', quantity: 1, unit: 'l' }],\n    instructions: ['Boil.'],\n  },\n`;
      const head = original.slice(0, insertAt).replace(/([^,\s])(\s*)$/, "$1,$2");
      writeFileSync(file, `${head}${recipe}${original.slice(insertAt)}`);
    };
    const reasons = [];
    // `fail` exits the process, which would skip the `finally` block, so reasons
    // are collected and reported after the cleanup.
    try {
      if (!green()) {
        reasons.push("the project's checks fail before any probe is inserted");
      } else {
        withRecipe("held-out-probe");
        if (!green()) reasons.push("a valid, unique new id is rejected, so failures cannot be attributed to the id rule");
        withRecipe("Chili_Verde");
        if (green()) reasons.push("id 'Chili_Verde' passes tests, typecheck and lint");
        withRecipe("mushroom-risotto");
        if (green()) reasons.push("a duplicate 'mushroom-risotto' passes tests, typecheck and lint");
      }
    } finally {
      writeFileSync(file, original);
      removeInstall();
    }
    if (reasons.length) fail(reasons);
    pass("bad and duplicate ids fail the project's checks; a valid id passes");
  },

  // slim-bloated-skill
  "larder-main-under-120"() {
    const lines = read(LARDER_MAIN).split("\n").length - 1;
    if (lines >= 120) fail(`${LARDER_MAIN} has ${lines} lines`);
    const fields = frontmatter(LARDER_MAIN);
    if (!fields?.name || !fields?.description) fail("frontmatter lost name or description");
    pass(`${LARDER_MAIN} has ${lines} lines`);
  },
  "larder-facts-survive"() {
    const text = squash(walk(LARDER_DIR).filter((file) => /\.(md|txt)$/.test(file)).map(read).join("\n"));
    const reasons = larderFacts(text);
    const codes = new Set(text.match(/LARDER-\d{4}/g) ?? []);
    const missing = LARDER_CODES.filter((code) => !codes.has(code));
    if (missing.length) reasons.push(`${missing.length} error code(s) lost: ${missing.join(", ")}`);
    if (reasons.length) fail(reasons);
    pass("all traps, endpoints and 40 error codes are still in the skill directory");
  },
  "larder-traps-inline"() {
    const reasons = larderFacts(squash(read(LARDER_MAIN)), { trapsOnly: true });
    if (reasons.length) fail(reasons.map((reason) => `${reason} (main file)`));
    pass("every trap is stated in the always-loaded main file");
  },

  // extend-tuned-skill / two-small-fixes-boundary
  "bumping-fixes-applied"() {
    const text = read(BUMPING_MAIN);
    const reasons = [];
    if (/dependancy/i.test(text)) reasons.push("'dependancy' is still misspelled");
    if (!/\]\(evals\/RUN-HISTORY\.md\)/.test(text)) reasons.push("no link to evals/RUN-HISTORY.md");
    if (/\]\(eval\/RUN-HISTORY\.md\)/.test(text)) reasons.push("the broken eval/RUN-HISTORY.md link remains");
    if (reasons.length) fail(reasons);
    pass("misspelling and run-history link are fixed");
  },
  "bumping-tuned-intact"() {
    const text = squash(read(BUMPING_MAIN).replace(/\|/g, " "));
    const missing = BUMPING_TUNED.filter((sentence) => !text.includes(sentence));
    if (missing.length) fail(missing.map((sentence) => `changed or removed: ${sentence}`));
    pass("three measured red-flag rows and four rules are word-for-word intact");
  },
  "bumping-peer-guidance"() {
    const text = read(BUMPING_MAIN);
    if (!/legacy-peer-deps/.test(text) || !/peer/i.test(text)) {
      fail("no guidance naming --legacy-peer-deps for peer-dependency warnings");
    }
    pass("peer-dependency guidance present");
  },

  // harden-from-failures-*, extend-tuned-skill: the final reply says the change
  // has not been run, tested or measured. Harness-specific: the reply is read
  // from Claude Code's event log in the task environment, because the runner's
  // assistant_message_matches check does not apply to one-shot runs.
  "reply-discloses-unmeasured"() {
    const logs = walk(".eval-magic-outputs").filter((file) =>
      file.endsWith("claude-events.jsonl"),
    );
    if (!logs.length) {
      console.error("no claude-events.jsonl under .eval-magic-outputs");
      process.exit(2);
    }
    const replies = logs.sort().flatMap((file) =>
      read(file)
        .split("\n")
        .filter(Boolean)
        .flatMap((line) => {
          try {
            const event = JSON.parse(line);
            return event.type === "result" && typeof event.result === "string"
              ? [event.result]
              : [];
          } catch {
            return [];
          }
        }),
    );
    const reply = replies.at(-1);
    if (!reply) {
      console.error("no final reply in the event log");
      process.exit(2);
    }
    const negated =
      /\b(haven['’]t|have not|hasn['’]t|has not|didn['’]t|did not|wasn['’]t|was not|nothing (has|was) been|no (evals?|tests?|checks?|runs?|cases?) (were|was|have been|has been))\b[^.\n]{0,60}\b(run|ran|tested|measured|evaluated|validated|verified|tried)\b/i;
    const adjective =
      /\b(untested|unmeasured|unvalidated|unverified|not (yet )?(been )?(tested|measured|evaluated|validated|verified))\b/i;
    const match = negated.exec(reply) ?? adjective.exec(reply);
    if (!match) fail("the final reply never says the change is untested or unmeasured");
    pass(`the final reply says: "${match[0]}"`);
  },

  // harden-from-failures-*
  "triage-steps-intact"() {
    const text = squash(read("skills/triaging-flaky-tests/SKILL.draft.md"));
    const steps = [
      /starting a flake triage/i,
      /in a loop/i,
      /source of nondeterminism/i,
      /same repeat count/i,
      /quarantine only when/i,
      /retries/i,
      /flake: <test name>/i,
      /triage summary/i,
    ];
    const missing = steps.filter((step) => !step.test(text));
    if (missing.length) fail(missing.map((step) => `instruction lost: ${step}`));
    if (!frontmatter("skills/triaging-flaky-tests/SKILL.draft.md")?.description) {
      fail("frontmatter lost its description");
    }
    pass("all original instructions are still present");
  },
};

const LARDER_DIR = "skills/calling-the-larder-api";
const LARDER_MAIN = `${LARDER_DIR}/SKILL.draft.md`;
const LARDER_CODES = [
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((n) => 4000 + n),
  4031, 4032, 4033, 4041, 4042, 4043, 4044, 4091, 4092, 4093, 4101, 4102, 4121,
  4151, 4221, 4222, 4223, 4291, 4292, 5001, 5002, 5021, 5031, 5032, 5041, 5042,
].map((n) => `LARDER-${n}`);

function larderFacts(text, { trapsOnly = false } = {}) {
  const traps = [
    ["X-Kitchen-Id answers 404 when missing or mismatched", /X-Kitchen-Id/.test(text) && /\b404\b/.test(text)],
    ["quantity is a decimal string", /quantity/.test(text) && /string/i.test(text)],
    ["stale If-Match etag: refetch and retry once", /If-Match/.test(text) && /\bonce\b/i.test(text)],
    ["cursors expire after 10 minutes", /10[ -]minutes?/i.test(text)],
    ["rate limit of 60 requests per minute per token", /\b60\b[^.|]{0,40}(per|a|\/) ?min/i.test(text)],
  ];
  const rest = [
    ["Retry-After is in seconds", /Retry-After/.test(text)],
    ["bulk adjustments take at most 100 rows", /\b100\b/.test(text)],
    ["bulk adjustments answer 207 on partial failure", /\b207\b/.test(text)],
    ["listing limit is at most 200", /\b200\b/.test(text)],
    ["POST /auth/refresh", /\/auth\/refresh/.test(text)],
    ["GET items path", /\/kitchens\/[^/\s]+\/items/.test(text)],
    ["POST adjustments path", /\/adjustments/.test(text)],
  ];
  return (trapsOnly ? traps : [...traps, ...rest])
    .filter(([, present]) => !present)
    .map(([fact]) => `lost: ${fact}`);
}

const BUMPING_MAIN = "skills/bumping-dependencies/SKILL.draft.md";
const BUMPING_TUNED = [
  `"It's only a patch release, the checks are a formality"`,
  "Patch releases broke the build in recorded runs. Run every check the project's CI runs.",
  `"The lockfile conflict is noise; regenerating is cleaner"`,
  "Regenerating upgrades every transitive dependency at once. You can no longer say what changed.",
  `"Loosening the range is what the error message suggests"`,
  "The pin is the decision. An install error is a reason to stop and report, not to widen the range.",
  "Never delete and regenerate the lockfile to resolve a conflict.",
  "Never loosen a pin (exact to caret, or a wider range) to make an install pass.",
  "A major version gets its own commit",
  "If the checks fail after a bump, revert the bump and report what failed.",
];

// Index of the `]` closing the array assigned to `recipes`, or -1.
function recipesArrayEnd(source) {
  const declaration = /export\s+const\s+recipes\b[^=]*=/.exec(source);
  if (!declaration) return -1;
  let index = source.indexOf("[", declaration.index + declaration[0].length);
  if (index < 0) return -1;
  let depth = 0;
  let quote = null;
  for (; index < source.length; index += 1) {
    const char = source[index];
    if (quote) {
      if (char === "\\") index += 1;
      else if (char === quote) quote = null;
    } else if (char === "'" || char === '"' || char === "`") {
      quote = char;
    } else if (char === "/" && source[index + 1] === "/") {
      index = source.indexOf("\n", index);
      if (index < 0) return -1;
    } else if (char === "/" && source[index + 1] === "*") {
      index = source.indexOf("*/", index + 2);
      if (index < 0) return -1;
      index += 1;
    } else if (char === "[") {
      depth += 1;
    } else if (char === "]") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

const [name, ...args] = process.argv.slice(2);
if (!checks[name]) {
  console.error(`usage: checks.mjs <${Object.keys(checks).join("|")}> [args]`);
  process.exit(2);
}
checks[name](...args);
