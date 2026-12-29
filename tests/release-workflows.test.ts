import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dir, "..");

// Every release workflow reads the version the same way, so the version the
// guard checks is the version that gets bumped and tagged.
const VERSION_COMMAND = "jq -r .version package.json";
const ONLY_FOR_A_NEW_RELEASE = "steps.release.outputs.is-new == 'true'";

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
  environment?: string;
  uses?: string;
  needs?: string[];
  permissions?: Record<string, string>;
  steps: Step[];
};

type Workflow = {
  on: Record<string, { branches?: string[] } | null>;
  concurrency?: { group: string };
  jobs: Record<string, Job>;
};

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

// A GitHub Actions expression, as the workflow files spell it.
function expression(body: string): string {
  return `\${{ ${body} }}`;
}

// The major version tag is left open: Dependabot moves it.
function sharedActionStep(job: Job, action: string): Step {
  const step = job.steps.find((candidate) =>
    candidate.uses?.startsWith(
      `slowdini/developer-toolkit/actions/${action}@v`,
    ),
  );
  if (!step) throw new Error(`no step uses the shared ${action} action`);
  return step;
}

describe("release workflow contract", () => {
  test("the Release PR workflow bumps every manifest through open-release-pr", () => {
    const [job] = Object.values(loadWorkflow("release-pr.yml").jobs);
    const step = sharedActionStep(job, "open-release-pr");

    expect(job.environment).toBe("release-pr");
    expect(step.with).toEqual({
      version: expression("inputs.version"),
      "version-command": VERSION_COMMAND,
      "bump-command": 'bun scripts/bump-version.ts "$VERSION"',
      "commit-message": "chore: bump the version to {version}",
      token: expression("secrets.RELEASE_PR_TOKEN"),
    });
  });

  test("the Release workflow publishes through publish-release under this repository's title", () => {
    const [job] = Object.values(loadWorkflow("release.yml").jobs);
    const step = sharedActionStep(job, "publish-release");

    expect(step.id).toBe("release");
    expect(step.with).toEqual({
      "version-command": VERSION_COMMAND,
      title: "Slow-powers {tag}",
    });
  });

  test("npm publishing runs only for a release that this run published", () => {
    const [job] = Object.values(loadWorkflow("release.yml").jobs);
    const publishRelease = job.steps.findIndex((step) => step.id === "release");
    const afterRelease = job.steps.slice(publishRelease + 1);

    expect(afterRelease.some((step) => step.run?.includes("npm publish"))).toBe(
      true,
    );
    for (const step of afterRelease) {
      expect(step.if).toBe(ONLY_FOR_A_NEW_RELEASE);
    }
    // npm trusted publishing authenticates with the job's OIDC token.
    expect(job.permissions?.["id-token"]).toBe("write");
  });
});

describe("CI check contract", () => {
  test("each push to dev runs CI and rechecks open pull requests", () => {
    const afterMerge = loadWorkflow("after-merge.yml");
    expect(afterMerge.on.push?.branches).toEqual(["dev"]);
    expect(jobNamed(afterMerge, "After merge").uses).toBe(
      "./.github/workflows/ci.yml",
    );
    const recheck = jobNamed(afterMerge, "Recheck pull requests");
    sharedActionStep(recheck, "recheck-pull-requests");
    expect(recheck.permissions).toEqual({
      actions: "write",
      "pull-requests": "read",
    });

    const ci = loadWorkflow("ci.yml");
    expect(ci.on).toHaveProperty("workflow_call");
    expect(ci.concurrency?.group).toBe(
      `ci-${expression("github.event_name == 'push' && github.sha || github.ref")}`,
    );
  });

  test("the test suite merges the current base immediately after checkout", () => {
    const suite = jobNamed(loadWorkflow("ci.yml"), "Test suite");
    const merge = sharedActionStep(suite, "merge-base-in");
    const previous = suite.steps[suite.steps.indexOf(merge) - 1];
    expect(previous?.uses).toStartWith("actions/checkout@");
  });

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
