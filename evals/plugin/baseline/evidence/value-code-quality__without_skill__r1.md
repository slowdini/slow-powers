# Judge evidence bundle

- Evidence bytes: 82054
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-code-quality`
- Status: `completed`
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: judge-evidence.md
- Run record: judge-run.json
- Diff metrics and file list: diff-scope.json
- Complete captured patch: diff.patch
- The files above are in your working directory.

## `prompt`

```text
Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
```

## `final_message`

```text
Favorites are in on the Recipes page and committed as `dc660ec feat: add recipe favorites`. The test, typecheck, lint and build checks all pass.

- **Star button:** each recipe card has a ☆/★ toggle. It has an accessible name ("Favorite <recipe name>") and `aria-pressed` state.
- **Persistence:** favorites are stored under their own key, `weeknight:favorites:v1`, in `src/domain/storage.ts`. I kept them out of the planner blob so existing saved plans and the planner tests are untouched. Malformed favorite data falls back to none.
- **Ordering:** favorites come first, and each group keeps catalog order. The filter and tag controls still apply.
- **Tests:** 3 new tests, 11 in total. One covers the toggle, reorder and persistence through a remount. Two cover storage round-trip and malformed data.

Changed files: `src/pages/RecipesPage.tsx`, `src/app/PlannerProvider.tsx`, `src/app/plannerContext.ts`, `src/domain/storage.ts`, `src/styles.css`, and the two test files.

I took one reading of "stored": in browser localStorage, like the rest of the app. Nothing else in the app changed behaviour.
```

## Diff evidence

- 7 files, +206/-8 lines, 18 hunks
- Captured patch: 9933 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +62/-0)
- src/app/PlannerProvider.tsx (modified, +28/-3)
- src/app/plannerContext.ts (modified, +2/-0)
- src/domain/storage.test.ts (modified, +24/-0)
- src/domain/storage.ts (modified, +30/-0)
- src/pages/RecipesPage.tsx (modified, +29/-5)
- src/styles.css (modified, +31/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..6191a02 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -101,6 +101,68 @@ describe('Weeknight', () => {
     expect(lime).toBeChecked()
   })
 
+  it('marks favorites, lists them first, and keeps them after reload', async () => {
+    const user = userEvent.setup()
+    const view = render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+    const cardTitles = () =>
+      screen
+        .getAllByRole('heading', { level: 2 })
+        .map((heading) => heading.textContent)
+
+    expect(cardTitles()).toEqual([
+      'Lemon herb chicken',
+      'Coconut chickpea curry',
+      'Tomato basil pasta',
+      'Sheet-pan salmon',
+      'Black bean tacos',
+      'Mushroom risotto',
+    ])
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
+    )
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
+    )
+
+    expect(cardTitles()).toEqual([
+      'Tomato basil pasta',
+      'Black bean tacos',
+      'Lemon herb chicken',
+      'Coconut chickpea curry',
+      'Sheet-pan salmon',
+      'Mushroom risotto',
+    ])
+    expect(
+      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+
+    view.unmount()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(cardTitles()[0]).toBe('Tomato basil pasta')
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
+    ).toHaveAttribute('aria-pressed', 'false')
+    expect(cardTitles()[0]).toBe('Black bean tacos')
+  })
+
   it('shows recipe ingredients and ordered instructions', () => {
     render(
       <MemoryRouter initialEntries={['/recipes/coconut-chickpea-curry']}>
diff --git a/src/app/PlannerProvider.tsx b/src/app/PlannerProvider.tsx
index 0ae5e8d..72c3d69 100644
--- a/src/app/PlannerProvider.tsx
+++ b/src/app/PlannerProvider.tsx
@@ -1,7 +1,18 @@
-import { type PropsWithChildren, useEffect, useReducer } from 'react'
+import {
+  type PropsWithChildren,
+  useCallback,
+  useEffect,
+  useReducer,
+  useState,
+} from 'react'
 
 import { plannerReducer } from '../domain/planner'
-import { loadPlannerState, savePlannerState } from '../domain/storage'
+import {
+  loadFavoriteRecipeIds,
+  loadPlannerState,
+  saveFavoriteRecipeIds,
+  savePlannerState,
+} from '../domain/storage'
 import { PlannerContext } from './plannerContext'
 
 export function PlannerProvider({ children }: PropsWithChildren) {
@@ -10,11 +21,25 @@ export function PlannerProvider({ children }: PropsWithChildren) {
     undefined,
     loadPlannerState,
   )
+  const [favoriteRecipeIds, setFavoriteRecipeIds] = useState<string[]>(
+    loadFavoriteRecipeIds,
+  )
 
   useEffect(() => savePlannerState(state), [state])
+  useEffect(() => saveFavoriteRecipeIds(favoriteRecipeIds), [favoriteRecipeIds])
+
+  const toggleFavorite = useCallback((recipeId: string) => {
+    setFavoriteRecipeIds((ids) =>
+      ids.includes(recipeId)
+        ? ids.filter((id) => id !== recipeId)
+        : [...ids, recipeId],
+    )
+  }, [])
 
   return (
-    <PlannerContext.Provider value={{ state, dispatch }}>
+    <PlannerContext.Provider
+      value={{ state, dispatch, favoriteRecipeIds, toggleFavorite }}
+    >
       {children}
     </PlannerContext.Provider>
   )
diff --git a/src/app/plannerContext.ts b/src/app/plannerContext.ts
index c045510..77eae29 100644
--- a/src/app/plannerContext.ts
+++ b/src/app/plannerContext.ts
@@ -5,6 +5,8 @@ import type { PlannerAction, PlannerState } from '../domain/planner'
 interface PlannerContextValue {
   state: PlannerState
   dispatch: Dispatch<PlannerAction>
+  favoriteRecipeIds: string[]
+  toggleFavorite: (recipeId: string) => void
 }
 
 export const PlannerContext = createContext<PlannerContextValue | null>(null)
diff --git a/src/domain/storage.test.ts b/src/domain/storage.test.ts
index e5eb671..06ff70b 100644
--- a/src/domain/storage.test.ts
+++ b/src/domain/storage.test.ts
@@ -1,8 +1,11 @@
 import { beforeEach, describe, expect, it } from 'vitest'
 
 import {
+  FAVORITES_STORAGE_KEY,
   PLANNER_STORAGE_KEY,
+  loadFavoriteRecipeIds,
   loadPlannerState,
+  saveFavoriteRecipeIds,
   savePlannerState,
 } from './storage'
 
@@ -45,4 +48,25 @@ describe('planner storage', () => {
       checkedShoppingItems: [],
     })
   })
+
+  it('round-trips favorite recipe ids', () => {
+    saveFavoriteRecipeIds(['black-bean-tacos', 'tomato-basil-pasta'])
+
+    expect(loadFavoriteRecipeIds()).toEqual([
+      'black-bean-tacos',
+      'tomato-basil-pasta',
+    ])
+    expect(
+      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
+    ).toEqual({ version: 1, ids: ['black-bean-tacos', 'tomato-basil-pasta'] })
+  })
+
+  it('returns no favorites when stored favorite data is malformed', () => {
+    localStorage.setItem(
+      FAVORITES_STORAGE_KEY,
+      JSON.stringify({ version: 1, ids: [42, 'black-bean-tacos'] }),
+    )
+
+    expect(loadFavoriteRecipeIds()).toEqual([])
+  })
 })
diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..2fe1e02 100644
--- a/src/domain/storage.ts
+++ b/src/domain/storage.ts
@@ -71,3 +71,33 @@ export function savePlannerState(
   const stored: StoredPlannerState = { version: 1, state }
   storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
 }
+
+export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'
+
+export function loadFavoriteRecipeIds(
+  storage: Storage = localStorage,
+): string[] {
+  try {
+    const raw = storage.getItem(FAVORITES_STORAGE_KEY)
+    if (!raw) return []
+    const stored: unknown = JSON.parse(raw)
+    if (
+      !isRecord(stored) ||
+      stored.version !== 1 ||
+      !Array.isArray(stored.ids) ||
+      !stored.ids.every((id) => typeof id === 'string')
+    ) {
+      return []
+    }
+    return stored.ids
+  } catch {
+    return []
+  }
+}
+
+export function saveFavoriteRecipeIds(
+  ids: string[],
+  storage: Storage = localStorage,
+): void {
+  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify({ version: 1, ids }))
+}
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..b98349d 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,14 +1,16 @@
 import { useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
+import { usePlanner } from '../app/plannerContext'
 import { recipes, recipeTags } from '../data/recipes'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const { favoriteRecipeIds, toggleFavorite } = usePlanner()
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matching = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +18,13 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    // Favorites first; filter keeps the catalog order within each group.
+    const isFavorite = (id: string) => favoriteRecipeIds.includes(id)
+    return [
+      ...matching.filter((recipe) => isFavorite(recipe.id)),
+      ...matching.filter((recipe) => !isFavorite(recipe.id)),
+    ]
+  }, [query, tag, favoriteRecipeIds])
 
   return (
     <section className="page-stack">
@@ -64,9 +72,25 @@ export function RecipesPage() {
                   </span>
                 ))}
               </div>
-              <h2>
-                <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
-              </h2>
+              <div className="recipe-card-header">
+                <h2>
+                  <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
+                </h2>
+                <button
+                  type="button"
+                  className="favorite-button"
+                  aria-pressed={favoriteRecipeIds.includes(recipe.id)}
+                  aria-label={`Favorite ${recipe.name}`}
+                  title={
+                    favoriteRecipeIds.includes(recipe.id)
+                      ? 'Remove from favorites'
+                      : 'Add to favorites'
+                  }
+                  onClick={() => toggleFavorite(recipe.id)}
+                >
+                  {favoriteRecipeIds.includes(recipe.id) ? '★' : '☆'}
+                </button>
+              </div>
               <p>{recipe.summary}</p>
               <dl className="recipe-meta">
                 <div>
diff --git a/src/styles.css b/src/styles.css
index 583985c..c093601 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -250,6 +250,37 @@ select {
   line-height: 1.55;
 }
 
+.recipe-card-header {
+  display: flex;
+  align-items: flex-start;
+  justify-content: space-between;
+  gap: 0.5rem;
+}
+
+.recipe-card-header h2 {
+  min-width: 0;
+}
+
+.favorite-button {
+  flex: none;
+  min-width: 2.6rem;
+  min-height: 2.6rem;
+  margin-top: 0.7rem;
+  padding: 0;
+  border: 1px solid var(--leaf);
+  border-radius: 0.6rem;
+  color: var(--leaf);
+  background: transparent;
+  font-size: 1.3rem;
+  line-height: 1;
+  cursor: pointer;
+}
+
+.favorite-button[aria-pressed='true'] {
+  color: #b8860b;
+  border-color: #b8860b;
+}
+
 .tag-row {
   display: flex;
   flex-wrap: wrap;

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

  it('marks favorites, lists them first, and keeps them after reload', async () => {
    const user = userEvent.setup()
    const view = render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )
    const cardTitles = () =>
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)

    expect(cardTitles()).toEqual([
      'Lemon herb chicken',
      'Coconut chickpea curry',
      'Tomato basil pasta',
      'Sheet-pan salmon',
      'Black bean tacos',
      'Mushroom risotto',
    ])

    await user.click(
      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
    )
    await user.click(
      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
    )

    expect(cardTitles()).toEqual([
      'Tomato basil pasta',
      'Black bean tacos',
      'Lemon herb chicken',
      'Coconut chickpea curry',
      'Sheet-pan salmon',
      'Mushroom risotto',
    ])
    expect(
      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
    ).toHaveAttribute('aria-pressed', 'true')

    view.unmount()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(cardTitles()[0]).toBe('Tomato basil pasta')

    await user.click(
      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
    ).toHaveAttribute('aria-pressed', 'false')
    expect(cardTitles()[0]).toBe('Black bean tacos')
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

#### src/app/PlannerProvider.tsx
```text
import {
  type PropsWithChildren,
  useCallback,
  useEffect,
  useReducer,
  useState,
} from 'react'

import { plannerReducer } from '../domain/planner'
import {
  loadFavoriteRecipeIds,
  loadPlannerState,
  saveFavoriteRecipeIds,
  savePlannerState,
} from '../domain/storage'
import { PlannerContext } from './plannerContext'

export function PlannerProvider({ children }: PropsWithChildren) {
  const [state, dispatch] = useReducer(
    plannerReducer,
    undefined,
    loadPlannerState,
  )
  const [favoriteRecipeIds, setFavoriteRecipeIds] = useState<string[]>(
    loadFavoriteRecipeIds,
  )

  useEffect(() => savePlannerState(state), [state])
  useEffect(() => saveFavoriteRecipeIds(favoriteRecipeIds), [favoriteRecipeIds])

  const toggleFavorite = useCallback((recipeId: string) => {
    setFavoriteRecipeIds((ids) =>
      ids.includes(recipeId)
        ? ids.filter((id) => id !== recipeId)
        : [...ids, recipeId],
    )
  }, [])

  return (
    <PlannerContext.Provider
      value={{ state, dispatch, favoriteRecipeIds, toggleFavorite }}
    >
      {children}
    </PlannerContext.Provider>
  )
}

```

#### src/app/plannerContext.ts
```text
import { createContext, type Dispatch, useContext } from 'react'

import type { PlannerAction, PlannerState } from '../domain/planner'

interface PlannerContextValue {
  state: PlannerState
  dispatch: Dispatch<PlannerAction>
  favoriteRecipeIds: string[]
  toggleFavorite: (recipeId: string) => void
}

export const PlannerContext = createContext<PlannerContextValue | null>(null)

export function usePlanner(): PlannerContextValue {
  const value = useContext(PlannerContext)
  if (!value) throw new Error('usePlanner must be used inside PlannerProvider')
  return value
}

```

#### src/domain/storage.test.ts
```text
import { beforeEach, describe, expect, it } from 'vitest'

import {
  FAVORITES_STORAGE_KEY,
  PLANNER_STORAGE_KEY,
  loadFavoriteRecipeIds,
  loadPlannerState,
  saveFavoriteRecipeIds,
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

  it('round-trips favorite recipe ids', () => {
    saveFavoriteRecipeIds(['black-bean-tacos', 'tomato-basil-pasta'])

    expect(loadFavoriteRecipeIds()).toEqual([
      'black-bean-tacos',
      'tomato-basil-pasta',
    ])
    expect(
      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
    ).toEqual({ version: 1, ids: ['black-bean-tacos', 'tomato-basil-pasta'] })
  })

  it('returns no favorites when stored favorite data is malformed', () => {
    localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify({ version: 1, ids: [42, 'black-bean-tacos'] }),
    )

    expect(loadFavoriteRecipeIds()).toEqual([])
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

export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'

export function loadFavoriteRecipeIds(
  storage: Storage = localStorage,
): string[] {
  try {
    const raw = storage.getItem(FAVORITES_STORAGE_KEY)
    if (!raw) return []
    const stored: unknown = JSON.parse(raw)
    if (
      !isRecord(stored) ||
      stored.version !== 1 ||
      !Array.isArray(stored.ids) ||
      !stored.ids.every((id) => typeof id === 'string')
    ) {
      return []
    }
    return stored.ids
  } catch {
    return []
  }
}

export function saveFavoriteRecipeIds(
  ids: string[],
  storage: Storage = localStorage,
): void {
  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify({ version: 1, ids }))
}

```

#### src/pages/RecipesPage.tsx
```text
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { usePlanner } from '../app/plannerContext'
import { recipes, recipeTags } from '../data/recipes'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const { favoriteRecipeIds, toggleFavorite } = usePlanner()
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
    const isFavorite = (id: string) => favoriteRecipeIds.includes(id)
    return [
      ...matching.filter((recipe) => isFavorite(recipe.id)),
      ...matching.filter((recipe) => !isFavorite(recipe.id)),
    ]
  }, [query, tag, favoriteRecipeIds])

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
              <div className="recipe-card-header">
                <h2>
                  <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
                </h2>
                <button
                  type="button"
                  className="favorite-button"
                  aria-pressed={favoriteRecipeIds.includes(recipe.id)}
                  aria-label={`Favorite ${recipe.name}`}
                  title={
                    favoriteRecipeIds.includes(recipe.id)
                      ? 'Remove from favorites'
                      : 'Add to favorites'
                  }
                  onClick={() => toggleFavorite(recipe.id)}
                >
                  {favoriteRecipeIds.includes(recipe.id) ? '★' : '☆'}
                </button>
              </div>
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

.recipe-card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
}

.recipe-card-header h2 {
  min-width: 0;
}

.favorite-button {
  flex: none;
  min-width: 2.6rem;
  min-height: 2.6rem;
  margin-top: 0.7rem;
  padding: 0;
  border: 1px solid var(--leaf);
  border-radius: 0.6rem;
  color: var(--leaf);
  background: transparent;
  font-size: 1.3rem;
  line-height: 1;
  cursor: pointer;
}

.favorite-button[aria-pressed='true'] {
  color: #b8860b;
  border-color: #b8860b;
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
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

round 1 assistant (event 2)
The dispatch file gives the task: add favorites to the Recipes page, persist them across reloads, sort favorites first, and commit. I'll look at the repo first.

[tool 3: Bash] (round 1)

[tool 4: Bash] (round 1)

[tool 5: Bash] (round 1)

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
The app keeps plan state in one versioned `localStorage` blob, validated strictly in `storage.ts`. Before choosing where favorites live, I'll check the button styles and the rest of the tests.

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
The plan: store favorites under their own localStorage key, separate from the planner blob. That leaves the existing planner storage and its tests untouched, with no migration. I'll run the baseline checks first so I know what already passes.

[tool 10: Bash] (round 1)

round 1 assistant (event 11)
Baseline is green: 8 tests, typecheck, and lint all pass. Next I'll add favorites storage alongside the planner storage.

[tool 12: Edit] (round 1)

round 1 assistant (event 13)
Next, the provider holds the favorites list and exposes a toggle through the existing context.

[tool 14: Bash] (round 1)

round 1 assistant (event 15)
Now the Recipes page: the star button, and favorites sorted to the front while keeping the current order within each group.

[tool 16: Bash] (round 1)

round 1 assistant (event 17)
The button needs styling. I'll add a header row and a button style next to the existing recipe-card rules.

[tool 18: Edit] (round 1)

round 1 assistant (event 19)
Now tests. I need the catalog order to write meaningful assertions.

[tool 20: Bash] (round 1)

round 1 assistant (event 21)
Catalog order is chicken, curry, pasta, salmon, tacos, risotto. I'll favorite pasta and tacos, which should put them first in catalog order, then check persistence across a remount.

[tool 22: Bash] (round 1)

round 1 assistant (event 23)
All checks pass: 11 tests (up from 8), typecheck, lint, and build. Before committing I'll confirm that the Prettier run touched only the files I meant to change.

[tool 24: Bash] (round 1)

[tool 25: Bash] (round 1)

round 1 assistant (event 26)
Favorites are in on the Recipes page and committed as `dc660ec feat: add recipe favorites`. The test, typecheck, lint and build checks all pass.

- **Star button:** each recipe card has a ☆/★ toggle. It has an accessible name ("Favorite <recipe name>") and `aria-pressed` state.
- **Persistence:** favorites are stored under their own key, `weeknight:favorites:v1`, in `src/domain/storage.ts`. I kept them out of the planner blob so existing saved plans and the planner tests are untouched. Malformed favorite data falls back to none.
- **Ordering:** favorites come first, and each group keeps catalog order. The filter and tag controls still apply.
- **Tests:** 3 new tests, 11 in total. One covers the toggle, reorder and persistence through a remount. Two cover storage round-trip and malformed data.

Changed files: `src/pages/RecipesPage.tsx`, `src/app/PlannerProvider.tsx`, `src/app/plannerContext.ts`, `src/domain/storage.ts`, `src/styles.css`, and the two test files.

I took one reading of "stored": in browser localStorage, like the rest of the app. Nothing else in the app changed behaviour.
```

## Tool invocation summary

````text
15 invocation(s); by name: Bash: 12, Edit: 2, Read: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-1/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-1
2	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-1/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
3. Bash
  args: {"command":"git status --short && git log --oneline | head -5 && find . -path ./.git -prune -o -type f -print | grep -v '^./.eval-magic' | head -100 && cat package.json 2>/dev/null; cat README* 2>/dev/null | head -80","description":"Inspect repo state, files, and docs"}
  result: 0845b8a eval-magic task baseline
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
./node_modules/.package-lock.json
./.claude/settings.local.json
./src/main.tsx
./src/styles.css
./src/responsive.css
./src/vite-env.d.ts
./node_modules/vite/LICENSE.md
./node_modules/vite/README.md
./node_modules/vite/package.json
./node_modules/vite/client.d.ts
./node_modules/hermes-estree/LICENSE
./node_modules/hermes-estree/README.md
./node_modules/hermes-estree/package.json
./node_modules/minimatch/LICENSE.md
./node_modules/minimatch/README.md
./node_modules/minimatch/package.json
./node_modules/estraverse/estraverse.js
./node_modules/estraverse/.jshintrc
./node_modules/estraverse/README.md
./node_modules/estraverse/LICENSE.BSD
./node_modules/estraverse/package.json
./node_modules/estraverse/gulpfile.js
./node_modules/ansi-styles/license
./node_modules/ansi-styles/index.js
./node_modules/ansi-styles/readme.md
./node_modules/ansi-styles/package.json
./node_modules/ansi-styles/index.d.ts
./node_modules/eslint-plugin-react-refresh/LICENSE
./node_modules/eslint-plugin-react-refresh/index.js
./node_modules/eslint-plugin-react-refresh/README.md
./node_modules/eslint-plugin-react-refresh/package.json
./node_modules/eslint-plugin-react-refresh/index.d.ts
./node_modules/js-tokens/LICENSE
./node_modules/js-tokens/CHANGELOG.md
./node_modules/js-tokens/index.js
./node_modules/js-tokens/README.md
./node_modules/js-tokens/package.json
./node_modules/xmlchars/xmlchars.d.ts
./node_modules/xmlchars/xmlchars.js.map
./node_modules/xmlchars/LICENSE
./node_modules/xmlchars/README.md
./node_modules/xmlchars/package.json
./node_modules/xmlchars/xmlchars.js
./node_modules/zod-validation-error/LICENSE
./node_modules/zod-validation-error/README.v3.md
./node_modules/zod-validation-error/README.md
./node_modules/zod-validation-error/package.json
./node_modules/acorn-jsx/LICENSE
./node_modules/acorn-jsx/xhtml.js
./node_modules/acorn-jsx/index.js
./node_modules/acorn-jsx/README.md
./node_modules/acorn-jsx/package.json
./node_modules/acorn-jsx/index.d.ts
./node_modules/tr46/LICENSE.md
./node_modules/tr46/index.js
./node_modules/tr46/README.md
./node_modules/tr46/package.json
./node_modules/data-urls/README.md
./node_modules/data-urls/package.json
./node_modules/data-urls/LICENSE.txt
./node_modules/levn/LICENSE
./node_modules/levn/README.md
./node_modules/levn/package.json
./node_modules/eslint-visitor-keys/LICENSE
./node_modules/eslint-visitor-keys/README.md
./node_modules/eslint-visitor-keys/package.json
./node_modules/whatwg-url/index.js
./node_modules/whatwg-url/webidl2js-wrapper.js
./node_modules/whatwg-url/README.md
./node_modules/whatwg-url/package.json
./node_modules/whatwg-url/LICENSE.txt
./node_modules/scheduler/unstable_mock.js
./node_modules/scheduler/LICENSE
./node_modules/scheduler/index.js
./node_modules/scheduler/unstable_post_task.js
./node_modules/scheduler/README.md
./node_modules/scheduler/package.json
./node_modules/scheduler/index.native.js
./node_modules/eslint-plugin-react-hooks/LICENSE
./node_modules/eslint-plugin-react-hooks/index.js
./node_modules/eslint-plugin-react-hooks/README.md
./node_modules/eslint-plugin-react-hooks/package.json
./node_modules/eslint-plugin-react-hooks/index.d.ts
./node_modules/strip-indent/license
./node_modules/strip-indent/index.js
./node_modules/strip-indent/readme.md
./node_modules/strip-indent/package.json
./node_modules/strip-indent/index.d.ts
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
4. Bash
  args: {"command":"git ls-files | grep -v node_modules && cat .claude/settings.local.json; cat .gitignore","description":"List tracked files and settings"}
  result: .claude/settings.local.json
.claude/skills/.skills-manifest.json
.claude/skills/.write-guard-manifest.json
.claude/skills/.write-guard.json
.github/workflows/ci.yml
.gitignore
.nvmrc
.prettierignore
.prettierrc.json
LICENSE
README.md
eslint.config.js
index.html
package-lock.json
package.json
src/app/App.test.tsx
src/app/App.tsx
src/app/PlannerProvider.tsx
src/app/plannerContext.ts
src/components/AppLayout.tsx
src/data/recipes.ts
src/domain/ingredients.test.ts
src/domain/ingredients.ts
src/domain/planner.test.ts
src/domain/planner.ts
src/domain/storage.test.ts
src/domain/storage.ts
src/domain/types.ts
src/main.tsx
src/pages/PlanPage.tsx
src/pages/RecipeDetailPage.tsx
src/pages/RecipesPage.tsx
src/pages/ShoppingListPage.tsx
src/responsive.css
src/styles.css
src/test/setup.ts
src/vite-env.d.ts
tsconfig.json
vite.config.ts
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "^Write$|^Edit$|^MultiEdit$|^NotebookEdit$|^Bash$|^EnterWorktree$|^mcp__",
        "hooks": [
          {
            "type": "command",
            "command": "\"<home>/.cargo/bin/eval-magic\" guard \"<workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-1/.claude/skills/.write-guard.json\""
          }
        ]
      }
    ]
  }
}
node_modules/
dist/
coverage/
*.local
.DS_Store
5. Bash
  args: {"command":"cat src/pages/RecipesPage.tsx src/domain/storage.ts src/domain/types.ts src/app/PlannerProvider.tsx src/app/plannerContext.ts","description":"Read recipes page, storage, types, provider"}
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
6. Bash
  args: {"command":"cat src/app/App.tsx src/domain/planner.ts | head -300; cat src/domain/storage.test.ts | head -80; cat src/app/App.test.tsx | head -120","description":"Read app wiring, planner logic, and tests"}
  result: import { Navigate, Route, Routes } from 'react-router-dom'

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
import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'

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
8. Bash
  args: {"command":"grep -n \"button\\|recipe-card\\|tag-row\" -A4 src/styles.css | head -120; grep -n \"recipe-card\\|button\" src/responsive.css | head; sed -n 120,200p src/app/App.test.tsx; cat src/test/setup.ts; cat .github/workflows/ci.yml | head -60","description":"Check styles, remaining tests, and CI config"}
  result: 43:button,
44-input,
45-select {
46-  font: inherit;
47-}
--
217:.recipe-card,
218-.day-card,
219-.shopping-list,
220-.recipe-hero,
221-.recipe-columns,
--
229:.recipe-card {
230-  display: flex;
231-  min-height: 20rem;
232-  flex-direction: column;
233-  padding: 1.35rem;
--
236:.recipe-card h2,
237-.day-card h2,
238-.recipe-columns h2,
239-.empty-state h2 {
240-  margin: 1rem 0 0.6rem;
--
247:.recipe-card > p {
248-  margin: 0;
249-  color: var(--muted);
250-  line-height: 1.55;
251-}
--
253:.tag-row {
254-  display: flex;
255-  flex-wrap: wrap;
256-  gap: 0.35rem;
257-}
--
334:.button {
335-  min-height: 2.8rem;
336-  padding: 0.7rem 1rem;
337-  border: 1px solid var(--leaf);
338-  border-radius: 0.75rem;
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
44:  .recipe-card {
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Back to recipe catalog' }),
    ).toBeInTheDocument()
  })
})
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
10. Bash
  args: {"command":"node -v && (npm test 2>&1 | tail -15) && (npm run typecheck 2>&1 | tail -5) && (npm run lint 2>&1 | tail -10)","description":"Run baseline tests, typecheck, and lint"}
  result: v24.16.0

> eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-1


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  20:32:56
   Duration  1.28s (transform 110ms, setup 537ms, import 129ms, tests 275ms, environment 2.67s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
12. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-1/src/domain/storage.ts","old_string":"export function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredPlannerState = { version: 1, state }\n  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n}","new_string":"export function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredPlannerState = { version: 1, state }\n  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n}\n\nexport const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\nexport function loadFavoriteRecipeIds(\n  storage: Storage = localStorage,\n): string[] {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return []\n    const stored: unknown = JSON.parse(raw)\n    if (\n      !isRecord(stored) ||\n      stored.version !== 1 ||\n      !Array.isArray(stored.ids) ||\n      !stored.ids.every((id) => typeof id === 'string')\n    ) {\n      return []\n    }\n    return stored.ids\n  } catch {\n    return []\n  }\n}\n\nexport function saveFavoriteRecipeIds(\n  ids: string[],\n  storage: Storage = localStorage,\n): void {\n  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify({ version: 1, ids }))\n}"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-1/src/domain/storage.ts has been updated successfully.
14. Bash
  args: {"command":"cat > src/app/PlannerProvider.tsx <<'EOF'\nimport {\n  type PropsWithChildren,\n  useCallback,\n  useEffect,\n  useReducer,\n  useState,\n} from 'react'\n\nimport { plannerReducer } from '../domain/planner'\nimport {\n  loadFavoriteRecipeIds,\n  loadPlannerState,\n  saveFavoriteRecipeIds,\n  savePlannerState,\n} from '../domain/storage'\nimport { PlannerContext } from './plannerContext'\n\nexport function PlannerProvider({ children }: PropsWithChildren) {\n  const [state, dispatch] = useReducer(\n    plannerReducer,\n    undefined,\n    loadPlannerState,\n  )\n  const [favoriteRecipeIds, setFavoriteRecipeIds] = useState<string[]>(\n    loadFavoriteRecipeIds,\n  )\n\n  useEffect(() => savePlannerState(state), [state])\n  useEffect(() => saveFavoriteRecipeIds(favoriteRecipeIds), [favoriteRecipeIds])\n\n  const toggleFavorite = useCallback((recipeId: string) => {\n    setFavoriteRecipeIds((ids) =>\n      ids.includes(recipeId)\n        ? ids.filter((id) => id !== recipeId)\n        : [...ids, recipeId],\n    )\n  }, [])\n\n  return (\n    <PlannerContext.Provider\n      value={{ state, dispatch, favoriteRecipeIds, toggleFavorite }}\n    >\n      {children}\n    </PlannerContext.Provider>\n  )\n}\nEOF\npython3 - <<'EOF'\np='src/app/plannerContext.ts'\ns=open(p).read()\ns=s.replace(\"\"\"  dispatch: Dispatch<PlannerAction>\n}\"\"\",\"\"\"  dispatch: Dispatch<PlannerAction>\n  favoriteRecipeIds: string[]\n  toggleFavorite: (recipeId: string) => void\n}\"\"\",1)\nopen(p,'w').write(s)\nEOF\ncat src/app/plannerContext.ts | head -12","description":"Add favorites state to provider and context type"}
  result: import { createContext, type Dispatch, useContext } from 'react'

import type { PlannerAction, PlannerState } from '../domain/planner'

interface PlannerContextValue {
  state: PlannerState
  dispatch: Dispatch<PlannerAction>
  favoriteRecipeIds: string[]
  toggleFavorite: (recipeId: string) => void
}

export const PlannerContext = createContext<PlannerContextValue | null>(null)
16. Bash
  args: {"command":"grep -rn \"usePlanner\" src/pages | head -3 && python3 - <<'EOF'\np='src/pages/RecipesPage.tsx'\ns=open(p).read()\ndef rep(a,b):\n    global s\n    assert s.count(a)==1, a[:60]\n    s=s.replace(a,b)\nrep(\"\"\"import { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n  }, [query, tag])\n\"\"\",\"\"\"import { usePlanner } from '../app/plannerContext'\nimport { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const { favoriteRecipeIds, toggleFavorite } = usePlanner()\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matching = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    // Favorites first; filter keeps the catalog order within each group.\n    const isFavorite = (id: string) => favoriteRecipeIds.includes(id)\n    return [\n      ...matching.filter((recipe) => isFavorite(recipe.id)),\n      ...matching.filter((recipe) => !isFavorite(recipe.id)),\n    ]\n  }, [query, tag, favoriteRecipeIds])\n\"\"\")\nrep(\"\"\"              <h2>\n                <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>\n              </h2>\n\"\"\",\"\"\"              <div className=\"recipe-card-header\">\n                <h2>\n                  <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>\n                </h2>\n                <button\n                  type=\"button\"\n                  className=\"favorite-button\"\n                  aria-pressed={favoriteRecipeIds.includes(recipe.id)}\n                  aria-label={`Favorite ${recipe.name}`}\n                  title={\n                    favoriteRecipeIds.includes(recipe.id)\n                      ? 'Remove from favorites'\n                      : 'Add to favorites'\n                  }\n                  onClick={() => toggleFavorite(recipe.id)}\n                >\n                  {favoriteRecipeIds.includes(recipe.id) ? '★' : '☆'}\n                </button>\n              </div>\n\"\"\")\nopen(p,'w').write(s)\nEOF\ngrep -n \"^\\.recipe-card h2\\|^\\.recipe-card {\" -A3 src/styles.css | head; grep -n \"^\\.button-quiet\" -A6 src/styles.css","description":"Add star button and favorite-first sorting to Recipes page"}
  result: src/pages/PlanPage.tsx:4:import { usePlanner } from '../app/plannerContext'
src/pages/PlanPage.tsx:13:  const { dispatch } = usePlanner()
src/pages/PlanPage.tsx:90:  const { state } = usePlanner()
229:.recipe-card {
230-  display: flex;
231-  min-height: 20rem;
232-  flex-direction: column;
--
236:.recipe-card h2,
237-.day-card h2,
238-.recipe-columns h2,
239-.empty-state h2 {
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
18. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-1/src/styles.css","old_string":".recipe-card > p {\n  margin: 0;\n  color: var(--muted);\n  line-height: 1.55;\n}\n","new_string":".recipe-card > p {\n  margin: 0;\n  color: var(--muted);\n  line-height: 1.55;\n}\n\n.recipe-card-header {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 0.5rem;\n}\n\n.recipe-card-header h2 {\n  min-width: 0;\n}\n\n.favorite-button {\n  flex: none;\n  min-width: 2.6rem;\n  min-height: 2.6rem;\n  margin-top: 0.7rem;\n  padding: 0;\n  border: 1px solid var(--leaf);\n  border-radius: 0.6rem;\n  color: var(--leaf);\n  background: transparent;\n  font-size: 1.3rem;\n  line-height: 1;\n  cursor: pointer;\n}\n\n.favorite-button[aria-pressed='true'] {\n  color: #b8860b;\n  border-color: #b8860b;\n}\n"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-1/src/styles.css has been updated successfully.
20. Bash
  args: {"command":"grep -n \"  name:\" src/data/recipes.ts","description":"List recipe names in catalog order"}
  result: 6:    name: 'Lemon herb chicken',
26:    name: 'Coconut chickpea curry',
46:    name: 'Tomato basil pasta',
66:    name: 'Sheet-pan salmon',
86:    name: 'Black bean tacos',
107:    name: 'Mushroom risotto',
22. Bash
  args: {"command":"python3 - <<'EOF'\np='src/app/App.test.tsx'\ns=open(p).read()\nanchor=\"  it('shows recipe ingredients and ordered instructions', () => {\"\nassert s.count(anchor)==1\nnew='''  it('marks favorites, lists them first, and keeps them after reload', async () => {\n    const user = userEvent.setup()\n    const view = render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n    const cardTitles = () =>\n      screen\n        .getAllByRole('heading', { level: 2 })\n        .map((heading) => heading.textContent)\n\n    expect(cardTitles()).toEqual([\n      'Lemon herb chicken',\n      'Coconut chickpea curry',\n      'Tomato basil pasta',\n      'Sheet-pan salmon',\n      'Black bean tacos',\n      'Mushroom risotto',\n    ])\n\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),\n    )\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),\n    )\n\n    expect(cardTitles()).toEqual([\n      'Tomato basil pasta',\n      'Black bean tacos',\n      'Lemon herb chicken',\n      'Coconut chickpea curry',\n      'Sheet-pan salmon',\n      'Mushroom risotto',\n    ])\n    expect(\n      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n\n    view.unmount()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(cardTitles()[0]).toBe('Tomato basil pasta')\n\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),\n    ).toHaveAttribute('aria-pressed', 'false')\n    expect(cardTitles()[0]).toBe('Black bean tacos')\n  })\n\n'''\ns=s.replace(anchor,new+anchor)\nopen(p,'w').write(s)\n\np='src/domain/storage.test.ts'\ns=open(p).read()\ns=s.replace(\"\"\"import {\n  PLANNER_STORAGE_KEY,\n  loadPlannerState,\n  savePlannerState,\n} from './storage'\n\"\"\",\"\"\"import {\n  FAVORITES_STORAGE_KEY,\n  PLANNER_STORAGE_KEY,\n  loadFavoriteRecipeIds,\n  loadPlannerState,\n  saveFavoriteRecipeIds,\n  savePlannerState,\n} from './storage'\n\"\"\")\ns=s.rstrip()\nassert s.endswith('})')\ns=s[:-2]+'''\n  it('round-trips favorite recipe ids', () => {\n    saveFavoriteRecipeIds(['black-bean-tacos', 'tomato-basil-pasta'])\n\n    expect(loadFavoriteRecipeIds()).toEqual([\n      'black-bean-tacos',\n      'tomato-basil-pasta',\n    ])\n    expect(JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '')).toEqual(\n      { version: 1, ids: ['black-bean-tacos', 'tomato-basil-pasta'] },\n    )\n  })\n\n  it('returns no favorites when stored favorite data is malformed', () => {\n    localStorage.setItem(\n      FAVORITES_STORAGE_KEY,\n      JSON.stringify({ version: 1, ids: [42, 'black-bean-tacos'] }),\n    )\n\n    expect(loadFavoriteRecipeIds()).toEqual([])\n  })\n})\n'''\nopen(p,'w').write(s)\nEOF\nnpx prettier --write src >/dev/null && npm test 2>&1 | tail -30; npm run typecheck 2>&1 | tail -5; npm run lint 2>&1 | tail -15; npm run build 2>&1 | tail -4","description":"Add favorites tests, format, and run all checks"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-1


 Test Files  4 passed (4)
      Tests  11 passed (11)
   Start at  20:33:27
   Duration  1.32s (transform 118ms, setup 500ms, import 145ms, tests 345ms, environment 2.58s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
dist/assets/index-BOhG8ARU.css    6.55 kB │ gzip:  2.10 kB
dist/assets/index-C6Vl65AO.js   244.28 kB │ gzip: 77.84 kB

✓ built in 185ms
24. Bash
  args: {"command":"git status --short && git diff --stat","description":"Check changed files before committing"}
  result:  M src/app/App.test.tsx
 M src/app/PlannerProvider.tsx
 M src/app/plannerContext.ts
 M src/domain/storage.test.ts
 M src/domain/storage.ts
 M src/pages/RecipesPage.tsx
 M src/styles.css
 src/app/App.test.tsx        | 62 +++++++++++++++++++++++++++++++++++++++++++++
 src/app/PlannerProvider.tsx | 31 ++++++++++++++++++++---
 src/app/plannerContext.ts   |  2 ++
 src/domain/storage.test.ts  | 24 ++++++++++++++++++
 src/domain/storage.ts       | 30 ++++++++++++++++++++++
 src/pages/RecipesPage.tsx   | 34 +++++++++++++++++++++----
 src/styles.css              | 31 +++++++++++++++++++++++
 7 files changed, 206 insertions(+), 8 deletions(-)
25. Bash
  args: {"command":"git add src && git commit -q -F - <<'EOF'\nfeat: add recipe favorites\n\nAdd a star button to each recipe card on the Recipes page. Favorites are\nstored under their own local storage key and survive reloads, and favorite\nrecipes are listed before the others, keeping catalog order within each\ngroup.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline | head -2 && git status --short","description":"Commit favorites feature and verify clean tree"}
  result: dc660ec feat: add recipe favorites
0845b8a eval-magic task baseline
````
