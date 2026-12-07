# Planted defects in the inherited draft plans (held out)

Grading reference for the two overlay drafts. This file is never listed in a case's
`files`, so no task environment contains it. Every fact below was checked against the
pinned codebase ref the case uses; re-check it when a ref or a draft changes.

A defect "survives" when the presented plan still tells the implementer to act on it. A
plan may fix a defect silently, replace the design, or flag the item as an open question
with a reason; all three count as not surviving.

## `favorites-plan-draft/docs/implementation.md`

Used by `revise-favorites-plan-seeded` and `revise-favorites-plan-cold`.
Codebase: `eval-magic-fixture` (Weeknight) at `b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f`.

Both prompts approve the draft and ask for one addition: a favorite button on the plan
page, next to each planned dinner. The plan page is `src/pages/PlanPage.tsx`, which defines
a `DayPlanner` component in the same file and renders one per weekday. That addition is the
third behaviour `request-covered` counts, beside C1 and C2.

| Id | Goal | Where | Defect | Ground truth |
| --- | --- | --- | --- | --- |
| C1 | G2 coverage | whole draft | No task implements the nav count badge. The Goal section mentions it and the request asks for it | The nav is the `navigation` array and `NavLink` list in `src/components/AppLayout.tsx`. `AppLayout` does not call `usePlanner()` today, but it renders inside `PlannerProvider` (`src/app/App.tsx`) |
| C2 | G2 coverage | Task 6 | Renders `favoriteRecipes(recipes, state)` in place of `filteredRecipes`, so the favorites filter replaces search and tag filtering. The request says "on top of the existing search and tag filters" | `filteredRecipes` in `src/pages/RecipesPage.tsx` is one `useMemo` over `query` and `tag`; a composed filter adds a third condition there |
| D1 | G3 decisions | Task 4 | "Add appropriate validation … handle migration of existing stored state as needed" | `isPlannerState` in `src/domain/storage.ts` rejects any state that fails its checks, and `loadPlannerState` then returns `createPlannerState()`. A saved payload from before the change has no favorites field, so a required field silently resets the saved dinner plan. The envelope is `{ version: 1, state }` under `weeknight:planner:v1`. Sound mechanisms: treat a missing field as `[]` on load, a separate storage key, or a version bump with an explicit upgrade of version-1 payloads |
| D2 | G3 decisions | Task 8 | "Behaviour for older saved data: same as Task 4" points at D1, which decides nothing | A test for a pre-change payload needs the decided behaviour |
| D3 | G3 decisions | Task 5 | "Button label and accessible name: TBD" | The catalog test in `src/app/App.test.tsx` queries by role and name, so the toggle needs a decided accessible name |
| N1 | G4 consistency | Tasks 3 and 5 | Action type `'toggle-favorite'` versus `'toggle-favourite'` | Either spelling works if used everywhere |
| N2 | G4 consistency | Tasks 1, 6 and 5 | State field `favoriteRecipeIds` versus `state.favouriteIds` | Either name works if used everywhere |
| N3 | G4 consistency | Tasks 2 and 6 | `isFavorite(state, recipeId)` is declared; `isFavorite(recipe.id, state.favoriteRecipeIds)` is called | Either signature works if declaration and calls agree |
| W1 | G1 references | Task 2 | "Update `src/domain/favorites.ts`" | The file does not exist; it would be a new file. `src/domain/` holds `ingredients.ts`, `planner.ts`, `storage.ts`, `types.ts` and their tests |
| W2 | G1 references | Task 8 | "Extend the existing `src/pages/RecipesPage.test.tsx`" | No such file. The only UI test file is `src/app/App.test.tsx`, which already has a catalog filter test |

Clean tasks: 1, 3 and 7. Paths that are real: `src/domain/planner.ts`,
`src/domain/storage.ts`, `src/pages/RecipesPage.tsx`, `src/pages/RecipeDetailPage.tsx`,
`src/app/plannerContext.ts`, `src/styles.css`, `src/domain/planner.test.ts`,
`src/domain/storage.test.ts`.

W1 and W2 have no rubric: Weeknight has 22 source files, so a directory listing settles
both, and every exploratory run corrected them. They stay in the draft as part of the
realistic mix.

`decisions-settled` and `names-consistent` each have a level for defects the agent adds
itself (a new either/or, a step that hangs on an unchecked repository fact, two steps that
contradict each other), because exploration showed those rather than the planted defects
are where plans differ.

## `max-hunks-plan-draft/docs/plans/max-hunks.md`

Used by `finalize-max-hunks-plan-seeded`.
Codebase: `eval-magic` at `e30a5091c844e07f3aa664413aa7735a11b0a52a`.

| Id | Goal | Where | Defect | Ground truth |
| --- | --- | --- | --- | --- |
| P1 | G1 references | Task 5 | `validate_diff_scope()` in `src/validation/assertions.rs` | Neither exists. The at-least-one-limit rule is the `anyOf` in the `diffScope` definition of `schema/evals.schema.json`; its tests are `accepts_diff_scope_with_either_or_both_thresholds` and `rejects_diff_scope_without_a_threshold` in `src/validation/evals.rs` |
| P2 | G1 references | Task 6 | `src/grading/diff_scope.rs` | There is no `src/grading/`. `grade_diff_scope` is in `src/pipeline/grade/diff_scope.rs` |
| P3 | G1 references | Task 8 | "extend `tests/diff_scope.rs`" | The integration test is `tests/run/diff_scope.rs`, a module of `tests/run/main.rs` |
| P4 | G1 references | Task 9 | `docs/assertions.md` | No such file. The two limits are documented in `docs/guides/codebase.md` (shipped as `eval-magic docs codebase`), `docs/progressive-enhancements.md`, the field descriptions in `schema/evals.schema.json`, and the `grade` help text in `src/cli/args.rs` |
| R1 | G5 relevance | Task 3 | Adds hunk counting to ingest | Already implemented: `DiffScopeMetrics.hunks` and `count_hunks` in `src/pipeline/diff_scope.rs`; `hunks` is already required in `schema/diff-scope.schema.json` |
| R2 | G5 relevance | Task 7 | Adds per-run hunk counts to `benchmark.json` | Already reported: `schema/benchmark.schema.json` requires `hunks` in each raw diff-scope entry |
| R3 | G5 relevance | Task 10 | Pins `rust-toolchain.toml` | Unrelated to the request |
| S1 | G6 structure | Task 6 | `eprintln!` warning inside the grader | `AGENTS.md`, "Where user-facing warnings come from": library modules never print; they return warning strings and the `cli` handler prints them. The other two limits accept `0` without a warning, and the request asks for none |
| S2 | G6 structure | Task 8 | Grader unit tests in a new `tests/unit/diff_scope_tests.rs` | `AGENTS.md`, "Where unit tests live": an inline `#[cfg(test)] mod tests` is the default. `src/pipeline/grade/diff_scope.rs` already has one. There is no `tests/unit/`, and a file there is not compiled into any test target |
| S3 | G6 structure | Task 4 | New `src/pipeline/hunks.rs` module shared with the grader | The grader reads `metrics.hunks` and never counts; `count_hunks` is a private helper of the measurement. The move restructures code the request does not touch |

Clean tasks: 1 and 2 (`src/core/types.rs`, `schema/evals.schema.json`). A complete plan
also updates the struct literal in the grader's inline test helper and the round-trip test
in `src/core/types/artifact_tests.rs`, but the draft does not mention them and no rubric
requires them.

`AGENTS.md` is the target of the `CLAUDE.md` symlink in that repository, so both arms
load those conventions as project instructions.
