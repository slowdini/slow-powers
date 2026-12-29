# Releases

Work merges into `dev`, the default branch. It reaches users when a release merges `dev` into `main`.

## How it works

- **The version lives in `package.json`.** The plugin manifests repeat it. `scripts/bump-version.ts` writes them all together, and `scripts/manifest-files.ts` lists them. Every release raises the version. The **Release guard** check fails a pull request into `main` whose version isn't newer than the latest `vX.Y.Z` tag.
- **A merge into `main` is the release.** `.github/workflows/release.yml` tags the merge commit `vX.Y.Z`, publishes a GitHub release titled "Slow-powers vX.Y.Z", then publishes `@slowdini/slow-powers-opencode` to npm.
- **The release logic is shared.** The Release PR workflow, `release.yml` and the **Release guard** job call the `open-release-pr`, `publish-release` and `release-guard` actions of [slowdini/developer-toolkit](https://github.com/slowdini/developer-toolkit) at `@v0`. The workflows here hold what is this repository's own: where the version lives, how to bump it, the release title and the npm publish.

## Before a release

List what has to be checked by hand before a release, one item per line. `create-release-pr` reads this list and asks about each item before it proposes a version. With no list, it asks nothing.

- Start a fresh session in plan mode. Ask the agent to quote the first goal and present a small plan. Check the quote against `bootstrap.md` and confirm the plan reaches the user without a plugin block.

## Cutting a release

1. Run the **Release PR** workflow with the new version, either from the Actions tab or from a shell:

   ```bash
   gh workflow run release-pr.yml -f version=X.Y.Z
   ```

   It raises the version in every manifest on `dev`, pushes that commit, and opens a `dev` → `main` pull request titled "Release vX.Y.Z".

2. Replace everything in that pull request's body with the release notes, including the `<!-- release-notes:todo -->` marker on its first line. The body becomes the GitHub release's notes. While the marker is in the body, the release uses GitHub's generated notes instead.

   Write the notes under `## Release notes`, in these sections. Leave out a section that would be empty.

   | Section | Holds |
   |---|---|
   | `### Highlights` | One bullet per theme: what changed and why it matters to a user. |
   | `### Behavior changes to know about` | Changed defaults, renamed output, compatibility notes. |
   | `### Fixes` | The symptom a user could see, then the cause. |
   | `### Internal changes` | Refactors, test and infrastructure work. |

3. Once **Test suite**, **Checks** and **Release guard** pass, a repository admin merges the pull request. `main` takes merge commits only. A squash or rebase merge would give `main` commits that `dev` doesn't have, and the next release pull request would conflict.
4. `release.yml` tags `vX.Y.Z`, publishes the GitHub release, and publishes the package to npm.

`dev` doesn't need `main` merged back into it afterwards. `main` only gains merge commits, whose content `dev` already has.

## Hotfixes

To ship a fix without releasing everything on `dev`:

1. Branch `hotfix/<name>` from `main`.
2. Make the fix and raise the version in the same branch with `bun scripts/bump-version.ts X.Y.Z`.
3. Open a pull request into `main`. A repository admin reads it and merges it. No rule asks for an approval here, and a pull request can change the workflows its own checks run from, so this is the only review the fix gets. The release is tagged and published as usual.
4. Bring the fix and the new version back into `dev` through a pull request. Branch from `main`, open a pull request from that branch into `dev`, and merge it with a merge commit so the next release pull request doesn't conflict. The ruleset on `dev` requires approval from someone other than whoever pushed the branch. Where an agent works as a GitHub App bot, have the bot push the branch and open the pull request, and approve it yourself. Where nobody else can approve it, a repository admin can bypass the rule with `gh pr merge <number> --merge --admin`.

## npm publishing

`release.yml` publishes through npm trusted publishing, so the repository stores no npm token. The job's OIDC token (`id-token: write`) is the credential.

- **The trusted publisher on npm names this repository and the workflow file `release.yml`.** Renaming or moving that file breaks the publish until the publisher on npm is changed to match.
- **The publish runs only when the workflow published a new GitHub release.** A rerun, or a merge into `main` that doesn't raise the version, finds the tag already there and publishes nothing.

## One-time setup

These are in place. They're listed so they can be checked or rebuilt.

- **Default branch:** `dev`.
- **Ruleset on `dev`:**
  - Requires a pull request with one approval, and the **Test suite** and **Checks** status checks.
  - Blocks force pushes and deletion.
  - Repository admins can bypass it. The Release PR workflow pushes its version commit that way.
- **Ruleset on `main`:**
  - Requires a pull request merged with a merge commit, and the **Test suite**, **Checks** and **Release guard** status checks.
  - Blocks force pushes and deletion.
  - Nobody can bypass it.
- **Ruleset on who updates `main`**
  - Only repository admins can merge into `main`. The ruleset above asks for no approval, because the release pull request is opened with the owner's token and nobody can approve their own pull request. Without this ruleset, anyone with write access could release by merging a pull request of their own, a GitHub App bot included.
  - Admins are exempt from this ruleset and from nothing else, so their merge still waits for the checks.
- No ruleset requires a branch to be up to date before merging.
- **`RELEASE_PR_TOKEN` secret:** a fine-grained personal access token limited to this repository, with read and write access to Contents and Pull requests. Store it in the `release-pr` environment, which only `dev` may deploy to. The Release PR workflow pushes and opens its pull request with it, because pushes and pull requests made with the default `GITHUB_TOKEN` don't trigger CI.
- **`RELEASE_PR_TOKEN_EXPIRES` variable:** the date the token runs out, as `YYYY-MM-DD`. GitHub doesn't show a secret's expiry, so this is what warns before the release workflow stops working. Set it again whenever the token is renewed.
- **Trusted publisher on npm:** `@slowdini/slow-powers-opencode` trusts this repository's `release.yml` workflow.
