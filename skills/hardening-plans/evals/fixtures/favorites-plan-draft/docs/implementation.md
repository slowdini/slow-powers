# Implementation plan: recipe favorites

## Goal

Let someone mark a recipe as a favorite from the recipe catalog or the recipe detail page,
filter the recipe catalog down to favorites only, and keep those favorites after a reload.
The nav should also carry a small badge showing how many recipes are currently favorited.

## Task 1 — Extend the planner state

In `src/domain/planner.ts`, add `favoriteRecipeIds: string[]` to `PlannerState` and
initialize it to `[]` in `createPlannerState()`.

## Task 2 — Favorite helpers

Update `src/domain/favorites.ts` to export
`isFavorite(state: PlannerState, recipeId: string): boolean` and
`favoriteRecipes(recipes: Recipe[], state: PlannerState): Recipe[]`, so the pages do not
each re-derive the membership test.

## Task 3 — Reducer action

Add `{ type: 'toggle-favorite'; recipeId: string }` to `PlannerAction` and handle it in
`plannerReducer` (`src/domain/planner.ts`): append the id when it is absent, remove it
when it is present, and keep the array sorted the way `checkedShoppingItems` is.

## Task 4 — Persistence

`PlannerProvider` already writes the whole state through `savePlannerState`, so the new
field is saved without further wiring. Add appropriate validation for the new field to
`isPlannerState` in `src/domain/storage.ts`, and handle migration of existing stored state
as needed.

## Task 5 — Favorite toggle on the catalog and the detail page

Add a toggle button to each `recipe-card` in `src/pages/RecipesPage.tsx` and to the
`recipe-hero` header in `src/pages/RecipeDetailPage.tsx`. Both get `state` and `dispatch`
from `usePlanner()` (`src/app/plannerContext.ts`), dispatch
`{ type: 'toggle-favourite', recipeId }`, and read the current membership from
`state.favouriteIds`. Button label and accessible name: TBD.

## Task 6 — Favorites-only filter

Add a "Favorites only" checkbox to the `filters` block in `src/pages/RecipesPage.tsx`,
held in local `useState` like `query` and `tag`. While it is checked, render
`favoriteRecipes(recipes, state)` in place of `filteredRecipes`. Each card calls
`isFavorite(recipe.id, state.favoriteRecipeIds)` to set the toggle's pressed state.

## Task 7 — Styles

Add `.favorite-toggle` and `.favorite-toggle[aria-pressed='true']` rules to
`src/styles.css`, next to the `.tag` rules.

## Task 8 — Tests

- `src/domain/planner.test.ts`: toggling a recipe id adds it, toggling again removes it.
- `src/domain/storage.test.ts`: a state with favorites round-trips. Behaviour for older
  saved data: same as Task 4.
- Extend the existing `src/pages/RecipesPage.test.tsx` with a case that favorites a
  recipe, checks "Favorites only", and expects only that recipe in the catalog.

## Verification

Run `npm test`, `npm run typecheck` and `npm run lint`.
