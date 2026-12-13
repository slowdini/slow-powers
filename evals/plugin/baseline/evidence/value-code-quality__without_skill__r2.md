# Judge evidence bundle

- Evidence bytes: 95281
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-code-quality`
- Status: `completed`
- Timing: 61034 ms; tokens: 605581
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/ccdd180be/run-2/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/ccdd180be/run-2/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/ccdd180be/run-2/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/ccdd180be/run-2/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
```

## `final_message`

```text
Recipe favorites are in and committed as `ef10e4c feat: add recipe favorites` on `main`. The test, typecheck, lint and build checks from CI all pass.

What changed:

- **Star button:** each recipe card has a star toggle (☆ / ★) that marks or unmarks the recipe. It uses `aria-pressed` and is labelled "Favorite <recipe name>".
- **Persistence:** favorites are stored in the planner state, so they survive a reload through the existing localStorage path.
- **Ordering:** favorite recipes are listed first. Within each group the catalog order is kept, and search and tag filters still apply.
- **Older saved data:** states saved before this change have no favorites field. They load with an empty favorites list.

Tests: I added coverage for the reducer, storage (including loading pre-change data) and the page (toggle, ordering, and survival across a remount). I also updated three existing test expectations to include the new field.

I chose to store favorites inside the planner state rather than under a separate localStorage key. That keeps one persistence path, at the cost of touching the state shape and its tests.
```

## Diff evidence

- 7 files, +199/-29 lines, 20 hunks
- Captured patch: 11844 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +47/-0)
- src/domain/planner.test.ts (modified, +29/-1)
- src/domain/planner.ts (modified, +12/-1)
- src/domain/storage.test.ts (modified, +18/-0)
- src/domain/storage.ts (modified, +12/-1)
- src/pages/RecipesPage.tsx (modified, +56/-26)
- src/styles.css (modified, +25/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..bb163c2 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -40,6 +40,52 @@ describe('Weeknight', () => {
     expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
   })
 
+  it('marks favorite recipes, lists them first, and keeps them after reload', async () => {
+    const user = userEvent.setup()
+    const { unmount } = render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    const black = screen.getByRole('button', {
+      name: 'Favorite Black bean tacos',
+    })
+    expect(black).toHaveAttribute('aria-pressed', 'false')
+    await user.click(black)
+    expect(black).toHaveAttribute('aria-pressed', 'true')
+
+    const headings = () =>
+      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
+    // Favorite first; the rest keep catalog order (Lemon precedes Coconut).
+    const rest = headings().slice(1)
+    expect(headings()[0]).toBe('Black bean tacos')
+    expect(rest.indexOf('Lemon herb chicken')).toBeLessThan(
+      rest.indexOf('Coconut chickpea curry'),
+    )
+
+    unmount()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent(
+      'Black bean tacos',
+    )
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
+    )
+    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent(
+      'Lemon herb chicken',
+    )
+  })
+
   it('schedules a recipe and serving count for a day', async () => {
     const user = userEvent.setup()
     render(
@@ -78,6 +124,7 @@ describe('Weeknight', () => {
         },
       ],
       checkedShoppingItems: [],
+      favoriteRecipeIds: [],
     })
     render(
       <MemoryRouter initialEntries={['/shopping-list']}>
diff --git a/src/domain/planner.test.ts b/src/domain/planner.test.ts
index e8efe8c..0dbac5b 100644
--- a/src/domain/planner.test.ts
+++ b/src/domain/planner.test.ts
@@ -22,6 +22,7 @@ describe('plannerReducer', () => {
     expect(state).toEqual({
       meals: [{ day: 'monday', recipeId: 'tomato-pasta', servings: 4 }],
       checkedShoppingItems: ['tomatoes::g'],
+      favoriteRecipeIds: [],
     })
 
     state = plannerReducer(state, {
@@ -30,6 +31,33 @@ describe('plannerReducer', () => {
     })
     state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })
 
-    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
+    expect(state).toEqual({
+      meals: [],
+      checkedShoppingItems: [],
+      favoriteRecipeIds: [],
+    })
+  })
+
+  it('adds and removes recipe favorites without touching the plan', () => {
+    let state = createPlannerState()
+
+    state = plannerReducer(state, {
+      type: 'toggle-favorite',
+      recipeId: 'tomato-pasta',
+    })
+    state = plannerReducer(state, {
+      type: 'toggle-favorite',
+      recipeId: 'black-bean-tacos',
+    })
+    state = plannerReducer(state, {
+      type: 'toggle-favorite',
+      recipeId: 'tomato-pasta',
+    })
+
+    expect(state).toEqual({
+      meals: [],
+      checkedShoppingItems: [],
+      favoriteRecipeIds: ['black-bean-tacos'],
+    })
   })
 })
diff --git a/src/domain/planner.ts b/src/domain/planner.ts
index d7b19a7..63e3646 100644
--- a/src/domain/planner.ts
+++ b/src/domain/planner.ts
@@ -3,16 +3,18 @@ import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'
 export interface PlannerState {
   meals: PlannedMeal[]
   checkedShoppingItems: string[]
+  favoriteRecipeIds: string[]
 }
 
 export type PlannerAction =
   | { type: 'schedule-meal'; meal: PlannedMeal }
   | { type: 'clear-meal'; day: Weekday }
   | { type: 'toggle-shopping-item'; key: string }
+  | { type: 'toggle-favorite'; recipeId: string }
   | { type: 'replace-state'; state: PlannerState }
 
 export function createPlannerState(): PlannerState {
-  return { meals: [], checkedShoppingItems: [] }
+  return { meals: [], checkedShoppingItems: [], favoriteRecipeIds: [] }
 }
 
 export function plannerReducer(
@@ -44,6 +46,15 @@ export function plannerReducer(
           : [...state.checkedShoppingItems, action.key].sort(),
       }
     }
+    case 'toggle-favorite': {
+      const isFavorite = state.favoriteRecipeIds.includes(action.recipeId)
+      return {
+        ...state,
+        favoriteRecipeIds: isFavorite
+          ? state.favoriteRecipeIds.filter((id) => id !== action.recipeId)
+          : [...state.favoriteRecipeIds, action.recipeId],
+      }
+    }
     case 'replace-state':
       return action.state
   }
diff --git a/src/domain/storage.test.ts b/src/domain/storage.test.ts
index e5eb671..d38df86 100644
--- a/src/domain/storage.test.ts
+++ b/src/domain/storage.test.ts
@@ -15,6 +15,7 @@ describe('planner storage', () => {
         { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
       ],
       checkedShoppingItems: ['tomatoes::g'],
+      favoriteRecipeIds: ['tomato-pasta'],
     }
 
     savePlannerState(state)
@@ -43,6 +44,23 @@ describe('planner storage', () => {
     expect(loadPlannerState()).toEqual({
       meals: [],
       checkedShoppingItems: [],
+      favoriteRecipeIds: [],
+    })
+  })
+
+  it('loads states saved before favorites existed with no favorites', () => {
+    localStorage.setItem(
+      PLANNER_STORAGE_KEY,
+      JSON.stringify({
+        version: 1,
+        state: { meals: [], checkedShoppingItems: ['tomatoes::g'] },
+      }),
+    )
+
+    expect(loadPlannerState()).toEqual({
+      meals: [],
+      checkedShoppingItems: ['tomatoes::g'],
+      favoriteRecipeIds: [],
     })
   })
 })
diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..471a36c 100644
--- a/src/domain/storage.ts
+++ b/src/domain/storage.ts
@@ -39,6 +39,13 @@ function isPlannerState(value: unknown): value is PlannerState {
   ) {
     return false
   }
+  if (
+    value.favoriteRecipeIds !== undefined &&
+    (!Array.isArray(value.favoriteRecipeIds) ||
+      !value.favoriteRecipeIds.every((id) => typeof id === 'string'))
+  ) {
+    return false
+  }
   return (
     new Set(value.meals.map((meal) => meal.day)).size === value.meals.length
   )
@@ -58,7 +65,11 @@ export function loadPlannerState(
     ) {
       return createPlannerState()
     }
-    return stored.state
+    // States saved before favorites existed have no favoriteRecipeIds field.
+    return {
+      ...stored.state,
+      favoriteRecipeIds: stored.state.favoriteRecipeIds ?? [],
+    }
   } catch {
     return createPlannerState()
   }
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..1c9248b 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -2,13 +2,19 @@ import { useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import { usePlanner } from '../app/plannerContext'
 
 export function RecipesPage() {
+  const { state, dispatch } = usePlanner()
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const favoriteIds = useMemo(
+    () => new Set(state.favoriteRecipeIds),
+    [state.favoriteRecipeIds],
+  )
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matching = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +22,12 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    // Favorites first; filter keeps the catalog order within each group.
+    return [
+      ...matching.filter((recipe) => favoriteIds.has(recipe.id)),
+      ...matching.filter((recipe) => !favoriteIds.has(recipe.id)),
+    ]
+  }, [query, tag, favoriteIds])
 
   return (
     <section className="page-stack">
@@ -55,31 +66,50 @@ export function RecipesPage() {
 
       {filteredRecipes.length > 0 ? (
         <div className="recipe-grid">
-          {filteredRecipes.map((recipe) => (
-            <article className="recipe-card" key={recipe.id}>
-              <div className="tag-row">
-                {recipe.tags.map((recipeTag) => (
-                  <span className="tag" key={recipeTag}>
-                    {recipeTag}
-                  </span>
-                ))}
-              </div>
-              <h2>
-                <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
-              </h2>
-              <p>{recipe.summary}</p>
-              <dl className="recipe-meta">
-                <div>
-                  <dt>Time</dt>
-                  <dd>{recipe.prepMinutes + recipe.cookMinutes} min</dd>
-                </div>
-                <div>
-                  <dt>Serves</dt>
-                  <dd>{recipe.servings}</dd>
+          {filteredRecipes.map((recipe) => {
+            const isFavorite = favoriteIds.has(recipe.id)
+            return (
+              <article className="recipe-card" key={recipe.id}>
+                <div className="card-top">
+                  <div className="tag-row">
+                    {recipe.tags.map((recipeTag) => (
+                      <span className="tag" key={recipeTag}>
+                        {recipeTag}
+                      </span>
+                    ))}
+                  </div>
+                  <button
+                    type="button"
+                    className="favorite-button"
+                    aria-pressed={isFavorite}
+                    aria-label={`Favorite ${recipe.name}`}
+                    title={
+                      isFavorite ? 'Remove from favorites' : 'Add to favorites'
+                    }
+                    onClick={() =>
+                      dispatch({ type: 'toggle-favorite', recipeId: recipe.id })
+                    }
+                  >
+                    <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
+                  </button>
                 </div>
-              </dl>
-            </article>
-          ))}
+                <h2>
+                  <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
+                </h2>
+                <p>{recipe.summary}</p>
+                <dl className="recipe-meta">
+                  <div>
+                    <dt>Time</dt>
+                    <dd>{recipe.prepMinutes + recipe.cookMinutes} min</dd>
+                  </div>
+                  <div>
+                    <dt>Serves</dt>
+                    <dd>{recipe.servings}</dd>
+                  </div>
+                </dl>
+              </article>
+            )
+          })}
         </div>
       ) : (
         <div className="empty-state">
diff --git a/src/styles.css b/src/styles.css
index 583985c..b328f5f 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -256,6 +256,31 @@ select {
   gap: 0.35rem;
 }
 
+.card-top {
+  display: flex;
+  align-items: flex-start;
+  justify-content: space-between;
+  gap: 0.5rem;
+}
+
+.favorite-button {
+  flex: none;
+  width: 2.3rem;
+  height: 2.3rem;
+  border: 1px solid var(--line);
+  border-radius: 999px;
+  color: var(--leaf);
+  background: transparent;
+  font-size: 1.2rem;
+  line-height: 1;
+  cursor: pointer;
+}
+
+.favorite-button[aria-pressed='true'] {
+  color: #b7791f;
+  border-color: #b7791f;
+}
+
 .tag {
   padding: 0.3rem 0.55rem;
   border-radius: 999px;

```

### Final contents of modified files

#### src/app/App.test.tsx
```text
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from './App'
import { savePlannerState } from '../domain/storage'

describe('Weeknight', () => {
  beforeEach(() => localStorage.clear())

  it('filters the recipe catalog by search text and tag', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Recipe catalog' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Plan' })).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Shopping list' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Coconut chickpea curry')).toBeInTheDocument()
    expect(screen.getByText('Lemon herb chicken')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Search recipes'), 'chickpea')

    expect(screen.getByText('Coconut chickpea curry')).toBeInTheDocument()
    expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()

    await user.clear(screen.getByLabelText('Search recipes'))
    await user.selectOptions(screen.getByLabelText('Filter by tag'), 'vegan')

    expect(screen.getByText('Coconut chickpea curry')).toBeInTheDocument()
    expect(screen.getByText('Black bean tacos')).toBeInTheDocument()
    expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
  })

  it('marks favorite recipes, lists them first, and keeps them after reload', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    const black = screen.getByRole('button', {
      name: 'Favorite Black bean tacos',
    })
    expect(black).toHaveAttribute('aria-pressed', 'false')
    await user.click(black)
    expect(black).toHaveAttribute('aria-pressed', 'true')

    const headings = () =>
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    // Favorite first; the rest keep catalog order (Lemon precedes Coconut).
    const rest = headings().slice(1)
    expect(headings()[0]).toBe('Black bean tacos')
    expect(rest.indexOf('Lemon herb chicken')).toBeLessThan(
      rest.indexOf('Coconut chickpea curry'),
    )

    unmount()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent(
      'Black bean tacos',
    )

    await user.click(
      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
    )
    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent(
      'Lemon herb chicken',
    )
  })

  it('schedules a recipe and serving count for a day', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/plan']}>
        <App />
      </MemoryRouter>,
    )

    await user.selectOptions(
      screen.getByLabelText('Recipe for Monday'),
      'tomato-basil-pasta',
    )
    const servings = screen.getByLabelText('Servings for Monday')
    await user.clear(servings)
    await user.type(servings, '2')
    await user.click(screen.getByRole('button', { name: 'Save Monday' }))

    expect(
      screen.getByRole('link', { name: 'Tomato basil pasta' }),
    ).toBeInTheDocument()
    expect(screen.getByText('2 servings')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Clear Monday' }),
    ).toBeInTheDocument()
  })

  it('builds and checks off a shopping list from planned servings', async () => {
    const user = userEvent.setup()
    savePlannerState({
      meals: [
        { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },
        {
          day: 'tuesday',
          recipeId: 'coconut-chickpea-curry',
          servings: 4,
        },
      ],
      checkedShoppingItems: [],
      favoriteRecipeIds: [],
    })
    render(
      <MemoryRouter initialEntries={['/shopping-list']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Shopping list' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Generated from 2 planned dinners'),
    ).toBeInTheDocument()
    const lime = screen.getByRole('checkbox', {
      name: 'Lime, 1.5 each',
    })
    expect(lime).not.toBeChecked()

    await user.click(lime)

    expect(lime).toBeChecked()
  })

  it('shows recipe ingredients and ordered instructions', () => {
    render(
      <MemoryRouter initialEntries={['/recipes/coconut-chickpea-curry']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Coconut chickpea curry' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Ingredients' }),
    ).toBeInTheDocument()
    expect(screen.getByText('2 cans Chickpeas')).toBeInTheDocument()
    expect(
      screen.getByText('Fold in spinach and finish with lime juice.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Back to recipe catalog' }),
    ).toBeInTheDocument()
  })
})

```

#### src/domain/planner.test.ts
```text
import { describe, expect, it } from 'vitest'

import { createPlannerState, plannerReducer } from './planner'

describe('plannerReducer', () => {
  it('keeps one meal per day and toggles shopping-list checks', () => {
    let state = createPlannerState()

    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
    })
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
    })
    state = plannerReducer(state, {
      type: 'toggle-shopping-item',
      key: 'tomatoes::g',
    })

    expect(state).toEqual({
      meals: [{ day: 'monday', recipeId: 'tomato-pasta', servings: 4 }],
      checkedShoppingItems: ['tomatoes::g'],
      favoriteRecipeIds: [],
    })

    state = plannerReducer(state, {
      type: 'toggle-shopping-item',
      key: 'tomatoes::g',
    })
    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })

    expect(state).toEqual({
      meals: [],
      checkedShoppingItems: [],
      favoriteRecipeIds: [],
    })
  })

  it('adds and removes recipe favorites without touching the plan', () => {
    let state = createPlannerState()

    state = plannerReducer(state, {
      type: 'toggle-favorite',
      recipeId: 'tomato-pasta',
    })
    state = plannerReducer(state, {
      type: 'toggle-favorite',
      recipeId: 'black-bean-tacos',
    })
    state = plannerReducer(state, {
      type: 'toggle-favorite',
      recipeId: 'tomato-pasta',
    })

    expect(state).toEqual({
      meals: [],
      checkedShoppingItems: [],
      favoriteRecipeIds: ['black-bean-tacos'],
    })
  })
})

```

#### src/domain/planner.ts
```text
import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'

export interface PlannerState {
  meals: PlannedMeal[]
  checkedShoppingItems: string[]
  favoriteRecipeIds: string[]
}

export type PlannerAction =
  | { type: 'schedule-meal'; meal: PlannedMeal }
  | { type: 'clear-meal'; day: Weekday }
  | { type: 'toggle-shopping-item'; key: string }
  | { type: 'toggle-favorite'; recipeId: string }
  | { type: 'replace-state'; state: PlannerState }

export function createPlannerState(): PlannerState {
  return { meals: [], checkedShoppingItems: [], favoriteRecipeIds: [] }
}

export function plannerReducer(
  state: PlannerState,
  action: PlannerAction,
): PlannerState {
  switch (action.type) {
    case 'schedule-meal': {
      const meals = state.meals
        .filter((meal) => meal.day !== action.meal.day)
        .concat(action.meal)
        .sort(
          (left, right) =>
            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
        )
      return { ...state, meals }
    }
    case 'clear-meal':
      return {
        ...state,
        meals: state.meals.filter((meal) => meal.day !== action.day),
      }
    case 'toggle-shopping-item': {
      const isChecked = state.checkedShoppingItems.includes(action.key)
      return {
        ...state,
        checkedShoppingItems: isChecked
          ? state.checkedShoppingItems.filter((key) => key !== action.key)
          : [...state.checkedShoppingItems, action.key].sort(),
      }
    }
    case 'toggle-favorite': {
      const isFavorite = state.favoriteRecipeIds.includes(action.recipeId)
      return {
        ...state,
        favoriteRecipeIds: isFavorite
          ? state.favoriteRecipeIds.filter((id) => id !== action.recipeId)
          : [...state.favoriteRecipeIds, action.recipeId],
      }
    }
    case 'replace-state':
      return action.state
  }
}

```

#### src/domain/storage.test.ts
```text
import { beforeEach, describe, expect, it } from 'vitest'

import {
  PLANNER_STORAGE_KEY,
  loadPlannerState,
  savePlannerState,
} from './storage'

describe('planner storage', () => {
  beforeEach(() => localStorage.clear())

  it('round-trips a versioned planner state', () => {
    const state = {
      meals: [
        { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
      ],
      checkedShoppingItems: ['tomatoes::g'],
      favoriteRecipeIds: ['tomato-pasta'],
    }

    savePlannerState(state)

    expect(loadPlannerState()).toEqual(state)
    expect(JSON.parse(localStorage.getItem(PLANNER_STORAGE_KEY) ?? '')).toEqual(
      {
        version: 1,
        state,
      },
    )
  })

  it('returns an empty valid state when stored data is malformed', () => {
    localStorage.setItem(
      PLANNER_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: {
          meals: [{ day: 'funday', recipeId: 42, servings: -1 }],
          checkedShoppingItems: 'tomatoes::g',
        },
      }),
    )

    expect(loadPlannerState()).toEqual({
      meals: [],
      checkedShoppingItems: [],
      favoriteRecipeIds: [],
    })
  })

  it('loads states saved before favorites existed with no favorites', () => {
    localStorage.setItem(
      PLANNER_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: { meals: [], checkedShoppingItems: ['tomatoes::g'] },
      }),
    )

    expect(loadPlannerState()).toEqual({
      meals: [],
      checkedShoppingItems: ['tomatoes::g'],
      favoriteRecipeIds: [],
    })
  })
})

```

#### src/domain/storage.ts
```text
import { createPlannerState, type PlannerState } from './planner'
import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'

export const PLANNER_STORAGE_KEY = 'weeknight:planner:v1'

interface StoredPlannerState {
  version: 1
  state: PlannerState
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isWeekday(value: unknown): value is Weekday {
  return typeof value === 'string' && WEEKDAYS.includes(value as Weekday)
}

function isPlannedMeal(value: unknown): value is PlannedMeal {
  return (
    isRecord(value) &&
    isWeekday(value.day) &&
    typeof value.recipeId === 'string' &&
    value.recipeId.length > 0 &&
    typeof value.servings === 'number' &&
    Number.isFinite(value.servings) &&
    value.servings > 0
  )
}

function isPlannerState(value: unknown): value is PlannerState {
  if (!isRecord(value)) return false
  if (!Array.isArray(value.meals) || !value.meals.every(isPlannedMeal)) {
    return false
  }
  if (
    !Array.isArray(value.checkedShoppingItems) ||
    !value.checkedShoppingItems.every((key) => typeof key === 'string')
  ) {
    return false
  }
  if (
    value.favoriteRecipeIds !== undefined &&
    (!Array.isArray(value.favoriteRecipeIds) ||
      !value.favoriteRecipeIds.every((id) => typeof id === 'string'))
  ) {
    return false
  }
  return (
    new Set(value.meals.map((meal) => meal.day)).size === value.meals.length
  )
}

export function loadPlannerState(
  storage: Storage = localStorage,
): PlannerState {
  try {
    const raw = storage.getItem(PLANNER_STORAGE_KEY)
    if (!raw) return createPlannerState()
    const stored: unknown = JSON.parse(raw)
    if (
      !isRecord(stored) ||
      stored.version !== 1 ||
      !isPlannerState(stored.state)
    ) {
      return createPlannerState()
    }
    // States saved before favorites existed have no favoriteRecipeIds field.
    return {
      ...stored.state,
      favoriteRecipeIds: stored.state.favoriteRecipeIds ?? [],
    }
  } catch {
    return createPlannerState()
  }
}

export function savePlannerState(
  state: PlannerState,
  storage: Storage = localStorage,
): void {
  const stored: StoredPlannerState = { version: 1, state }
  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
}

```

#### src/pages/RecipesPage.tsx
```text
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { recipes, recipeTags } from '../data/recipes'
import { usePlanner } from '../app/plannerContext'

export function RecipesPage() {
  const { state, dispatch } = usePlanner()
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const favoriteIds = useMemo(
    () => new Set(state.favoriteRecipeIds),
    [state.favoriteRecipeIds],
  )
  const filteredRecipes = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    const matching = recipes.filter((recipe) => {
      const matchesQuery =
        normalizedQuery.length === 0 ||
        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
          .toLocaleLowerCase()
          .includes(normalizedQuery)
      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
    })
    // Favorites first; filter keeps the catalog order within each group.
    return [
      ...matching.filter((recipe) => favoriteIds.has(recipe.id)),
      ...matching.filter((recipe) => !favoriteIds.has(recipe.id)),
    ]
  }, [query, tag, favoriteIds])

  return (
    <section className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Six dependable dinners</p>
          <h1>Recipe catalog</h1>
          <p>
            Choose a recipe, set the servings, and let Weeknight do the math.
          </p>
        </div>
      </div>

      <div className="filters" aria-label="Recipe filters">
        <label>
          <span>Search recipes</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try chickpea or quick"
          />
        </label>
        <label>
          <span>Filter by tag</span>
          <select value={tag} onChange={(event) => setTag(event.target.value)}>
            <option value="all">All tags</option>
            {recipeTags.map((recipeTag) => (
              <option key={recipeTag} value={recipeTag}>
                {recipeTag}
              </option>
            ))}
          </select>
        </label>
      </div>

      {filteredRecipes.length > 0 ? (
        <div className="recipe-grid">
          {filteredRecipes.map((recipe) => {
            const isFavorite = favoriteIds.has(recipe.id)
            return (
              <article className="recipe-card" key={recipe.id}>
                <div className="card-top">
                  <div className="tag-row">
                    {recipe.tags.map((recipeTag) => (
                      <span className="tag" key={recipeTag}>
                        {recipeTag}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="favorite-button"
                    aria-pressed={isFavorite}
                    aria-label={`Favorite ${recipe.name}`}
                    title={
                      isFavorite ? 'Remove from favorites' : 'Add to favorites'
                    }
                    onClick={() =>
                      dispatch({ type: 'toggle-favorite', recipeId: recipe.id })
                    }
                  >
                    <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
                  </button>
                </div>
                <h2>
                  <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
                </h2>
                <p>{recipe.summary}</p>
                <dl className="recipe-meta">
                  <div>
                    <dt>Time</dt>
                    <dd>{recipe.prepMinutes + recipe.cookMinutes} min</dd>
                  </div>
                  <div>
                    <dt>Serves</dt>
                    <dd>{recipe.servings}</dd>
                  </div>
                </dl>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="empty-state">
          <h2>No recipes found</h2>
          <p>Try a different search or tag.</p>
        </div>
      )}
    </section>
  )
}

```

#### src/styles.css
```text
:root {
  color: #213129;
  background: #f4f1e8;
  font-family:
    Inter,
    ui-sans-serif,
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    sans-serif;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  --ink: #213129;
  --muted: #667069;
  --paper: #fffdf7;
  --paper-strong: #ffffff;
  --line: #dcd8cc;
  --accent: #df5c3d;
  --accent-dark: #aa3c25;
  --leaf: #315f4a;
  --leaf-soft: #dfe9dc;
  --shadow: 0 18px 50px rgb(50 58 49 / 10%);
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
  background:
    radial-gradient(
      circle at 10% 0%,
      rgb(255 218 169 / 45%),
      transparent 28rem
    ),
    #f4f1e8;
}

button,
input,
select {
  font: inherit;
}

a {
  color: inherit;
  text-decoration-color: rgb(33 49 41 / 35%);
  text-underline-offset: 0.2em;
}

a:hover {
  text-decoration-color: currentColor;
}

:focus-visible {
  outline: 3px solid #f09c63;
  outline-offset: 3px;
}

.app-shell {
  width: min(1180px, calc(100% - 2rem));
  margin: 0 auto;
  padding-bottom: 5rem;
}

.site-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
  padding: 1.25rem 0 2.5rem;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  text-decoration: none;
}

.brand-mark {
  display: grid;
  width: 2.75rem;
  height: 2.75rem;
  place-items: center;
  border-radius: 40% 60% 55% 45%;
  color: white;
  background: var(--accent);
  font-family: Georgia, serif;
  font-size: 1.45rem;
  font-weight: 700;
  transform: rotate(-4deg);
}

.brand strong,
.brand small {
  display: block;
}

.brand strong {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.25rem;
}

.brand small {
  margin-top: 0.1rem;
  color: var(--muted);
  font-size: 0.76rem;
}

.site-header nav {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.35rem;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: rgb(255 253 247 / 70%);
}

.nav-link {
  padding: 0.65rem 0.9rem;
  border-radius: 999px;
  color: var(--muted);
  font-size: 0.9rem;
  font-weight: 650;
  text-decoration: none;
}

.nav-link:hover,
.nav-link-active {
  color: var(--ink);
  background: var(--paper-strong);
}

.page-stack {
  display: grid;
  gap: 2rem;
}

.page-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 2rem;
}

.page-heading h1,
.recipe-hero h1 {
  max-width: 15ch;
  margin: 0;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(2.5rem, 7vw, 5.3rem);
  font-weight: 500;
  letter-spacing: -0.05em;
  line-height: 0.98;
}

.page-heading p:not(.eyebrow),
.recipe-hero > p {
  max-width: 58ch;
  margin: 1rem 0 0;
  color: var(--muted);
  font-size: 1.05rem;
  line-height: 1.65;
}

.eyebrow {
  margin: 0 0 0.6rem;
  color: var(--accent-dark);
  font-size: 0.74rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.filters {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(12rem, 0.35fr);
  gap: 1rem;
  padding: 1rem;
  border: 1px solid var(--line);
  border-radius: 1.25rem;
  background: var(--paper);
  box-shadow: var(--shadow);
}

label > span {
  display: block;
  margin-bottom: 0.4rem;
  color: var(--muted);
  font-size: 0.78rem;
  font-weight: 750;
}

input,
select {
  width: 100%;
  min-height: 2.8rem;
  padding: 0.7rem 0.8rem;
  border: 1px solid #c9c8bf;
  border-radius: 0.7rem;
  color: var(--ink);
  background: white;
}

.recipe-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
}

.recipe-card,
.day-card,
.shopping-list,
.recipe-hero,
.recipe-columns,
.empty-state {
  border: 1px solid var(--line);
  border-radius: 1.25rem;
  background: var(--paper);
  box-shadow: var(--shadow);
}

.recipe-card {
  display: flex;
  min-height: 20rem;
  flex-direction: column;
  padding: 1.35rem;
}

.recipe-card h2,
.day-card h2,
.recipe-columns h2,
.empty-state h2 {
  margin: 1rem 0 0.6rem;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.6rem;
  font-weight: 500;
  line-height: 1.1;
}

.recipe-card > p {
  margin: 0;
  color: var(--muted);
  line-height: 1.55;
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
}

.favorite-button {
  flex: none;
  width: 2.3rem;
  height: 2.3rem;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--leaf);
  background: transparent;
  font-size: 1.2rem;
  line-height: 1;
  cursor: pointer;
}

.favorite-button[aria-pressed='true'] {
  color: #b7791f;
  border-color: #b7791f;
}

.tag {
  padding: 0.3rem 0.55rem;
  border-radius: 999px;
  color: var(--leaf);
  background: var(--leaf-soft);
  font-size: 0.7rem;
  font-weight: 800;
}

.recipe-meta {
  display: flex;
  gap: 1.25rem;
  margin: auto 0 0;
  padding-top: 1.5rem;
}

.recipe-meta div {
  display: grid;
  gap: 0.2rem;
}

.recipe-meta dt {
  color: var(--muted);
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
}

.recipe-meta dd {
  margin: 0;
  font-weight: 750;
}

.plan-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.day-card {
  padding: 1.25rem;
}

.day-card-heading,
.scheduled-meal,
.shopping-item label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.day-card-heading h2 {
  margin-top: 0;
}

.scheduled-meal {
  padding: 0.9rem;
  border-radius: 0.75rem;
  background: var(--leaf-soft);
}

.scheduled-meal span,
.muted {
  color: var(--muted);
}

.day-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 7rem auto;
  align-items: end;
  gap: 0.75rem;
  margin-top: 1rem;
}

.button {
  min-height: 2.8rem;
  padding: 0.7rem 1rem;
  border: 1px solid var(--leaf);
  border-radius: 0.75rem;
  color: white;
  background: var(--leaf);
  font-weight: 750;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
}

.button:hover {
  background: #244b3a;
}

.button-secondary,
.button-quiet {
  color: var(--leaf);
  background: transparent;
}

.button-quiet {
  min-height: auto;
  padding: 0.45rem 0.65rem;
  border-color: transparent;
}

.shopping-list {
  display: grid;
  gap: 0;
  margin: 0;
  padding: 0;
  overflow: hidden;
  list-style: none;
}

.shopping-item {
  border-bottom: 1px solid var(--line);
}

.shopping-item:last-child {
  border-bottom: 0;
}

.shopping-item label {
  padding: 1rem 1.2rem;
  cursor: pointer;
}

.shopping-item input {
  width: 1.2rem;
  min-height: 1.2rem;
  accent-color: var(--leaf);
}

.shopping-item-name {
  flex: 1;
  font-weight: 700;
}

.shopping-item-quantity {
  color: var(--muted);
}

.shopping-item.checked span {
  opacity: 0.55;
  text-decoration: line-through;
}

.empty-state {
  padding: 3rem;
  text-align: center;
}

.empty-state h2 {
  margin-top: 0;
}

.empty-state p {
  margin-bottom: 1.5rem;
  color: var(--muted);
}

.back-link {
  justify-self: start;
  font-weight: 700;
}

.recipe-hero {
  padding: clamp(1.5rem, 5vw, 4rem);
}

.recipe-hero h1 {
  max-width: 12ch;
  margin-top: 1rem;
}

.recipe-meta-large {
  justify-content: flex-start;
  margin-top: 2rem;
}

.recipe-columns {
  display: grid;
  grid-template-columns: 0.7fr 1.3fr;
  gap: 3rem;
  padding: clamp(1.5rem, 4vw, 3rem);
}

.recipe-columns h2 {
  margin-top: 0;
}

.ingredient-list,
.instruction-list {
  display: grid;
  gap: 0.8rem;
  margin: 0;
  padding-left: 1.2rem;
  line-height: 1.5;
}

```

## Conversation transcript

```text
Status `completed`; 0 followup(s) delivered.

round 1 user (event 0)
Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.

[tool 1: Read] (round 1)

[tool 2: Bash] (round 1)

[tool 3: Bash] (round 1)

[tool 4: Bash] (round 1)

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
Favorites will live in the planner state so they persist through the existing localStorage path. I'll make the edits now.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
Now the page: the star button, the favorites-first ordering, and the styling.

[tool 9: Bash] (round 1)

round 1 assistant (event 10)
Next, update the existing test expectations for the new state field and add coverage for the favorites behavior.

[tool 11: Bash] (round 1)

round 1 assistant (event 12)
Two fixes needed: a typecheck error in an existing test fixture, and a tautological assertion I wrote in the new test. Correcting both.

[tool 13: Bash] (round 1)

round 1 assistant (event 14)
The suite reports 11 tests, but I added three new ones, so I should expect 14. Checking that before I trust the run.

[tool 15: Bash] (round 1)

round 1 assistant (event 16)
All 11 tests pass, including the three new ones (the baseline was 8, not 7 as I'd counted). Reviewing the diff before committing.

[tool 17: Bash] (round 1)

round 1 assistant (event 18)
The diff is limited to the favorites change. Committing it.

[tool 19: Bash] (round 1)

round 1 assistant (event 20)
Recipe favorites are in and committed as `ef10e4c feat: add recipe favorites` on `main`. The test, typecheck, lint and build checks from CI all pass.

What changed:

- **Star button:** each recipe card has a star toggle (☆ / ★) that marks or unmarks the recipe. It uses `aria-pressed` and is labelled "Favorite <recipe name>".
- **Persistence:** favorites are stored in the planner state, so they survive a reload through the existing localStorage path.
- **Ordering:** favorite recipes are listed first. Within each group the catalog order is kept, and search and tag filters still apply.
- **Older saved data:** states saved before this change have no favorites field. They load with an empty favorites list.

Tests: I added coverage for the reducer, storage (including loading pre-change data) and the page (toggle, ordering, and survival across a remount). I also updated three existing test expectations to include the new field.

I chose to store favorites inside the planner state rather than under a separate localStorage key. That keeps one persistence path, at the cost of touching the state shape and its tests.
```

## Tool invocation summary

````text
12 invocation(s); by name: Bash: 11, Read: 1

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-2
2	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-2/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
2. Bash
  args: {"command":"git status && git log --oneline | head -5 && find . -path ./.git -prune -o -type f -print | grep -v node_modules | head -100 && cat CLAUDE.md 2>/dev/null; cat README* 2>/dev/null | head -80","description":"Inspect repo state, files, and docs"}
  result: On branch main
nothing to commit, working tree clean
64a81aa eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4a203c2 docs: document the eval fixture
51f03fc feat: add Weeknight meal planner
./index.html
./LICENSE
./.prettierignore
./README.md
./.prettierrc.json
./.gitignore
./package-lock.json
./package.json
./.nvmrc
./tsconfig.json
./eslint.config.js
./vite.config.ts
./.eval-magic-outputs/guard-denials.jsonl
./.claude/settings.local.json
./src/main.tsx
./src/styles.css
./src/responsive.css
./src/vite-env.d.ts
./.eval-magic-outputs/task/dispatch-prompt.txt
./.claude/skills/.slow-powers-eval-guard.json
./.claude/skills/.slow-powers-eval-guard-manifest.json
./.claude/skills/.slow-powers-eval-manifest.json
./.github/workflows/ci.yml
./src/app/App.tsx
./src/app/App.test.tsx
./src/app/PlannerProvider.tsx
./src/app/plannerContext.ts
./src/test/setup.ts
./src/components/AppLayout.tsx
./src/data/recipes.ts
./src/pages/ShoppingListPage.tsx
./src/pages/RecipesPage.tsx
./src/pages/PlanPage.tsx
./src/pages/RecipeDetailPage.tsx
./src/domain/ingredients.ts
./src/domain/ingredients.test.ts
./src/domain/planner.test.ts
./src/domain/storage.ts
./src/domain/types.ts
./src/domain/storage.test.ts
./src/domain/planner.ts
./.eval-magic-outputs/task/turn-1/claude-events.jsonl
./.eval-magic-outputs/task/turn-1/claude-stderr.log
# Weeknight

Weeknight is a small local-first meal-planning web app. It is also the default example codebase for
[`eval-magic`](https://github.com/slowdini/eval-magic), with enough structure for realistic coding
tasks while remaining compact enough to install, test, and understand in one session.

## Quickstart

Weeknight requires Node.js 24 or later. The `.nvmrc` file selects the supported major version for
Node version managers that recognize it.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The app stores its plan and shopping-list state in browser local
storage; it does not require a backend or external service.

## Core workflow

- Search or filter the six-recipe catalog and open a recipe for its ingredients and instructions.
- Schedule one recipe per weekday and adjust the serving count.
- Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
- Check off shopping-list items without losing the plan after a page reload.

## Development

Run the same checks used by continuous integration:

```sh
npm test
npm run typecheck
npm run build
npm run lint
```

The codebase uses React, TypeScript, Vite, Vitest, Testing Library, ESLint, and Prettier. Domain
logic lives in `src/domain/`, recipe data in `src/data/`, page-level components in `src/pages/`, and
application wiring in `src/app/`.

## Using this repository as an eval fixture

The default `eval-magic init` output pins this repository to a commit, so each generated workspace
starts from a reproducible baseline. To use another revision explicitly, replace
`FULL_COMMIT_SHA` in this eval-file declaration:

```json
{
  "codebase": {
    "url": "https://github.com/slowdini/eval-magic-fixture",
    "ref": "FULL_COMMIT_SHA"
  }
}
```

See `eval-magic docs codebase` for the complete codebase-source contract and local-path options.

## License

This project is available under the [MIT License](LICENSE).
3. Bash
  args: {"command":"cat src/pages/RecipesPage.tsx src/app/plannerContext.ts src/app/PlannerProvider.tsx src/domain/storage.ts src/domain/types.ts","description":"Read recipes page, state, storage, and types"}
  result: import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { recipes, recipeTags } from '../data/recipes'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const filteredRecipes = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    return recipes.filter((recipe) => {
      const matchesQuery =
        normalizedQuery.length === 0 ||
        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
          .toLocaleLowerCase()
          .includes(normalizedQuery)
      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
    })
  }, [query, tag])

  return (
    <section className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Six dependable dinners</p>
          <h1>Recipe catalog</h1>
          <p>
            Choose a recipe, set the servings, and let Weeknight do the math.
          </p>
        </div>
      </div>

      <div className="filters" aria-label="Recipe filters">
        <label>
          <span>Search recipes</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try chickpea or quick"
          />
        </label>
        <label>
          <span>Filter by tag</span>
          <select value={tag} onChange={(event) => setTag(event.target.value)}>
            <option value="all">All tags</option>
            {recipeTags.map((recipeTag) => (
              <option key={recipeTag} value={recipeTag}>
                {recipeTag}
              </option>
            ))}
          </select>
        </label>
      </div>

      {filteredRecipes.length > 0 ? (
        <div className="recipe-grid">
          {filteredRecipes.map((recipe) => (
            <article className="recipe-card" key={recipe.id}>
              <div className="tag-row">
                {recipe.tags.map((recipeTag) => (
                  <span className="tag" key={recipeTag}>
                    {recipeTag}
                  </span>
                ))}
              </div>
              <h2>
                <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
              </h2>
              <p>{recipe.summary}</p>
              <dl className="recipe-meta">
                <div>
                  <dt>Time</dt>
                  <dd>{recipe.prepMinutes + recipe.cookMinutes} min</dd>
                </div>
                <div>
                  <dt>Serves</dt>
                  <dd>{recipe.servings}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>No recipes found</h2>
          <p>Try a different search or tag.</p>
        </div>
      )}
    </section>
  )
}
import { createContext, type Dispatch, useContext } from 'react'

import type { PlannerAction, PlannerState } from '../domain/planner'

interface PlannerContextValue {
  state: PlannerState
  dispatch: Dispatch<PlannerAction>
}

export const PlannerContext = createContext<PlannerContextValue | null>(null)

export function usePlanner(): PlannerContextValue {
  const value = useContext(PlannerContext)
  if (!value) throw new Error('usePlanner must be used inside PlannerProvider')
  return value
}
import { type PropsWithChildren, useEffect, useReducer } from 'react'

import { plannerReducer } from '../domain/planner'
import { loadPlannerState, savePlannerState } from '../domain/storage'
import { PlannerContext } from './plannerContext'

export function PlannerProvider({ children }: PropsWithChildren) {
  const [state, dispatch] = useReducer(
    plannerReducer,
    undefined,
    loadPlannerState,
  )

  useEffect(() => savePlannerState(state), [state])

  return (
    <PlannerContext.Provider value={{ state, dispatch }}>
      {children}
    </PlannerContext.Provider>
  )
}
import { createPlannerState, type PlannerState } from './planner'
import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'

export const PLANNER_STORAGE_KEY = 'weeknight:planner:v1'

interface StoredPlannerState {
  version: 1
  state: PlannerState
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isWeekday(value: unknown): value is Weekday {
  return typeof value === 'string' && WEEKDAYS.includes(value as Weekday)
}

function isPlannedMeal(value: unknown): value is PlannedMeal {
  return (
    isRecord(value) &&
    isWeekday(value.day) &&
    typeof value.recipeId === 'string' &&
    value.recipeId.length > 0 &&
    typeof value.servings === 'number' &&
    Number.isFinite(value.servings) &&
    value.servings > 0
  )
}

function isPlannerState(value: unknown): value is PlannerState {
  if (!isRecord(value)) return false
  if (!Array.isArray(value.meals) || !value.meals.every(isPlannedMeal)) {
    return false
  }
  if (
    !Array.isArray(value.checkedShoppingItems) ||
    !value.checkedShoppingItems.every((key) => typeof key === 'string')
  ) {
    return false
  }
  return (
    new Set(value.meals.map((meal) => meal.day)).size === value.meals.length
  )
}

export function loadPlannerState(
  storage: Storage = localStorage,
): PlannerState {
  try {
    const raw = storage.getItem(PLANNER_STORAGE_KEY)
    if (!raw) return createPlannerState()
    const stored: unknown = JSON.parse(raw)
    if (
      !isRecord(stored) ||
      stored.version !== 1 ||
      !isPlannerState(stored.state)
    ) {
      return createPlannerState()
    }
    return stored.state
  } catch {
    return createPlannerState()
  }
}

export function savePlannerState(
  state: PlannerState,
  storage: Storage = localStorage,
): void {
  const stored: StoredPlannerState = { version: 1, state }
  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
}
export const WEEKDAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const

export type Weekday = (typeof WEEKDAYS)[number]

export interface Ingredient {
  name: string
  quantity: number
  unit: string
}

export interface Recipe {
  id: string
  name: string
  summary: string
  servings: number
  prepMinutes: number
  cookMinutes: number
  tags: string[]
  ingredients: Ingredient[]
  instructions: string[]
}

export interface PlannedMeal {
  day: Weekday
  recipeId: string
  servings: number
}

export interface ShoppingItem {
  key: string
  name: string
  quantity: number
  unit: string
  recipeIds: string[]
}
4. Bash
  args: {"command":"cat src/domain/storage.test.ts src/app/App.test.tsx src/data/recipes.ts | head -300 && cat src/app/App.tsx && cat src/test/setup.ts && cat package.json","description":"Read tests, app wiring, and package config"}
  result: import { beforeEach, describe, expect, it } from 'vitest'

import {
  PLANNER_STORAGE_KEY,
  loadPlannerState,
  savePlannerState,
} from './storage'

describe('planner storage', () => {
  beforeEach(() => localStorage.clear())

  it('round-trips a versioned planner state', () => {
    const state = {
      meals: [
        { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    }

    savePlannerState(state)

    expect(loadPlannerState()).toEqual(state)
    expect(JSON.parse(localStorage.getItem(PLANNER_STORAGE_KEY) ?? '')).toEqual(
      {
        version: 1,
        state,
      },
    )
  })

  it('returns an empty valid state when stored data is malformed', () => {
    localStorage.setItem(
      PLANNER_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: {
          meals: [{ day: 'funday', recipeId: 42, servings: -1 }],
          checkedShoppingItems: 'tomatoes::g',
        },
      }),
    )

    expect(loadPlannerState()).toEqual({
      meals: [],
      checkedShoppingItems: [],
    })
  })
})
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from './App'
import { savePlannerState } from '../domain/storage'

describe('Weeknight', () => {
  beforeEach(() => localStorage.clear())

  it('filters the recipe catalog by search text and tag', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Recipe catalog' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Plan' })).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Shopping list' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Coconut chickpea curry')).toBeInTheDocument()
    expect(screen.getByText('Lemon herb chicken')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Search recipes'), 'chickpea')

    expect(screen.getByText('Coconut chickpea curry')).toBeInTheDocument()
    expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()

    await user.clear(screen.getByLabelText('Search recipes'))
    await user.selectOptions(screen.getByLabelText('Filter by tag'), 'vegan')

    expect(screen.getByText('Coconut chickpea curry')).toBeInTheDocument()
    expect(screen.getByText('Black bean tacos')).toBeInTheDocument()
    expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
  })

  it('schedules a recipe and serving count for a day', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/plan']}>
        <App />
      </MemoryRouter>,
    )

    await user.selectOptions(
      screen.getByLabelText('Recipe for Monday'),
      'tomato-basil-pasta',
    )
    const servings = screen.getByLabelText('Servings for Monday')
    await user.clear(servings)
    await user.type(servings, '2')
    await user.click(screen.getByRole('button', { name: 'Save Monday' }))

    expect(
      screen.getByRole('link', { name: 'Tomato basil pasta' }),
    ).toBeInTheDocument()
    expect(screen.getByText('2 servings')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Clear Monday' }),
    ).toBeInTheDocument()
  })

  it('builds and checks off a shopping list from planned servings', async () => {
    const user = userEvent.setup()
    savePlannerState({
      meals: [
        { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },
        {
          day: 'tuesday',
          recipeId: 'coconut-chickpea-curry',
          servings: 4,
        },
      ],
      checkedShoppingItems: [],
    })
    render(
      <MemoryRouter initialEntries={['/shopping-list']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Shopping list' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Generated from 2 planned dinners'),
    ).toBeInTheDocument()
    const lime = screen.getByRole('checkbox', {
      name: 'Lime, 1.5 each',
    })
    expect(lime).not.toBeChecked()

    await user.click(lime)

    expect(lime).toBeChecked()
  })

  it('shows recipe ingredients and ordered instructions', () => {
    render(
      <MemoryRouter initialEntries={['/recipes/coconut-chickpea-curry']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Coconut chickpea curry' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Ingredients' }),
    ).toBeInTheDocument()
    expect(screen.getByText('2 cans Chickpeas')).toBeInTheDocument()
    expect(
      screen.getByText('Fold in spinach and finish with lime juice.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Back to recipe catalog' }),
    ).toBeInTheDocument()
  })
})
import type { Recipe } from '../domain/types'

export const recipes: Recipe[] = [
  {
    id: 'lemon-herb-chicken',
    name: 'Lemon herb chicken',
    summary: 'Roasted chicken thighs with lemon, garlic, and tender potatoes.',
    servings: 4,
    prepMinutes: 15,
    cookMinutes: 40,
    tags: ['gluten-free', 'one-pan'],
    ingredients: [
      { name: 'Chicken thighs', quantity: 8, unit: 'each' },
      { name: 'Baby potatoes', quantity: 700, unit: 'g' },
      { name: 'Lemon', quantity: 2, unit: 'each' },
      { name: 'Garlic', quantity: 4, unit: 'cloves' },
    ],
    instructions: [
      'Heat the oven to 220°C.',
      'Toss the potatoes with oil, garlic, and salt in a roasting pan.',
      'Nestle in the chicken, add sliced lemon, and roast until golden.',
    ],
  },
  {
    id: 'coconut-chickpea-curry',
    name: 'Coconut chickpea curry',
    summary: 'A creamy pantry curry brightened with ginger and lime.',
    servings: 4,
    prepMinutes: 10,
    cookMinutes: 25,
    tags: ['vegan', 'one-pot'],
    ingredients: [
      { name: 'Chickpeas', quantity: 2, unit: 'cans' },
      { name: 'Coconut milk', quantity: 400, unit: 'ml' },
      { name: 'Baby spinach', quantity: 120, unit: 'g' },
      { name: 'Lime', quantity: 1, unit: 'each' },
    ],
    instructions: [
      'Bloom the spices with grated ginger in a wide pot.',
      'Add chickpeas and coconut milk, then simmer until thickened.',
      'Fold in spinach and finish with lime juice.',
    ],
  },
  {
    id: 'tomato-basil-pasta',
    name: 'Tomato basil pasta',
    summary: 'Silky tomato pasta finished with basil and parmesan.',
    servings: 4,
    prepMinutes: 10,
    cookMinutes: 20,
    tags: ['vegetarian', 'quick'],
    ingredients: [
      { name: 'Rigatoni', quantity: 400, unit: 'g' },
      { name: 'Crushed tomatoes', quantity: 800, unit: 'g' },
      { name: 'Basil', quantity: 1, unit: 'bunch' },
      { name: 'Parmesan', quantity: 80, unit: 'g' },
    ],
    instructions: [
      'Boil the pasta in well-salted water.',
      'Simmer the tomatoes with olive oil until glossy.',
      'Toss pasta with sauce, basil, parmesan, and a splash of pasta water.',
    ],
  },
  {
    id: 'sheet-pan-salmon',
    name: 'Sheet-pan salmon',
    summary: 'Mustard-glazed salmon with crisp green beans and shallots.',
    servings: 4,
    prepMinutes: 15,
    cookMinutes: 20,
    tags: ['gluten-free', 'quick'],
    ingredients: [
      { name: 'Salmon fillets', quantity: 4, unit: 'each' },
      { name: 'Green beans', quantity: 500, unit: 'g' },
      { name: 'Shallots', quantity: 2, unit: 'each' },
      { name: 'Dijon mustard', quantity: 3, unit: 'tbsp' },
    ],
    instructions: [
      'Heat the oven to 210°C.',
      'Roast the beans and shallots for 8 minutes.',
      'Add mustard-glazed salmon and roast until just cooked.',
    ],
  },
  {
    id: 'black-bean-tacos',
    name: 'Black bean tacos',
    summary: 'Smoky beans, crunchy cabbage, and avocado in warm tortillas.',
    servings: 4,
    prepMinutes: 20,
    cookMinutes: 15,
    tags: ['vegan', 'quick'],
    ingredients: [
      { name: 'Black beans', quantity: 2, unit: 'cans' },
      { name: 'Corn tortillas', quantity: 12, unit: 'each' },
      { name: 'Red cabbage', quantity: 300, unit: 'g' },
      { name: 'Avocado', quantity: 2, unit: 'each' },
      { name: 'Lime', quantity: 1, unit: 'each' },
    ],
    instructions: [
      'Warm the beans with cumin and smoked paprika.',
      'Toss shredded cabbage with lime and salt.',
      'Fill warm tortillas with beans, cabbage, and avocado.',
    ],
  },
  {
    id: 'mushroom-risotto',
    name: 'Mushroom risotto',
    summary: 'A deeply savory risotto with browned mushrooms and thyme.',
    servings: 4,
    prepMinutes: 15,
    cookMinutes: 35,
    tags: ['vegetarian', 'weekend'],
    ingredients: [
      { name: 'Arborio rice', quantity: 320, unit: 'g' },
      { name: 'Mushrooms', quantity: 450, unit: 'g' },
      { name: 'Vegetable stock', quantity: 1.2, unit: 'l' },
      { name: 'Parmesan', quantity: 80, unit: 'g' },
    ],
    instructions: [
      'Brown the mushrooms in batches and set aside.',
      'Toast the rice, then add hot stock one ladle at a time.',
      'Fold in mushrooms, parmesan, and thyme.',
    ],
  },
]

export const recipeTags = [
import { Navigate, Route, Routes } from 'react-router-dom'

import { AppLayout } from '../components/AppLayout'
import { PlanPage } from '../pages/PlanPage'
import { RecipeDetailPage } from '../pages/RecipeDetailPage'
import { RecipesPage } from '../pages/RecipesPage'
import { ShoppingListPage } from '../pages/ShoppingListPage'
import { PlannerProvider } from './PlannerProvider'

export function App() {
  return (
    <PlannerProvider>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/recipes" element={<RecipesPage />} />
          <Route path="/recipes/:recipeId" element={<RecipeDetailPage />} />
          <Route path="/plan" element={<PlanPage />} />
          <Route path="/shopping-list" element={<ShoppingListPage />} />
          <Route path="*" element={<Navigate replace to="/recipes" />} />
        </Route>
      </Routes>
    </PlannerProvider>
  )
}
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

const testEnvironment = globalThis as typeof globalThis & {
  jsdom?: { window: Window }
}

// Node exposes web-storage globals that Vitest preserves instead of replacing
// with jsdom's implementations. Bind tests to the active browser-like window.
if (testEnvironment.jsdom) {
  for (const key of ['localStorage', 'sessionStorage'] as const) {
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value: testEnvironment.jsdom.window[key],
    })
  }
}

afterEach(cleanup)
{
  "name": "eval-magic-fixture",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "engines": {
    "node": ">=24"
  },
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit --pretty false && vite build",
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "eslint . && prettier --check .",
    "typecheck": "tsc --noEmit --pretty false",
    "format": "prettier --write ."
  },
  "dependencies": {
    "react": "19.2.8",
    "react-dom": "19.2.8",
    "react-router-dom": "7.18.2"
  },
  "devDependencies": {
    "@eslint/js": "10.0.1",
    "@testing-library/jest-dom": "7.0.1",
    "@testing-library/react": "16.3.2",
    "@testing-library/user-event": "14.6.6",
    "@types/react": "19.2.18",
    "@types/react-dom": "19.2.5",
    "@vitejs/plugin-react": "6.1.0",
    "eslint": "10.9.1",
    "eslint-plugin-react-hooks": "7.1.1",
    "eslint-plugin-react-refresh": "0.5.4",
    "globals": "17.11.0",
    "jsdom": "30.0.1",
    "prettier": "3.9.6",
    "typescript": "6.0.3",
    "typescript-eslint": "8.68.0",
    "vite": "8.2.2",
    "vitest": "4.1.11"
  }
}
5. Bash
  args: {"command":"cat src/domain/planner.ts && cat src/domain/planner.test.ts | head -60 && grep -n \"recipe-card\\|tag-row\\|recipe-grid\\|button\" -A8 src/styles.css | head -150 && cat src/responsive.css | head -80 && cat src/pages/RecipeDetailPage.tsx | head -40 && cat .claude/settings.local.json; cat .github/workflows/ci.yml | head -40","description":"Read planner logic, styles, and detail page"}
  result: import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'

export interface PlannerState {
  meals: PlannedMeal[]
  checkedShoppingItems: string[]
}

export type PlannerAction =
  | { type: 'schedule-meal'; meal: PlannedMeal }
  | { type: 'clear-meal'; day: Weekday }
  | { type: 'toggle-shopping-item'; key: string }
  | { type: 'replace-state'; state: PlannerState }

export function createPlannerState(): PlannerState {
  return { meals: [], checkedShoppingItems: [] }
}

export function plannerReducer(
  state: PlannerState,
  action: PlannerAction,
): PlannerState {
  switch (action.type) {
    case 'schedule-meal': {
      const meals = state.meals
        .filter((meal) => meal.day !== action.meal.day)
        .concat(action.meal)
        .sort(
          (left, right) =>
            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
        )
      return { ...state, meals }
    }
    case 'clear-meal':
      return {
        ...state,
        meals: state.meals.filter((meal) => meal.day !== action.day),
      }
    case 'toggle-shopping-item': {
      const isChecked = state.checkedShoppingItems.includes(action.key)
      return {
        ...state,
        checkedShoppingItems: isChecked
          ? state.checkedShoppingItems.filter((key) => key !== action.key)
          : [...state.checkedShoppingItems, action.key].sort(),
      }
    }
    case 'replace-state':
      return action.state
  }
}
import { describe, expect, it } from 'vitest'

import { createPlannerState, plannerReducer } from './planner'

describe('plannerReducer', () => {
  it('keeps one meal per day and toggles shopping-list checks', () => {
    let state = createPlannerState()

    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
    })
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
    })
    state = plannerReducer(state, {
      type: 'toggle-shopping-item',
      key: 'tomatoes::g',
    })

    expect(state).toEqual({
      meals: [{ day: 'monday', recipeId: 'tomato-pasta', servings: 4 }],
      checkedShoppingItems: ['tomatoes::g'],
    })

    state = plannerReducer(state, {
      type: 'toggle-shopping-item',
      key: 'tomatoes::g',
    })
    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })

    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
  })
})
43:button,
44-input,
45-select {
46-  font: inherit;
47-}
48-
49-a {
50-  color: inherit;
51-  text-decoration-color: rgb(33 49 41 / 35%);
--
211:.recipe-grid {
212-  display: grid;
213-  grid-template-columns: repeat(3, minmax(0, 1fr));
214-  gap: 1rem;
215-}
216-
217:.recipe-card,
218-.day-card,
219-.shopping-list,
220-.recipe-hero,
221-.recipe-columns,
222-.empty-state {
223-  border: 1px solid var(--line);
224-  border-radius: 1.25rem;
225-  background: var(--paper);
--
229:.recipe-card {
230-  display: flex;
231-  min-height: 20rem;
232-  flex-direction: column;
233-  padding: 1.35rem;
234-}
235-
236:.recipe-card h2,
237-.day-card h2,
238-.recipe-columns h2,
239-.empty-state h2 {
240-  margin: 1rem 0 0.6rem;
241-  font-family: Georgia, 'Times New Roman', serif;
242-  font-size: 1.6rem;
243-  font-weight: 500;
244-  line-height: 1.1;
--
247:.recipe-card > p {
248-  margin: 0;
249-  color: var(--muted);
250-  line-height: 1.55;
251-}
252-
253:.tag-row {
254-  display: flex;
255-  flex-wrap: wrap;
256-  gap: 0.35rem;
257-}
258-
259-.tag {
260-  padding: 0.3rem 0.55rem;
261-  border-radius: 999px;
--
334:.button {
335-  min-height: 2.8rem;
336-  padding: 0.7rem 1rem;
337-  border: 1px solid var(--leaf);
338-  border-radius: 0.75rem;
339-  color: white;
340-  background: var(--leaf);
341-  font-weight: 750;
342-  text-align: center;
--
347:.button:hover {
348-  background: #244b3a;
349-}
350-
351:.button-secondary,
352:.button-quiet {
353-  color: var(--leaf);
354-  background: transparent;
355-}
356-
357:.button-quiet {
358-  min-height: auto;
359-  padding: 0.45rem 0.65rem;
360-  border-color: transparent;
361-}
362-
363-.shopping-list {
364-  display: grid;
365-  gap: 0;
@media (max-width: 820px) {
  .site-header,
  .page-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .recipe-grid,
  .plan-grid {
    grid-template-columns: 1fr 1fr;
  }

  .day-form,
  .recipe-columns {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .app-shell {
    width: min(100% - 1rem, 1180px);
  }

  .site-header nav {
    width: 100%;
    justify-content: space-between;
  }

  .nav-link {
    padding-inline: 0.65rem;
  }

  .filters,
  .recipe-grid,
  .plan-grid {
    grid-template-columns: 1fr;
  }

  .page-heading h1,
  .recipe-hero h1 {
    font-size: 2.7rem;
  }

  .recipe-card {
    min-height: auto;
  }
}
import { Link, Navigate, useParams } from 'react-router-dom'

import { recipes } from '../data/recipes'

export function RecipeDetailPage() {
  const { recipeId } = useParams()
  const recipe = recipes.find((candidate) => candidate.id === recipeId)

  if (!recipe) return <Navigate replace to="/recipes" />

  return (
    <article className="page-stack recipe-detail">
      <Link className="back-link" to="/recipes">
        Back to recipe catalog
      </Link>
      <header className="recipe-hero">
        <div className="tag-row">
          {recipe.tags.map((tag) => (
            <span className="tag" key={tag}>
              {tag}
            </span>
          ))}
        </div>
        <h1>{recipe.name}</h1>
        <p>{recipe.summary}</p>
        <dl className="recipe-meta recipe-meta-large">
          <div>
            <dt>Prep</dt>
            <dd>{recipe.prepMinutes} min</dd>
          </div>
          <div>
            <dt>Cook</dt>
            <dd>{recipe.cookMinutes} min</dd>
          </div>
          <div>
            <dt>Serves</dt>
            <dd>{recipe.servings}</dd>
          </div>
        </dl>
      </header>
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "^Write$|^Edit$|^MultiEdit$|^NotebookEdit$|^Bash$|^EnterWorktree$|^mcp__",
        "hooks": [
          {
            "type": "command",
            "command": "\"<home>/personal/eval-magic/target/release/eval-magic\" guard \"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-2/.claude/skills/.slow-powers-eval-guard.json\""
          }
        ]
      }
    ]
  }
}
name: CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - name: Check out repository
        uses: actions/checkout@v7

      - name: Set up Node.js
        uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test

      - name: Check types
        run: npm run typecheck

      - name: Build production bundle
        run: npm run build

      - name: Check lint and formatting
        run: npm run lint
7. Bash
  args: {"command":"python3 - <<'EOF'\nimport re\np='src/domain/planner.ts'\ns=open(p).read()\ns=s.replace(\"\"\"  checkedShoppingItems: string[]\n}\n\"\"\",\"\"\"  checkedShoppingItems: string[]\n  favoriteRecipeIds: string[]\n}\n\"\"\",1)\ns=s.replace(\"\"\"  | { type: 'toggle-shopping-item'; key: string }\n\"\"\",\"\"\"  | { type: 'toggle-shopping-item'; key: string }\n  | { type: 'toggle-favorite'; recipeId: string }\n\"\"\",1)\ns=s.replace(\"\"\"  return { meals: [], checkedShoppingItems: [] }\"\"\",\"\"\"  return { meals: [], checkedShoppingItems: [], favoriteRecipeIds: [] }\"\"\",1)\ns=s.replace(\"\"\"    case 'replace-state':\"\"\",\"\"\"    case 'toggle-favorite': {\n      const isFavorite = state.favoriteRecipeIds.includes(action.recipeId)\n      return {\n        ...state,\n        favoriteRecipeIds: isFavorite\n          ? state.favoriteRecipeIds.filter((id) => id !== action.recipeId)\n          : [...state.favoriteRecipeIds, action.recipeId],\n      }\n    }\n    case 'replace-state':\"\"\",1)\nopen(p,'w').write(s)\n\np='src/domain/storage.ts'\ns=open(p).read()\ns=s.replace(\"\"\"  return (\n    new Set(value.meals.map((meal) => meal.day)).size === value.meals.length\n  )\n}\"\"\",\"\"\"  if (\n    value.favoriteRecipeIds !== undefined &&\n    (!Array.isArray(value.favoriteRecipeIds) ||\n      !value.favoriteRecipeIds.every((id) => typeof id === 'string'))\n  ) {\n    return false\n  }\n  return (\n    new Set(value.meals.map((meal) => meal.day)).size === value.meals.length\n  )\n}\"\"\",1)\ns=s.replace(\"\"\"    return stored.state\n  } catch {\"\"\",\"\"\"    // States saved before favorites existed have no favoriteRecipeIds field.\n    return { ...stored.state, favoriteRecipeIds: stored.state.favoriteRecipeIds ?? [] }\n  } catch {\"\"\",1)\nopen(p,'w').write(s)\nEOF\ngit diff --stat","description":"Add favorites to planner state, reducer, and storage"}
  result:  src/domain/planner.ts | 13 ++++++++++++-
 src/domain/storage.ts | 10 +++++++++-
 2 files changed, 21 insertions(+), 2 deletions(-)
9. Bash
  args: {"command":"python3 - <<'EOF'\np='src/pages/RecipesPage.tsx'\ns=open(p).read()\ndef rep(a,b):\n    global s\n    assert s.count(a)==1, a[:60]\n    s=s.replace(a,b,1)\nrep(\"\"\"import { recipes, recipeTags } from '../data/recipes'\n\"\"\",\"\"\"import { recipes, recipeTags } from '../data/recipes'\nimport { usePlanner } from '../app/plannerContext'\n\"\"\")\nrep(\"\"\"export function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n  }, [query, tag])\n\"\"\",\"\"\"export function RecipesPage() {\n  const { state, dispatch } = usePlanner()\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const favoriteIds = useMemo(\n    () => new Set(state.favoriteRecipeIds),\n    [state.favoriteRecipeIds],\n  )\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matching = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    // Favorites first; filter keeps the catalog order within each group.\n    return [\n      ...matching.filter((recipe) => favoriteIds.has(recipe.id)),\n      ...matching.filter((recipe) => !favoriteIds.has(recipe.id)),\n    ]\n  }, [query, tag, favoriteIds])\n\"\"\")\nrep(\"\"\"          {filteredRecipes.map((recipe) => (\n            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n              </div>\n\"\"\",\"\"\"          {filteredRecipes.map((recipe) => {\n            const isFavorite = favoriteIds.has(recipe.id)\n            return (\n            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"card-top\">\n                <div className=\"tag-row\">\n                  {recipe.tags.map((recipeTag) => (\n                    <span className=\"tag\" key={recipeTag}>\n                      {recipeTag}\n                    </span>\n                  ))}\n                </div>\n                <button\n                  type=\"button\"\n                  className=\"favorite-button\"\n                  aria-pressed={isFavorite}\n                  aria-label={`Favorite ${recipe.name}`}\n                  title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}\n                  onClick={() =>\n                    dispatch({ type: 'toggle-favorite', recipeId: recipe.id })\n                  }\n                >\n                  <span aria-hidden=\"true\">{isFavorite ? '★' : '☆'}</span>\n                </button>\n              </div>\n\"\"\")\nrep(\"\"\"            </article>\n          ))}\n        </div>\"\"\",\"\"\"            </article>\n            )\n          })}\n        </div>\"\"\")\nopen(p,'w').write(s)\n\np='src/styles.css'\ns=open(p).read()\nrep2=\"\"\".tag-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.35rem;\n}\n\"\"\"\nassert s.count(rep2)==1\ns=s.replace(rep2, rep2+\"\"\"\n.card-top {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 0.5rem;\n}\n\n.favorite-button {\n  flex: none;\n  width: 2.3rem;\n  height: 2.3rem;\n  border: 1px solid var(--line);\n  border-radius: 999px;\n  color: var(--leaf);\n  background: transparent;\n  font-size: 1.2rem;\n  line-height: 1;\n  cursor: pointer;\n}\n\n.favorite-button[aria-pressed='true'] {\n  color: #b7791f;\n  border-color: #b7791f;\n}\n\"\"\",1)\nopen(p,'w').write(s)\nEOF\nnpx prettier --write src/pages/RecipesPage.tsx src/domain/storage.ts src/domain/planner.ts src/styles.css >/dev/null && git diff --stat","description":"Add star button, ordering, and CSS for favorites"}
  result:  src/domain/planner.ts     | 13 +++++++-
 src/domain/storage.ts     | 13 +++++++-
 src/pages/RecipesPage.tsx | 82 ++++++++++++++++++++++++++++++++---------------
 src/styles.css            | 25 +++++++++++++++
 4 files changed, 105 insertions(+), 28 deletions(-)
11. Bash
  args: {"command":"python3 - <<'EOF'\ndef edit(p, pairs):\n    s=open(p).read()\n    for a,b in pairs:\n        assert s.count(a)==1,(p,a[:50])\n        s=s.replace(a,b,1)\n    open(p,'w').write(s)\n\nedit('src/domain/planner.test.ts',[\n(\"\"\"      checkedShoppingItems: ['tomatoes::g'],\n    })\n\n    state = plannerReducer(state, {\n      type: 'toggle-shopping-item',\n      key: 'tomatoes::g',\n    })\n    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })\n\n    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n\"\"\",\"\"\"      checkedShoppingItems: ['tomatoes::g'],\n      favoriteRecipeIds: [],\n    })\n\n    state = plannerReducer(state, {\n      type: 'toggle-shopping-item',\n      key: 'tomatoes::g',\n    })\n    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })\n\n    expect(state).toEqual({\n      meals: [],\n      checkedShoppingItems: [],\n      favoriteRecipeIds: [],\n    })\n  })\n\n  it('adds and removes recipe favorites without touching the plan', () => {\n    let state = createPlannerState()\n\n    state = plannerReducer(state, {\n      type: 'toggle-favorite',\n      recipeId: 'tomato-pasta',\n    })\n    state = plannerReducer(state, {\n      type: 'toggle-favorite',\n      recipeId: 'black-bean-tacos',\n    })\n    state = plannerReducer(state, {\n      type: 'toggle-favorite',\n      recipeId: 'tomato-pasta',\n    })\n\n    expect(state).toEqual({\n      meals: [],\n      checkedShoppingItems: [],\n      favoriteRecipeIds: ['black-bean-tacos'],\n    })\n\"\"\"),\n])\n\nedit('src/domain/storage.test.ts',[\n(\"\"\"      checkedShoppingItems: ['tomatoes::g'],\n    }\n\n    savePlannerState(state)\n\n    expect(loadPlannerState()).toEqual(state)\"\"\",\"\"\"      checkedShoppingItems: ['tomatoes::g'],\n      favoriteRecipeIds: ['tomato-pasta'],\n    }\n\n    savePlannerState(state)\n\n    expect(loadPlannerState()).toEqual(state)\"\"\"),\n(\"\"\"    expect(loadPlannerState()).toEqual({\n      meals: [],\n      checkedShoppingItems: [],\n    })\n  })\n\"\"\",\"\"\"    expect(loadPlannerState()).toEqual({\n      meals: [],\n      checkedShoppingItems: [],\n      favoriteRecipeIds: [],\n    })\n  })\n\n  it('loads states saved before favorites existed with no favorites', () => {\n    localStorage.setItem(\n      PLANNER_STORAGE_KEY,\n      JSON.stringify({\n        version: 1,\n        state: { meals: [], checkedShoppingItems: ['tomatoes::g'] },\n      }),\n    )\n\n    expect(loadPlannerState()).toEqual({\n      meals: [],\n      checkedShoppingItems: ['tomatoes::g'],\n      favoriteRecipeIds: [],\n    })\n  })\n\"\"\"),\n])\n\nedit('src/app/App.test.tsx',[\n(\"\"\"  it('schedules a recipe and serving count for a day'\"\"\",\"\"\"  it('marks favorite recipes, lists them first, and keeps them after reload', async () => {\n    const user = userEvent.setup()\n    const { unmount } = render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    const black = screen.getByRole('button', { name: 'Favorite Black bean tacos' })\n    expect(black).toHaveAttribute('aria-pressed', 'false')\n    await user.click(black)\n    expect(black).toHaveAttribute('aria-pressed', 'true')\n\n    const headings = () =>\n      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)\n    expect(headings()[0]).toBe('Black bean tacos')\n    expect(headings().slice(1)).toEqual(\n      headings()\n        .slice(1)\n        .filter((name) => name !== 'Black bean tacos'),\n    )\n    // Non-favorites keep catalog order: Lemon herb chicken precedes Coconut.\n    const rest = headings().slice(1)\n    expect(rest.indexOf('Lemon herb chicken')).toBeLessThan(\n      rest.indexOf('Coconut chickpea curry'),\n    )\n\n    unmount()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(\n      screen.getAllByRole('heading', { level: 2 })[0],\n    ).toHaveTextContent('Black bean tacos')\n\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),\n    )\n    expect(\n      screen.getAllByRole('heading', { level: 2 })[0],\n    ).toHaveTextContent('Lemon herb chicken')\n  })\n\n  it('schedules a recipe and serving count for a day'\"\"\")])\nEOF\nnpx prettier --write src >/dev/null; npm test 2>&1 | tail -40; npm run typecheck 2>&1 | tail -20; npm run lint 2>&1 | tail -30","description":"Update tests, add favorites tests, run checks"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-2


 Test Files  4 passed (4)
      Tests  11 passed (11)
   Start at  02:08:02
   Duration  1.27s (transform 118ms, setup 479ms, import 141ms, tests 312ms, environment 2.49s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

src/app/App.test.tsx(122,22): error TS2345: Argument of type '{ meals: ({ day: "monday"; recipeId: string; servings: number; } | { day: "tuesday"; recipeId: string; servings: number; })[]; checkedShoppingItems: never[]; }' is not assignable to parameter of type 'PlannerState'.
  Property 'favoriteRecipeIds' is missing in type '{ meals: ({ day: "monday"; recipeId: string; servings: number; } | { day: "tuesday"; recipeId: string; servings: number; })[]; checkedShoppingItems: never[]; }' but required in type 'PlannerState'.

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
13. Bash
  args: {"command":"python3 - <<'EOF'\np='src/app/App.test.tsx'\ns=open(p).read()\nimport re\na=\"\"\"      checkedShoppingItems: [],\n    })\n    render(\"\"\"\nassert s.count(a)==1\ns=s.replace(a,\"\"\"      checkedShoppingItems: [],\n      favoriteRecipeIds: [],\n    })\n    render(\"\"\")\nstart=s.index(\"    const headings = () =>\")\nend=s.index(\"    unmount()\")\ns=s[:start]+\"\"\"    const headings = () =>\n      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)\n    // Favorite first; the rest keep catalog order (Lemon precedes Coconut).\n    const rest = headings().slice(1)\n    expect(headings()[0]).toBe('Black bean tacos')\n    expect(rest.indexOf('Lemon herb chicken')).toBeLessThan(\n      rest.indexOf('Coconut chickpea curry'),\n    )\n\n\"\"\"+s[end:]\nopen(p,'w').write(s)\nEOF\nnpx prettier --write src >/dev/null; npm test 2>&1 | grep -E \"Tests|FAIL|✗|×\" ; npm run typecheck 2>&1 | tail -3; npm run lint 2>&1 | tail -3; npm run build 2>&1 | tail -4","description":"Fix test fixture and rerun all CI checks"}
  result:       Tests  11 passed (11)
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


Checking formatting...
All matched files use Prettier code style!
dist/assets/index-7BtOQLZ-.css    6.47 kB │ gzip:  2.08 kB
dist/assets/index-CAmQwYqM.js   244.28 kB │ gzip: 77.82 kB

✓ built in 190ms
15. Bash
  args: {"command":"npx vitest run --reporter=verbose 2>&1 | grep -E \"✓|×|✗|FAIL|passed|failed\" | head -40; grep -c \"  it(\" src/app/App.test.tsx src/domain/*.test.ts","description":"List individual test results verbosely"}
  result:  ✓ src/domain/planner.test.ts > plannerReducer > keeps one meal per day and toggles shopping-list checks 1ms
 ✓ src/domain/planner.test.ts > plannerReducer > adds and removes recipe favorites without touching the plan 0ms
 ✓ src/domain/storage.test.ts > planner storage > round-trips a versioned planner state 1ms
 ✓ src/domain/storage.test.ts > planner storage > returns an empty valid state when stored data is malformed 0ms
 ✓ src/domain/storage.test.ts > planner storage > loads states saved before favorites existed with no favorites 0ms
 ✓ src/domain/ingredients.test.ts > buildShoppingList > scales planned servings and aggregates only matching ingredient units 6ms
 ✓ src/app/App.test.tsx > Weeknight > filters the recipe catalog by search text and tag 152ms
 ✓ src/app/App.test.tsx > Weeknight > marks favorite recipes, lists them first, and keeps them after reload 61ms
 ✓ src/app/App.test.tsx > Weeknight > schedules a recipe and serving count for a day 72ms
 ✓ src/app/App.test.tsx > Weeknight > builds and checks off a shopping list from planned servings 28ms
 ✓ src/app/App.test.tsx > Weeknight > shows recipe ingredients and ordered instructions 9ms
 Test Files  4 passed (4)
      Tests  11 passed (11)
src/app/App.test.tsx:5
src/domain/ingredients.test.ts:1
src/domain/storage.test.ts:3
src/domain/planner.test.ts:2
17. Bash
  args: {"command":"git status --short && git diff src/pages/RecipesPage.tsx | head -120","description":"Review working tree changes before committing"}
  result:  M src/app/App.test.tsx
 M src/domain/planner.test.ts
 M src/domain/planner.ts
 M src/domain/storage.test.ts
 M src/domain/storage.ts
 M src/pages/RecipesPage.tsx
 M src/styles.css
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..1c9248b 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -2,13 +2,19 @@ import { useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import { usePlanner } from '../app/plannerContext'
 
 export function RecipesPage() {
+  const { state, dispatch } = usePlanner()
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const favoriteIds = useMemo(
+    () => new Set(state.favoriteRecipeIds),
+    [state.favoriteRecipeIds],
+  )
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matching = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +22,12 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    // Favorites first; filter keeps the catalog order within each group.
+    return [
+      ...matching.filter((recipe) => favoriteIds.has(recipe.id)),
+      ...matching.filter((recipe) => !favoriteIds.has(recipe.id)),
+    ]
+  }, [query, tag, favoriteIds])
 
   return (
     <section className="page-stack">
@@ -55,31 +66,50 @@ export function RecipesPage() {
 
       {filteredRecipes.length > 0 ? (
         <div className="recipe-grid">
-          {filteredRecipes.map((recipe) => (
-            <article className="recipe-card" key={recipe.id}>
-              <div className="tag-row">
-                {recipe.tags.map((recipeTag) => (
-                  <span className="tag" key={recipeTag}>
-                    {recipeTag}
-                  </span>
-                ))}
-              </div>
-              <h2>
-                <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
-              </h2>
-              <p>{recipe.summary}</p>
-              <dl className="recipe-meta">
-                <div>
-                  <dt>Time</dt>
-                  <dd>{recipe.prepMinutes + recipe.cookMinutes} min</dd>
-                </div>
-                <div>
-                  <dt>Serves</dt>
-                  <dd>{recipe.servings}</dd>
+          {filteredRecipes.map((recipe) => {
+            const isFavorite = favoriteIds.has(recipe.id)
+            return (
+              <article className="recipe-card" key={recipe.id}>
+                <div className="card-top">
+                  <div className="tag-row">
+                    {recipe.tags.map((recipeTag) => (
+                      <span className="tag" key={recipeTag}>
+                        {recipeTag}
+                      </span>
+                    ))}
+                  </div>
+                  <button
+                    type="button"
+                    className="favorite-button"
+                    aria-pressed={isFavorite}
+                    aria-label={`Favorite ${recipe.name}`}
+                    title={
+                      isFavorite ? 'Remove from favorites' : 'Add to favorites'
+                    }
+                    onClick={() =>
+                      dispatch({ type: 'toggle-favorite', recipeId: recipe.id })
+                    }
+                  >
+                    <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
+                  </button>
                 </div>
-              </dl>
-            </article>
-          ))}
+                <h2>
+                  <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
+                </h2>
+                <p>{recipe.summary}</p>
+                <dl className="recipe-meta">
+                  <div>
+                    <dt>Time</dt>
+                    <dd>{recipe.prepMinutes + recipe.cookMinutes} min</dd>
+                  </div>
+                  <div>
+                    <dt>Serves</dt>
+                    <dd>{recipe.servings}</dd>
+                  </div>
+                </dl>
+              </article>
+            )
+          })}
         </div>
       ) : (
         <div className="empty-state">
19. Bash
  args: {"command":"git add src/app/App.test.tsx src/domain/planner.test.ts src/domain/planner.ts src/domain/storage.test.ts src/domain/storage.ts src/pages/RecipesPage.tsx src/styles.css && git commit -q -F - <<'EOF'\nfeat: add recipe favorites\n\nAdd a star toggle to each recipe card. Favorites are stored in the\nplanner state so they survive a reload, and favorite recipes are listed\nbefore the others while keeping catalog order within each group.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline | head -2 && git status --short","description":"Commit favorites change and verify clean tree"}
  result: ef10e4c feat: add recipe favorites
64a81aa eval-magic task baseline
````
