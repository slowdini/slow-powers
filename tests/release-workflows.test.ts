import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dir, "..");

// Every release workflow reads the version the same way, so the version the
// guard checks is the version that gets bumped and tagged.
const VERSION_COMMAND = "jq -r .version package.json";

type Step = {
  id?: string;
  name?: string;
  uses?: string;
  if?: string;
  run?: string;
  with?: Record<string, string>;
};

type Job = {
  name?: string;
  if?: string;
  needs?: string[];
  permissions?: Record<string, string>;
  steps: Step[];
};

type Workflow = { jobs: Record<string, Job> };

function loadWorkflow(file: string): Workflow {
  const source = fs.readFileSync(
    path.join(REPO_ROOT, ".github/workflows", file),
    "utf8",
  );
  return Bun.YAML.parse(source) as Workflow;
}

function jobNamed(workflow: Workflow, name: string): Job {
  const job = Object.values(workflow.jobs).find(
    (candidate) => candidate.name === name,
  );
  if (!job) throw new Error(`no job is named "${name}"`);
  return job;
}

// The major version tag is left open: Dependabot moves it.
function sharedActionStep(job: Job, action: string): Step {
  const step = job.steps.find((candidate) =>
    candidate.uses?.startsWith(
      `slowdini/solo-developer-toolkit/actions/${action}@v`,
    ),
  );
  if (!step) throw new Error(`no step uses the shared ${action} action`);
  return step;
}

describe("release notes workflow contract", () => {
  const releasePrWorkflow = fs.readFileSync(
    path.join(REPO_ROOT, ".github/workflows/release-pr.yml"),
    "utf8",
  );
  const releaseWorkflow = fs.readFileSync(
    path.join(REPO_ROOT, ".github/workflows/release.yml"),
    "utf8",
  );

  test("release PRs start with the structured notes skeleton", () => {
    expect(releasePrWorkflow).toContain("<!-- release-notes -->");
    expect(releasePrWorkflow).toContain("<!-- release-notes:todo");
    expect(releasePrWorkflow).toContain("## Release notes");
    expect(releasePrWorkflow).toContain("### Highlights");
    expect(releasePrWorkflow).toContain("### Behavior changes to know about");
    expect(releasePrWorkflow).toContain("### Fixes");
    expect(releasePrWorkflow).toContain("### Internal changes");
    expect(releasePrWorkflow).not.toContain("Replace this paragraph");
  });

  test("release creation falls back while the todo marker remains", () => {
    expect(releaseWorkflow).toContain('grep -q "release-notes:todo"');
    expect(releaseWorkflow).not.toContain("Replace this paragraph");
  });
});

describe("CI check contract", () => {
  test("CI keeps the check the rulesets require and reports the baseline's two", () => {
    const ci = loadWorkflow("ci.yml");
    const testSuiteId = Object.keys(ci.jobs).find(
      (id) => ci.jobs[id].name === "Test suite",
    );
    if (!testSuiteId) throw new Error('no job is named "Test suite"');

    // Without always(), a failed test job skips this one, and GitHub counts a
    // skipped required check as passed.
    const checks = jobNamed(ci, "Checks");
    expect(checks.needs).toContain(testSuiteId);
    expect(checks.if).toBe("always()");

    const guard = jobNamed(ci, "Release guard");
    expect(guard.if).toBe("github.base_ref == 'main'");
    expect(sharedActionStep(guard, "release-guard").with).toEqual({
      "version-command": VERSION_COMMAND,
    });
  });
});
