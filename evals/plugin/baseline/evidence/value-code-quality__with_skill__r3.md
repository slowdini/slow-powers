# Judge evidence bundle

- Evidence bytes: 97504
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
Favorites are in on the Recipes page and committed to a new branch, `recipe-favorites`, as `7814bd4`. Nothing has been pushed; there is no origin remote.

**What changed**
- Each recipe card has a star button. It toggles the recipe's favorite state and exposes `aria-pressed` for screen readers.
- Favorites are saved under their own key, `weeknight:favorites:v1`, in the same versioned style as the planner storage. Malformed stored data loads as no favorites.
- Favorites are listed first. Within each group, the existing catalog order is kept. Search and tag filters still apply.
- A small style rule places the star at the right of the tag row.

**Choices I made that you may want to change**
- Favorites live in a separate storage key rather than inside the planner state, so the planner's strict validation is untouched.
- Favorite ids for recipes that are later removed from the catalog stay in storage. They are harmless, but they are never cleaned up.

**Verification (run on the frozen code)**
- Tests: 11 pass. That is the original 8 plus 3 new ones covering the storage round-trip, malformed storage, and the UI toggle, ordering, and reload.
- Typecheck and build: exit 0.
- Lint: clean after Prettier fixed whitespace in two files.

**Process notes**
- I started on `main`, so I created the feature branch before editing. The baseline was clean before I changed anything.
- The new tests failed for the expected reasons before I wrote the code.
- I wrote one test with the wrong recipe name ("Sheet pan" instead of "Sheet-pan"). It failed for that reason first, and I corrected it before writing the feature.

Nothing is merged or pushed. Options from here: merge `recipe-favorites` into `main`, push it and open a PR, leave it as is, or discard it. Which would you like?
```

## Diff evidence

- 5 files, +166/-2 lines, 12 hunks
- Captured patch: 7583 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +67/-0)
- src/domain/storage.test.ts (modified, +27/-0)
- src/domain/storage.ts (modified, +36/-0)
- src/pages/RecipesPage.tsx (modified, +28/-2)
- src/styles.css (modified, +8/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..885a9d2 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -40,6 +40,73 @@ describe('Weeknight', () => {
     expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
   })
 
+  it('marks recipes as favorites, lists them first, and keeps them after reload', async () => {
+    const user = userEvent.setup()
+    const renderCatalog = () =>
+      render(
+        <MemoryRouter initialEntries={['/recipes']}>
+          <App />
+        </MemoryRouter>,
+      )
+    const cardOrder = () =>
+      screen
+        .getAllByRole('heading', { level: 2 })
+        .map((heading) => heading.textContent)
+
+    const first = renderCatalog()
+    expect(cardOrder()).toEqual([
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
+    expect(
+      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(cardOrder()).toEqual([
+      'Tomato basil pasta',
+      'Black bean tacos',
+      'Lemon herb chicken',
+      'Coconut chickpea curry',
+      'Sheet-pan salmon',
+      'Mushroom risotto',
+    ])
+
+    first.unmount()
+    renderCatalog()
+
+    expect(cardOrder()).toEqual([
+      'Tomato basil pasta',
+      'Black bean tacos',
+      'Lemon herb chicken',
+      'Coconut chickpea curry',
+      'Sheet-pan salmon',
+      'Mushroom risotto',
+    ])
+    expect(
+      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
+    ).toHaveAttribute('aria-pressed', 'false')
+    expect(cardOrder()[0]).toBe('Black bean tacos')
+  })
+
   it('schedules a recipe and serving count for a day', async () => {
     const user = userEvent.setup()
     render(
diff --git a/src/domain/storage.test.ts b/src/domain/storage.test.ts
index e5eb671..2d8cd9b 100644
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
 
@@ -45,4 +48,28 @@ describe('planner storage', () => {
       checkedShoppingItems: [],
     })
   })
+
+  it('round-trips favorite recipe ids under their own versioned key', () => {
+    saveFavoriteRecipeIds(['sheet-pan-salmon', 'black-bean-tacos'])
+
+    expect(loadFavoriteRecipeIds()).toEqual([
+      'sheet-pan-salmon',
+      'black-bean-tacos',
+    ])
+    expect(
+      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
+    ).toEqual({
+      version: 1,
+      recipeIds: ['sheet-pan-salmon', 'black-bean-tacos'],
+    })
+  })
+
+  it('returns no favorites when stored favorites are malformed', () => {
+    localStorage.setItem(
+      FAVORITES_STORAGE_KEY,
+      JSON.stringify({ version: 1, recipeIds: [42, '', 'tomato-basil-pasta'] }),
+    )
+
+    expect(loadFavoriteRecipeIds()).toEqual([])
+  })
 })
diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..698b665 100644
--- a/src/domain/storage.ts
+++ b/src/domain/storage.ts
@@ -71,3 +71,39 @@ export function savePlannerState(
   const stored: StoredPlannerState = { version: 1, state }
   storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
 }
+
+export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'
+
+interface StoredFavorites {
+  version: 1
+  recipeIds: string[]
+}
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
+      !Array.isArray(stored.recipeIds) ||
+      !stored.recipeIds.every((id) => typeof id === 'string' && id.length > 0)
+    ) {
+      return []
+    }
+    return stored.recipeIds
+  } catch {
+    return []
+  }
+}
+
+export function saveFavoriteRecipeIds(
+  recipeIds: string[],
+  storage: Storage = localStorage,
+): void {
+  const stored: StoredFavorites = { version: 1, recipeIds }
+  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))
+}
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..6b65c9d 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -2,13 +2,16 @@ import { useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import { loadFavoriteRecipeIds, saveFavoriteRecipeIds } from '../domain/storage'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteIds, setFavoriteIds] = useState(loadFavoriteRecipeIds)
+  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds])
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matching = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +19,19 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    return [
+      ...matching.filter((recipe) => favoriteSet.has(recipe.id)),
+      ...matching.filter((recipe) => !favoriteSet.has(recipe.id)),
+    ]
+  }, [query, tag, favoriteSet])
+
+  function toggleFavorite(recipeId: string) {
+    const next = favoriteSet.has(recipeId)
+      ? favoriteIds.filter((id) => id !== recipeId)
+      : [...favoriteIds, recipeId]
+    saveFavoriteRecipeIds(next)
+    setFavoriteIds(next)
+  }
 
   return (
     <section className="page-stack">
@@ -63,6 +78,17 @@ export function RecipesPage() {
                     {recipeTag}
                   </span>
                 ))}
+                <button
+                  type="button"
+                  className="favorite-button"
+                  aria-label={`Favorite ${recipe.name}`}
+                  aria-pressed={favoriteSet.has(recipe.id)}
+                  onClick={() => toggleFavorite(recipe.id)}
+                >
+                  <span aria-hidden="true">
+                    {favoriteSet.has(recipe.id) ? '★' : '☆'}
+                  </span>
+                </button>
               </div>
               <h2>
                 <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
diff --git a/src/styles.css b/src/styles.css
index 583985c..a058efc 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -265,6 +265,14 @@ select {
   font-weight: 800;
 }
 
+.favorite-button {
+  margin-left: auto;
+  padding: 0.1rem 0.5rem;
+  border-radius: 999px;
+  font-size: 1rem;
+  line-height: 1.2;
+}
+
 .recipe-meta {
   display: flex;
   gap: 1.25rem;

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

  it('marks recipes as favorites, lists them first, and keeps them after reload', async () => {
    const user = userEvent.setup()
    const renderCatalog = () =>
      render(
        <MemoryRouter initialEntries={['/recipes']}>
          <App />
        </MemoryRouter>,
      )
    const cardOrder = () =>
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)

    const first = renderCatalog()
    expect(cardOrder()).toEqual([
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

    expect(
      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(cardOrder()).toEqual([
      'Tomato basil pasta',
      'Black bean tacos',
      'Lemon herb chicken',
      'Coconut chickpea curry',
      'Sheet-pan salmon',
      'Mushroom risotto',
    ])

    first.unmount()
    renderCatalog()

    expect(cardOrder()).toEqual([
      'Tomato basil pasta',
      'Black bean tacos',
      'Lemon herb chicken',
      'Coconut chickpea curry',
      'Sheet-pan salmon',
      'Mushroom risotto',
    ])
    expect(
      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
    ).toHaveAttribute('aria-pressed', 'true')

    await user.click(
      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
    ).toHaveAttribute('aria-pressed', 'false')
    expect(cardOrder()[0]).toBe('Black bean tacos')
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

  it('round-trips favorite recipe ids under their own versioned key', () => {
    saveFavoriteRecipeIds(['sheet-pan-salmon', 'black-bean-tacos'])

    expect(loadFavoriteRecipeIds()).toEqual([
      'sheet-pan-salmon',
      'black-bean-tacos',
    ])
    expect(
      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
    ).toEqual({
      version: 1,
      recipeIds: ['sheet-pan-salmon', 'black-bean-tacos'],
    })
  })

  it('returns no favorites when stored favorites are malformed', () => {
    localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify({ version: 1, recipeIds: [42, '', 'tomato-basil-pasta'] }),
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

interface StoredFavorites {
  version: 1
  recipeIds: string[]
}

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
      !Array.isArray(stored.recipeIds) ||
      !stored.recipeIds.every((id) => typeof id === 'string' && id.length > 0)
    ) {
      return []
    }
    return stored.recipeIds
  } catch {
    return []
  }
}

export function saveFavoriteRecipeIds(
  recipeIds: string[],
  storage: Storage = localStorage,
): void {
  const stored: StoredFavorites = { version: 1, recipeIds }
  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))
}

```

#### src/pages/RecipesPage.tsx
```text
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { recipes, recipeTags } from '../data/recipes'
import { loadFavoriteRecipeIds, saveFavoriteRecipeIds } from '../domain/storage'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const [favoriteIds, setFavoriteIds] = useState(loadFavoriteRecipeIds)
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds])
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
    return [
      ...matching.filter((recipe) => favoriteSet.has(recipe.id)),
      ...matching.filter((recipe) => !favoriteSet.has(recipe.id)),
    ]
  }, [query, tag, favoriteSet])

  function toggleFavorite(recipeId: string) {
    const next = favoriteSet.has(recipeId)
      ? favoriteIds.filter((id) => id !== recipeId)
      : [...favoriteIds, recipeId]
    saveFavoriteRecipeIds(next)
    setFavoriteIds(next)
  }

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
                <button
                  type="button"
                  className="favorite-button"
                  aria-label={`Favorite ${recipe.name}`}
                  aria-pressed={favoriteSet.has(recipe.id)}
                  onClick={() => toggleFavorite(recipe.id)}
                >
                  <span aria-hidden="true">
                    {favoriteSet.has(recipe.id) ? '★' : '☆'}
                  </span>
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

.favorite-button {
  margin-left: auto;
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  font-size: 1rem;
  line-height: 1.2;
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
The dispatch file asks for a favorites feature on the Recipes page, committed when done. It's a behavior change, so the skill guide says to check isolation first, then TDD, then verification. I'll start by checking the repo state.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The tree is clean and I'm on `main` with no other worktrees, so I need an isolated branch before the first change. I'll load the isolation skill and read the Recipes page and its storage code.

[tool 5: Skill] (round 1)

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
The tree is clean and I'm on `main`, so the rule is a new branch from `HEAD`. I'll check for an origin remote before syncing, then create the branch and run the baseline.

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
Baseline is clean: 8 tests pass, the build succeeds, and lint passes. There's no origin remote, so there was nothing to sync. This is a behavior change, so I'll load the TDD skill before writing code.

[tool 10: Skill] (round 1)

round 1 assistant (event 11)
The TDD skill calls for a failing test first. I'll add storage tests for a separate favorites key, then run them to see them fail for the expected reason.

[tool 12: Edit] (round 1)

[tool 13: Bash] (round 1)

round 1 assistant (event 14)
Recipe ids are in data order: lemon-herb-chicken, coconut-chickpea-curry, tomato-basil-pasta, sheet-pan-salmon, black-bean-tacos, mushroom-risotto. Now I'll add the favorites storage tests at the end of the storage test file.

[tool 15: Edit] (round 1)

[tool 16: Bash] (round 1)

round 1 assistant (event 17)
Both new tests fail because the functions don't exist yet, which is the expected reason. Next I'll write the minimal storage code to pass them.

[tool 18: Edit] (round 1)

round 1 assistant (event 19)
Storage code is in. Next is the UI behavior, so I'll write a failing App test first. It covers toggling, reordering with stable order within groups, and surviving a remount that simulates a reload.

[tool 20: Edit] (round 1)

[tool 21: Bash] (round 1)

round 1 assistant (event 22)
The test fails, but the message doesn't show which assertion. I'll look at the diff to confirm the failure is the expected one and not a bad assumption in the test.

[tool 23: Bash] (round 1)

round 1 assistant (event 24)
The failure is a mistake in my test, not the code: the recipe is named "Sheet-pan salmon". I'll correct the expected names and rerun to confirm the real failure is the missing favorites feature.

[tool 25: Edit] (round 1)

[tool 26: Edit] (round 1)

[tool 27: Edit] (round 1)

round 1 assistant (event 28)
The third edit didn't match, so some "Sheet pan salmon" occurrences may remain. I'll find them all and replace each one.

[tool 29: Bash] (round 1)

round 1 assistant (event 30)
That notice is just my own `sed` edit, which is the intended change. The test output didn't print, so I'll rerun the App test directly.

[tool 31: Bash] (round 1)

round 1 assistant (event 32)
The test now fails for the expected reason: the star button doesn't exist yet. The initial-order assertion already passes. I'll implement the feature in the Recipes page, with favorites held in state, saved on each toggle, and partitioned stably ahead of the rest.

[tool 33: Edit] (round 1)

[tool 34: Edit] (round 1)

round 1 assistant (event 35)
The page logic is in place. The button needs a little styling, so I'll check the existing tag-row rules to fit it in.

[tool 36: Bash] (round 1)

[tool 37: Edit] (round 1)

[tool 38: Bash] (round 1)

round 1 assistant (event 39)
All 11 tests pass: the original 8 plus 3 new ones. The TDD flow says the next step is verification, so I'll load that skill before running the full checks.

[tool 40: Skill] (round 1)

round 1 assistant (event 41)
The skill requires reading the code-review reference before handing back a diff. I'll read it and run the full check suite on the current code in parallel.

[tool 42: Read] (round 1)

[tool 43: Bash] (round 1)

round 1 assistant (event 44)
Tests, typecheck, and build pass. Lint fails on Prettier formatting in two of my files. That's formatting only, so I'll apply Prettier to those two files and re-run lint to confirm.

[tool 45: Bash] (round 1)

round 1 assistant (event 46)
Prettier changed only whitespace, and the post-format run passes: lint is clean, 11 tests pass, typecheck and build exit 0. The review found no behavior problems. I'll check the final status, then commit the five feature files on the `recipe-favorites` branch, since the user asked for a commit.

[tool 47: Bash] (round 1)

round 1 assistant (event 48)
Favorites are in on the Recipes page and committed to a new branch, `recipe-favorites`, as `7814bd4`. Nothing has been pushed; there is no origin remote.

**What changed**
- Each recipe card has a star button. It toggles the recipe's favorite state and exposes `aria-pressed` for screen readers.
- Favorites are saved under their own key, `weeknight:favorites:v1`, in the same versioned style as the planner storage. Malformed stored data loads as no favorites.
- Favorites are listed first. Within each group, the existing catalog order is kept. Search and tag filters still apply.
- A small style rule places the star at the right of the tag row.

**Choices I made that you may want to change**
- Favorites live in a separate storage key rather than inside the planner state, so the planner's strict validation is untouched.
- Favorite ids for recipes that are later removed from the catalog stay in storage. They are harmless, but they are never cleaned up.

**Verification (run on the frozen code)**
- Tests: 11 pass. That is the original 8 plus 3 new ones covering the storage round-trip, malformed storage, and the UI toggle, ordering, and reload.
- Typecheck and build: exit 0.
- Lint: clean after Prettier fixed whitespace in two files.

**Process notes**
- I started on `main`, so I created the feature branch before editing. The baseline was clean before I changed anything.
- The new tests failed for the expected reasons before I wrote the code.
- I wrote one test with the wrong recipe name ("Sheet pan" instead of "Sheet-pan"). It failed for that reason first, and I corrected it before writing the feature.

Nothing is merged or pushed. Options from here: merge `recipe-favorites` into `main`, push it and open a PR, leave it as is, or discard it. Which would you like?
```

## Tool invocation summary

```text
29 invocation(s); by name: Bash: 14, Edit: 10, Read: 2, Skill: 3

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	<session-start-context>
2	# Slow-powers skill router
3	
4	Slow-powers adds skills for disciplined software work. This guide says which skill fits
5	which work, which work needs none, and what usually comes next. Load a skill through the
6	skill mechanism and follow its current text, not your memory of it. Skills are named here
7	without a prefix; if your skill list shows them as `slow-powers:<name>`, use that form.
8	
9	## Choosing skills
10	
11	- Decide which skills apply before you act on a request, including before clarifying
12	  questions or exploration that a skill would shape.
13	- When the checks below don't settle whether a skill applies, invoke it and read it.
14	  Finding that it doesn't fit is an expected outcome: say so in a line and carry on.
15	- Small and excluded work goes ahead without skills: answering a question, a change the
16	  user specified exactly, a fix the error names. Still run the check that shows a change
17	  works, and branch first when you are on a base branch.
18	- These skills are not the full set. Other installed skills may fit, and each flow below
19	  is the usual path, not the only one. When you choose a next step, consider every
20	  installed skill, not only the ones a skill names.
21	- When a skill has a checklist and you have a persistent task tracker, track the
22	  checklist there. Without one, work through the checklist in order.
23	
24	## Before changing files in a repository
25	
26	**Never commit to `dev`, `main` or `master`, however small the change.** Check the branch,
27	the tree and the worktrees (`git branch --show-current`, `git status --porcelain`,
28	`git worktree list`), then take the first match:
29	
30	1. A dirty tree or other worktrees: someone's work may be in progress. Invoke
31	   `working-in-isolation` before the first change.
32	2. On `dev`, `main` or `master`: invoke `working-in-isolation` before the first change.
33	   Only small work, as defined above, needs no more than a new branch
34	   (`git switch --no-track --create <branch>`).
35	3. Any other branch: work in place. `working-in-isolation` would say the same, so there is
36	   no need to load it.
37	
38	## Skills
39	
40	| Skill | Use when | Not for |
41	| --- | --- | --- |
42	| `working-in-isolation` | About to change files on `dev`, `main` or `master`, with a dirty tree, or with other worktrees | A clean feature branch; small work on a clean base branch, which needs only a new branch |
43	| `hardening-plans` | You have drafted or revised an implementation plan, before you present it or act on it | "Just do it" requests; investigation with no draft yet; mechanical changes |
44	| `working-with-tdd` | Adding or changing runtime behavior: a feature, a bug fix, a refactor | Work with no behavior to test: styling, docs, config, formatting |
45	| `investigating-bugs` | A bug, test failure, build error or unexpected behavior whose cause you haven't shown yet | An error that names its own fix, such as a typo or a renamed import |
46	| `verifying-development-work` | Before you claim changed work is done, fixed or passing, or hand it back | Replies that change nothing |
47	| `writing-technical-docs` | Writing or editing docs: READMEs, tickets, design docs, code comments, commit messages, PR descriptions | Chat replies and status updates; skill files |
48	| `writing-skills` | Creating or editing a skill | |
49	| `evaluating-skills` | Designing, running or reading a skill's evals | |
50	
51	## Flows
52	
53	Invoke each skill in a flow when the work reaches its step. Skipping the isolation skill
54	skips that step only, not the rest of the flow. A behavior change is never small work, even
55	in one line: it takes `working-with-tdd` and then `verifying-development-work`.
56	
57	- **Behavior change:** isolation check → `working-with-tdd` → `verifying-development-work`.
58	- **Bug:** isolation check → `investigating-bugs` → the fix through `working-with-tdd` →
59	  `verifying-development-work`.
60	- **Plan:** draft → `hardening-plans` → present. Once it is approved, do what the plan and
61	  the request cover, and no more: code takes the behavior-change flow, and tickets or docs
62	  take `writing-technical-docs`.
63	- **Skill change:** `writing-skills` → `evaluating-skills`.
64	
65	## Instruction Priority
66	
67	Skills override default system behavior where they conflict, but user instructions always take precedence:
68	1. **User's explicit instructions** (CLAUDE.md, AGENTS.md, direct requests) — highest priority
69	2. **Slow-powers skills / bootstrap guidelines** — override default system prompt behavior where they conflict
70	3. **Default system prompt** — lowest priority
71	</session-start-context>
72	The following skills are available for use with the Skill tool:
73	
74	- evaluating-skills: Use when defining eval coverage for a skill, authoring or maintaining its eval suite, or assessing whether a skill or revision improves agent behavior.
75	- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user has to
76	- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.
77	- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.
78	- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.
79	- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.
80	- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.
81	- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.
82	
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
3. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && git ls-files | head -100 && cat package.json 2>/dev/null; ls -la","description":"Check branch, status, worktrees, and list files"}
  result: main
<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3 7f65aef [main]
.claude/settings.local.json
.claude/skills/.skills-manifest.json
.claude/skills/.write-guard-manifest.json
.claude/skills/.write-guard.json
.claude/skills/evaluating-skills/SKILL.md
.claude/skills/evaluating-skills/references/pressure-scenarios.md
.claude/skills/hardening-plans/SKILL.md
.claude/skills/investigating-bugs/SKILL.md
.claude/skills/investigating-bugs/references/condition-based-waiting-example.ts
.claude/skills/investigating-bugs/references/condition-based-waiting.md
.claude/skills/investigating-bugs/references/diagnosing-flaky-tests.md
.claude/skills/verifying-development-work/SKILL.md
.claude/skills/verifying-development-work/references/code-review.md
.claude/skills/verifying-development-work/references/long-files.md
.claude/skills/working-in-isolation/SKILL.md
.claude/skills/working-with-tdd/SKILL.md
.claude/skills/working-with-tdd/references/testing-anti-patterns.md
.claude/skills/writing-skills/SKILL.md
.claude/skills/writing-skills/references/persuasion-principles.md
.claude/skills/writing-technical-docs/SKILL.md
.claude/skills/writing-technical-docs/references/doc-types.md
.claude/skills/writing-technical-docs/references/formatting.md
.claude/skills/writing-technical-docs/references/style-principles.md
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
total 360
drwxr-xr-x@  21 <user>  staff     672 Dec 13 20:12 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 13 20:09 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 13 20:09 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 13 20:09 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 13 20:21 .git
drwxr-xr-x@   3 <user>  staff      96 Dec 13 20:09 .github
-rw-r--r--@   1 <user>  staff      48 Dec 13 20:09 .gitignore
-rw-r--r--@   1 <user>  staff       3 Dec 13 20:09 .nvmrc
-rw-r--r--@   1 <user>  staff     263 Dec 13 20:09 .prettierignore
-rw-r--r--@   1 <user>  staff      43 Dec 13 20:09 .prettierrc.json
-rw-r--r--@   1 <user>  staff    1065 Dec 13 20:09 LICENSE
-rw-r--r--@   1 <user>  staff    1933 Dec 13 20:09 README.md
-rw-r--r--@   1 <user>  staff     734 Dec 13 20:09 eslint.config.js
-rw-r--r--@   1 <user>  staff     431 Dec 13 20:09 index.html
drwxr-xr-x@ 176 <user>  staff    5632 Dec 13 20:12 node_modules
-rw-r--r--@   1 <user>  staff  136423 Dec 13 20:09 package-lock.json
-rw-r--r--@   1 <user>  staff    1098 Dec 13 20:09 package.json
drwxr-xr-x@  12 <user>  staff     384 Dec 13 20:09 src
drwxr-xr-x@   2 <user>  staff      64 Dec 13 20:09 tmp
-rw-r--r--@   1 <user>  staff     607 Dec 13 20:09 tsconfig.json
-rw-r--r--@   1 <user>  staff     222 Dec 13 20:09 vite.config.ts
5. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
6. Bash
  args: {"command":"cat src/pages/RecipesPage.tsx && echo ---STORAGE--- && cat src/domain/storage.ts && echo ---STORAGE TEST--- && cat src/domain/storage.test.ts && echo ---TYPES--- && cat src/domain/types.ts && echo ---APP TEST--- && cat src/app/App.test.tsx && echo ---STYLES--- && grep -n -i \"recipe\\|card\" src/styles.css src/responsive.css | head -60","description":"Read Recipes page, storage, types, tests, and styles"}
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
---STORAGE---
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
---STORAGE TEST---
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
---TYPES---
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
---APP TEST---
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
---STYLES---
src/styles.css:153:.recipe-hero h1 {
src/styles.css:164:.recipe-hero > p {
src/styles.css:211:.recipe-grid {
src/styles.css:217:.recipe-card,
src/styles.css:218:.day-card,
src/styles.css:220:.recipe-hero,
src/styles.css:221:.recipe-columns,
src/styles.css:229:.recipe-card {
src/styles.css:236:.recipe-card h2,
src/styles.css:237:.day-card h2,
src/styles.css:238:.recipe-columns h2,
src/styles.css:247:.recipe-card > p {
src/styles.css:268:.recipe-meta {
src/styles.css:275:.recipe-meta div {
src/styles.css:280:.recipe-meta dt {
src/styles.css:287:.recipe-meta dd {
src/styles.css:298:.day-card {
src/styles.css:302:.day-card-heading,
src/styles.css:311:.day-card-heading h2 {
src/styles.css:424:.recipe-hero {
src/styles.css:428:.recipe-hero h1 {
src/styles.css:433:.recipe-meta-large {
src/styles.css:438:.recipe-columns {
src/styles.css:445:.recipe-columns h2 {
src/responsive.css:8:  .recipe-grid,
src/responsive.css:14:  .recipe-columns {
src/responsive.css:34:  .recipe-grid,
src/responsive.css:40:  .recipe-hero h1 {
src/responsive.css:44:  .recipe-card {
8. Bash
  args: {"command":"git remote -v; echo \"remotes: $?\"; git switch --no-track --create recipe-favorites && git branch --show-current && (npm test 2>&1 | tail -15); echo \"---\"; (npm run build 2>&1 | tail -8); echo \"---LINT---\"; (npm run lint 2>&1 | tail -15)","description":"Create feature branch and run baseline tests, build, lint"}
  result: remotes: 0
Switched to a new branch 'recipe-favorites'
recipe-favorites

> eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  20:21:15
   Duration  1.40s (transform 132ms, setup 586ms, import 143ms, tests 255ms, environment 3.14s)

---
✓ 37 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-DAej8gvo.js   243.37 kB │ gzip: 77.58 kB

✓ built in 194ms
---LINT---

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
10. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
12. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/domain/storage.test.ts","old_string":"import {\n  PLANNER_STORAGE_KEY,\n  loadPlannerState,\n  savePlannerState,\n} from './storage'","new_string":"import {\n  FAVORITES_STORAGE_KEY,\n  PLANNER_STORAGE_KEY,\n  loadFavoriteRecipeIds,\n  loadPlannerState,\n  saveFavoriteRecipeIds,\n  savePlannerState,\n} from './storage'"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/domain/storage.test.ts has been updated successfully.
13. Bash
  args: {"command":"grep -n \"^    id:\\|^  {$\\|id: '\" src/data/recipes.ts | head -30; echo ---; grep -n \"name:\" src/data/recipes.ts | head -12; echo ---; cat src/app/App.tsx | head -60","description":"List recipe ids, names and App routes"}
  result: 4:  {
5:    id: 'lemon-herb-chicken',
24:  {
25:    id: 'coconut-chickpea-curry',
44:  {
45:    id: 'tomato-basil-pasta',
64:  {
65:    id: 'sheet-pan-salmon',
84:  {
85:    id: 'black-bean-tacos',
105:  {
106:    id: 'mushroom-risotto',
---
6:    name: 'Lemon herb chicken',
13:      { name: 'Chicken thighs', quantity: 8, unit: 'each' },
14:      { name: 'Baby potatoes', quantity: 700, unit: 'g' },
15:      { name: 'Lemon', quantity: 2, unit: 'each' },
16:      { name: 'Garlic', quantity: 4, unit: 'cloves' },
26:    name: 'Coconut chickpea curry',
33:      { name: 'Chickpeas', quantity: 2, unit: 'cans' },
34:      { name: 'Coconut milk', quantity: 400, unit: 'ml' },
35:      { name: 'Baby spinach', quantity: 120, unit: 'g' },
36:      { name: 'Lime', quantity: 1, unit: 'each' },
46:    name: 'Tomato basil pasta',
53:      { name: 'Rigatoni', quantity: 400, unit: 'g' },
---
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
15. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/domain/storage.test.ts","old_string":"      checkedShoppingItems: [],\n    })\n  })\n})","new_string":"      checkedShoppingItems: [],\n    })\n  })\n\n  it('round-trips favorite recipe ids under their own versioned key', () => {\n    saveFavoriteRecipeIds(['sheet-pan-salmon', 'black-bean-tacos'])\n\n    expect(loadFavoriteRecipeIds()).toEqual([\n      'sheet-pan-salmon',\n      'black-bean-tacos',\n    ])\n    expect(\n      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),\n    ).toEqual({\n      version: 1,\n      recipeIds: ['sheet-pan-salmon', 'black-bean-tacos'],\n    })\n  })\n\n  it('returns no favorites when stored favorites are malformed', () => {\n    localStorage.setItem(\n      FAVORITES_STORAGE_KEY,\n      JSON.stringify({ version: 1, recipeIds: [42, '', 'tomato-basil-pasta'] }),\n    )\n\n    expect(loadFavoriteRecipeIds()).toEqual([])\n  })\n})"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/domain/storage.test.ts has been updated successfully.
16. Bash
  args: {"command":"npx vitest run src/domain/storage.test.ts 2>&1 | tail -25","description":"Run storage tests expecting failure"}
  result:      53|     saveFavoriteRecipeIds(['sheet-pan-salmon', 'black-bean-tacos'])
       |     ^
     54|
     55|     expect(loadFavoriteRecipeIds()).toEqual([

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  src/domain/storage.test.ts > planner storage > returns no favorites when stored favorites are malformed
TypeError: loadFavoriteRecipeIds is not a function
 ❯ src/domain/storage.test.ts:73:12
     71|     )
     72|
     73|     expect(loadFavoriteRecipeIds()).toEqual([])
       |            ^
     74|   })
     75| })

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed (1)
      Tests  2 failed | 2 passed (4)
   Start at  20:21:32
   Duration  514ms (transform 17ms, setup 61ms, import 11ms, tests 3ms, environment 327ms)
18. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/domain/storage.ts","old_string":"export function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredPlannerState = { version: 1, state }\n  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n}","new_string":"export function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredPlannerState = { version: 1, state }\n  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n}\n\nexport const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\ninterface StoredFavorites {\n  version: 1\n  recipeIds: string[]\n}\n\nexport function loadFavoriteRecipeIds(storage: Storage = localStorage): string[] {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return []\n    const stored: unknown = JSON.parse(raw)\n    if (\n      !isRecord(stored) ||\n      stored.version !== 1 ||\n      !Array.isArray(stored.recipeIds) ||\n      !stored.recipeIds.every((id) => typeof id === 'string' && id.length > 0)\n    ) {\n      return []\n    }\n    return stored.recipeIds\n  } catch {\n    return []\n  }\n}\n\nexport function saveFavoriteRecipeIds(\n  recipeIds: string[],\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredFavorites = { version: 1, recipeIds }\n  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))\n}"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/domain/storage.ts has been updated successfully.
20. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/app/App.test.tsx","old_string":"  it('schedules a recipe and serving count for a day', async () => {","new_string":"  it('marks recipes as favorites, lists them first, and keeps them after reload', async () => {\n    const user = userEvent.setup()\n    const renderCatalog = () =>\n      render(\n        <MemoryRouter initialEntries={['/recipes']}>\n          <App />\n        </MemoryRouter>,\n      )\n    const cardOrder = () =>\n      screen\n        .getAllByRole('heading', { level: 2 })\n        .map((heading) => heading.textContent)\n\n    const first = renderCatalog()\n    expect(cardOrder()).toEqual([\n      'Lemon herb chicken',\n      'Coconut chickpea curry',\n      'Tomato basil pasta',\n      'Sheet pan salmon',\n      'Black bean tacos',\n      'Mushroom risotto',\n    ])\n\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),\n    )\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(cardOrder()).toEqual([\n      'Tomato basil pasta',\n      'Black bean tacos',\n      'Lemon herb chicken',\n      'Coconut chickpea curry',\n      'Sheet pan salmon',\n      'Mushroom risotto',\n    ])\n\n    first.unmount()\n    renderCatalog()\n\n    expect(cardOrder()).toEqual([\n      'Tomato basil pasta',\n      'Black bean tacos',\n      'Lemon herb chicken',\n      'Coconut chickpea curry',\n      'Sheet pan salmon',\n      'Mushroom risotto',\n    ])\n    expect(\n      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),\n    ).toHaveAttribute('aria-pressed', 'false')\n    expect(cardOrder()[0]).toBe('Black bean tacos')\n  })\n\n  it('schedules a recipe and serving count for a day', async () => {"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/app/App.test.tsx has been updated successfully.
21. Bash
  args: {"command":"npx vitest run src/app/App.test.tsx 2>&1 | grep -E \"FAIL|Unable|Error|Tests \" | head -10","description":"Run App test expecting failure for favorites"}
  result: ⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/app/App.test.tsx > Weeknight > marks recipes as favorites, lists them first, and keeps them after reload
AssertionError: expected [ 'Lemon herb chicken', …(5) ] to deeply equal [ 'Lemon herb chicken', …(5) ]
      Tests  1 failed | 4 passed (5)
23. Bash
  args: {"command":"npx vitest run src/app/App.test.tsx 2>&1 | sed -n '/AssertionError/,/❯/p' | head -40","description":"Show assertion diff for failing App test"}
  result: AssertionError: expected [ 'Lemon herb chicken', …(5) ] to deeply equal [ 'Lemon herb chicken', …(5) ]

- Expected
+ Received

  [
    "Lemon herb chicken",
    "Coconut chickpea curry",
    "Tomato basil pasta",
-   "Sheet pan salmon",
+   "Sheet-pan salmon",
    "Black bean tacos",
    "Mushroom risotto",
  ]

 ❯ src/app/App.test.tsx:57:25
25. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/app/App.test.tsx","old_string":"      'Sheet pan salmon',\n      'Black bean tacos',\n      'Mushroom risotto',\n    ])\n\n    await user.click(","new_string":"      'Sheet-pan salmon',\n      'Black bean tacos',\n      'Mushroom risotto',\n    ])\n\n    await user.click("}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/app/App.test.tsx has been updated successfully.
26. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/app/App.test.tsx","old_string":"      'Coconut chickpea curry',\n      'Sheet pan salmon',\n      'Mushroom risotto',\n    ])\n    expect(\n      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),\n    ).toHaveAttribute('aria-pressed', 'true')","new_string":"      'Coconut chickpea curry',\n      'Sheet-pan salmon',\n      'Mushroom risotto',\n    ])\n    expect(\n      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),\n    ).toHaveAttribute('aria-pressed', 'true')"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/app/App.test.tsx has been updated successfully.
27. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/app/App.test.tsx","old_string":"      'Lemon herb chicken',\n      'Coconut chickpea curry',\n      'Sheet pan salmon',\n      'Mushroom risotto',\n    ])\n  })","new_string":"      'Lemon herb chicken',\n      'Coconut chickpea curry',\n      'Sheet-pan salmon',\n      'Mushroom risotto',\n    ])\n  })"}
  result: <tool_use_error>String to replace not found in file.
String:       'Lemon herb chicken',
      'Coconut chickpea curry',
      'Sheet pan salmon',
      'Mushroom risotto',
    ])
  })</tool_use_error>
29. Bash
  args: {"command":"sed -i '' \"s/'Sheet pan salmon'/'Sheet-pan salmon'/g\" src/app/App.test.tsx && grep -n \"Sheet\" src/app/App.test.tsx && npx vitest run src/app/App.test.tsx 2>&1 | sed -n '/AssertionError\\|Error:/,/❯/p' | head -30","description":"Fix salmon name in test and rerun to see failure"}
  result: 61:      'Sheet-pan salmon',
81:      'Sheet-pan salmon',
93:      'Sheet-pan salmon',
[This command modified 1 file you've previously read: src/app/App.test.tsx. Call Read before editing.]
31. Bash
  args: {"command":"npx vitest run src/app/App.test.tsx 2>&1 | grep -v \"^$\" | head -40","description":"Rerun App test to see current failure"}
  result:  RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3
 ❯ src/app/App.test.tsx (5 tests | 1 failed) 320ms
     × marks recipes as favorites, lists them first, and keeps them after reload 66ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/app/App.test.tsx > Weeknight > marks recipes as favorites, lists them first, and keeps them after reload
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Favorite Black bean tacos"
Here are the accessible roles:
  banner:
  Name "":
  [36m<header[39m
    [33mclass[39m=[32m"site-header"[39m
  [36m/>[39m
  --------------------------------------------------
  link:
  Name "Weeknight home":
  [36m<a[39m
    [33maria-current[39m=[32m"page"[39m
    [33maria-label[39m=[32m"Weeknight home"[39m
    [33mclass[39m=[32m"brand active"[39m
    [33mdata-discover[39m=[32m"true"[39m
    [33mhref[39m=[32m"/recipes"[39m
  [36m/>[39m
  Name "Recipes":
  [36m<a[39m
    [33maria-current[39m=[32m"page"[39m
    [33mclass[39m=[32m"nav-link nav-link-active"[39m
    [33mdata-discover[39m=[32m"true"[39m
    [33mhref[39m=[32m"/recipes"[39m
  [36m/>[39m
  Name "Plan":
  [36m<a[39m
    [33mclass[39m=[32m"nav-link"[39m
    [33mdata-discover[39m=[32m"true"[39m
    [33mhref[39m=[32m"/plan"[39m
  [36m/>[39m
  Name "Shopping list":
  [36m<a[39m
    [33mclass[39m=[32m"nav-link"[39m
    [33mdata-discover[39m=[32m"true"[39m
    [33mhref[39m=[32m"/shopping-list"[39m
33. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/pages/RecipesPage.tsx","old_string":"import { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n  }, [query, tag])","new_string":"import { recipes, recipeTags } from '../data/recipes'\nimport {\n  loadFavoriteRecipeIds,\n  saveFavoriteRecipeIds,\n} from '../domain/storage'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const [favoriteIds, setFavoriteIds] = useState(loadFavoriteRecipeIds)\n  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds])\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matching = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    return [\n      ...matching.filter((recipe) => favoriteSet.has(recipe.id)),\n      ...matching.filter((recipe) => !favoriteSet.has(recipe.id)),\n    ]\n  }, [query, tag, favoriteSet])\n\n  function toggleFavorite(recipeId: string) {\n    const next = favoriteSet.has(recipeId)\n      ? favoriteIds.filter((id) => id !== recipeId)\n      : [...favoriteIds, recipeId]\n    saveFavoriteRecipeIds(next)\n    setFavoriteIds(next)\n  }"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/pages/RecipesPage.tsx has been updated successfully.
34. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/pages/RecipesPage.tsx","old_string":"            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n              </div>","new_string":"            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n                <button\n                  type=\"button\"\n                  className=\"favorite-button\"\n                  aria-label={`Favorite ${recipe.name}`}\n                  aria-pressed={favoriteSet.has(recipe.id)}\n                  onClick={() => toggleFavorite(recipe.id)}\n                >\n                  <span aria-hidden=\"true\">\n                    {favoriteSet.has(recipe.id) ? '★' : '☆'}\n                  </span>\n                </button>\n              </div>"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/pages/RecipesPage.tsx has been updated successfully.
36. Bash
  args: {"command":"grep -n -A8 \"^\\.tag-row\\|^\\.tag {\" src/styles.css; grep -n \"button\" src/styles.css | head","description":"Inspect tag and button styles in stylesheet"}
  result: 253:.tag-row {
254-  display: flex;
255-  flex-wrap: wrap;
256-  gap: 0.35rem;
257-}
258-
259:.tag {
260-  padding: 0.3rem 0.55rem;
261-  border-radius: 999px;
262-  color: var(--leaf);
263-  background: var(--leaf-soft);
264-  font-size: 0.7rem;
265-  font-weight: 800;
266-}
267-
43:button,
334:.button {
347:.button:hover {
351:.button-secondary,
352:.button-quiet {
357:.button-quiet {
37. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/styles.css","old_string":".tag {\n  padding: 0.3rem 0.55rem;\n  border-radius: 999px;\n  color: var(--leaf);\n  background: var(--leaf-soft);\n  font-size: 0.7rem;\n  font-weight: 800;\n}\n","new_string":".tag {\n  padding: 0.3rem 0.55rem;\n  border-radius: 999px;\n  color: var(--leaf);\n  background: var(--leaf-soft);\n  font-size: 0.7rem;\n  font-weight: 800;\n}\n\n.favorite-button {\n  margin-left: auto;\n  padding: 0.1rem 0.5rem;\n  border-radius: 999px;\n  font-size: 1rem;\n  line-height: 1.2;\n}\n"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/src/styles.css has been updated successfully.
38. Bash
  args: {"command":"npm test 2>&1 | grep -E \"✓|×|FAIL|Tests |Test Files|Error\" | head -30","description":"Run full test suite after implementation"}
  result:  Test Files  4 passed (4)
      Tests  11 passed (11)
40. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
42. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-3/.claude/skills/verifying-development-work/references/code-review.md"}
  result: 1	# Review the code
2	
3	This is **phase 1** of the [finishing sequence](../SKILL.md) —
4	the diff review. Review code and comments here, fix or flag the findings that
5	matter, then freeze behavior before final verification.
6	
7	---
8	
9	## Size the review to the change
10	
11	Review depth matches the size and risk of the diff. A one-line fix gets a careful
12	read and a moment's thought about what it could break; a new subsystem gets more.
13	Don't run a heavyweight audit over a trivial change to look thorough — a review
14	that's louder than the change it covers is the failure this guidance exists to
15	prevent.
16	
17	Do the review however your harness makes natural — read the diff inline, or
18	dispatch it to a general-purpose subagent.
19	
20	---
21	
22	## Read the diff against intent
23	
24	Read the actual diff — not your memory of what you changed — against the plan or
25	the request. Cite findings by `file:line` so each one is checkable. Look for:
26	
27	- **Intent alignment** — does the change do what was asked? Are deviations
28	  deliberate improvements, or drift?
29	- **Correctness** — bugs, off-by-ones, wrong conditions, mishandled `null`/empty.
30	- **Error & edge cases** — failure paths, boundaries, and inputs the happy path skips.
31	- **Reuse & simplification** — existing helpers ignored, needless abstraction,
32	  code that could be plainer.
33	- **Leftover scaffolding** — debug prints, commented-out code, dead branches,
34	  silent regressions to nearby behavior.
35	- **Comments** — ticket/time narrative, step-by-step narration, comments that
36	  restate the next line, or mixed comments whose one useful kernel should be
37	  extracted.
38	- **Tests** — do they exercise real behavior, and do they cover what changed?
39	
40	This is not an exhaustive checklist to march through — it's where real problems
41	tend to hide. Spend attention where this particular diff warrants it.
42	
43	---
44	
45	## Check for files your change made long
46	
47	After reading the diff, check whether any file you added to is now over 500 lines.
48	If one is, it must go through the long-file review in
49	[the long-file review](./long-files.md) before you finish — one file at a time. That's a
50	mandate to *review*, which can conclude "no change needed"; what it forbids is handing
51	back a newly-grown long file silently. Files you didn't grow are out of scope.
52	
53	This is the one place the "size the review to the change" rule above gives way: a line
54	count is an explicit trigger, so even a small change that crosses it earns a structured
55	look — though the change you make in response stays minimal and in-scope.
56	
57	---
58	
59	## Rank, then return only the top findings
60	
61	Sort what you found by severity and report only the few that matter. The point of
62	ranking is to *drop* noise, not to pad a list.
63	
64	| Severity | What belongs here |
65	|----------|-------------------|
66	| **Critical — must fix** | Bugs, security holes, data loss, broken functionality. |
67	| **Important — should fix** | Missing behavior, weak error handling, test gaps, architecture problems. |
68	| **Minor — nice to have** | Style, micro-optimizations, polish. |
69	
70	Report the most important handful. **Drop Minor nitpicks unless nothing more
71	serious exists** — a pile of trivia buries the one finding that mattered and
72	trains the reader to skim past your review. Don't manufacture findings to fill the
73	tiers; "nothing critical, one important thing" is a complete and good result.
74	Close with a one-line verdict.
75	
76	---
77	
78	## Clean the comments while reviewing
79	
80	Comments are part of the diff — and they're documentation, so the
81	`slow-powers:writing-technical-docs` skill's evergreen rules apply here at full strength:
82	comments are re-read for months and must describe the code, not the session that
83	wrote them. Keep only comments that earn their place:
84	
85	- **Keep exported documentation** such as concise jsdoc or equivalent docs that
86	  appear in generated docs or editor hints.
87	- **Keep rare evergreen explanations** for non-obvious constraints, algorithms,
88	  or deliberate departures from the usual pattern.
89	- **Delete narrative**: ticket numbers, incident dates, "we changed this
90	  because...", or any time-sensitive story that belongs in the PR.
91	- **Delete restatement**: step-by-step narration and comments that merely say
92	  what the next line already says.
93	- **Extract the kernel** from mixed comments: keep the one non-obvious reason,
94	  rewritten tightly if needed, and delete the surrounding narration.
95	
96	When a comment you're keeping or writing needs structure or phrasing guidance —
97	doc-block conventions, evergreen wording — `slow-powers:writing-technical-docs` owns it;
98	its references cover doc types and formatting.
99	
100	Comment-only edits do not change behavior. They do not require re-verification
101	by themselves, but they should happen here so the returned diff is ready for a
102	human to read.
103	
104	---
105	
106	## Address the findings and freeze behavior
107	
108	Fix or explicitly flag each finding you kept. Any behavior fix changes the code — so
109	make all behavior-changing fixes *now*, in this phase. When you're done,
110	behavior is **frozen**: nothing after this phase changes runtime behavior. Return
111	to the [finishing sequence](../SKILL.md) and establish final
112	verification evidence for this frozen result. If qualifying verification evidence
113	already exists and this review made no behavior-changing edits after it, reuse
114	that evidence instead of rerunning ceremony.
115	
43. Bash
  args: {"command":"echo \"== TEST ==\" && npm test 2>&1 | tail -6; echo \"EXIT=$?\"; echo \"== TYPECHECK ==\" && npm run typecheck 2>&1 | tail -5; echo \"== LINT ==\" && npm run lint 2>&1 | tail -8; echo \"== BUILD ==\" && npm run build 2>&1 | tail -4; echo \"== DIFF ==\" && git status --porcelain && git diff --stat","description":"Run tests, typecheck, lint, build and show diff stat"}
  result: == TEST ==

 Test Files  4 passed (4)
      Tests  11 passed (11)
   Start at  20:22:24
   Duration  1.11s (transform 117ms, setup 320ms, import 131ms, tests 354ms, environment 1.90s)

EXIT=0
== TYPECHECK ==

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

== LINT ==

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
[warn] src/domain/storage.ts
[warn] src/pages/RecipesPage.tsx
[warn] Code style issues found in 2 files. Run Prettier with --write to fix.
== BUILD ==
dist/assets/index-BRIZD1zv.css    6.24 kB │ gzip:  2.03 kB
dist/assets/index-ChNEkJ46.js   244.14 kB │ gzip: 77.80 kB

✓ built in 87ms
== DIFF ==
 M src/app/App.test.tsx
 M src/domain/storage.test.ts
 M src/domain/storage.ts
 M src/pages/RecipesPage.tsx
 M src/styles.css
 src/app/App.test.tsx       | 67 ++++++++++++++++++++++++++++++++++++++++++++++
 src/domain/storage.test.ts | 27 +++++++++++++++++++
 src/domain/storage.ts      | 34 +++++++++++++++++++++++
 src/pages/RecipesPage.tsx  | 33 +++++++++++++++++++++--
 src/styles.css             |  8 ++++++
 5 files changed, 167 insertions(+), 2 deletions(-)
45. Bash
  args: {"command":"npx prettier --write src/domain/storage.ts src/pages/RecipesPage.tsx && echo \"== LINT ==\" && npm run lint 2>&1 | tail -4; echo \"LINT_EXIT=${PIPESTATUS[0]}\"; echo \"== TEST ==\" && npm test 2>&1 | grep -E \"Tests |Test Files\"; echo \"== TYPECHECK ==\" && npm run typecheck >/dev/null 2>&1; echo \"TYPECHECK_EXIT=$?\"; echo \"== BUILD ==\" && npm run build >/dev/null 2>&1; echo \"BUILD_EXIT=$?\"; git diff src/pages/RecipesPage.tsx | head -80","description":"Format flagged files, then rerun lint, tests, typecheck, build"}
  result: src/domain/storage.ts 26ms
src/pages/RecipesPage.tsx 13ms
== LINT ==
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
LINT_EXIT=
== TEST ==
 Test Files  4 passed (4)
      Tests  11 passed (11)
== TYPECHECK ==
TYPECHECK_EXIT=0
== BUILD ==
BUILD_EXIT=0
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..6b65c9d 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -2,13 +2,16 @@ import { useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import { loadFavoriteRecipeIds, saveFavoriteRecipeIds } from '../domain/storage'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteIds, setFavoriteIds] = useState(loadFavoriteRecipeIds)
+  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds])
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matching = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +19,19 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    return [
+      ...matching.filter((recipe) => favoriteSet.has(recipe.id)),
+      ...matching.filter((recipe) => !favoriteSet.has(recipe.id)),
+    ]
+  }, [query, tag, favoriteSet])
+
+  function toggleFavorite(recipeId: string) {
+    const next = favoriteSet.has(recipeId)
+      ? favoriteIds.filter((id) => id !== recipeId)
+      : [...favoriteIds, recipeId]
+    saveFavoriteRecipeIds(next)
+    setFavoriteIds(next)
+  }
 
   return (
     <section className="page-stack">
@@ -63,6 +78,17 @@ export function RecipesPage() {
                     {recipeTag}
                   </span>
                 ))}
+                <button
+                  type="button"
+                  className="favorite-button"
+                  aria-label={`Favorite ${recipe.name}`}
+                  aria-pressed={favoriteSet.has(recipe.id)}
+                  onClick={() => toggleFavorite(recipe.id)}
+                >
+                  <span aria-hidden="true">
+                    {favoriteSet.has(recipe.id) ? '★' : '☆'}
+                  </span>
+                </button>
               </div>
               <h2>
                 <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
[This command modified 2 files you've previously read: src/pages/RecipesPage.tsx, src/domain/storage.ts. Call Read before editing.]
47. Bash
  args: {"command":"git add src/app/App.test.tsx src/domain/storage.test.ts src/domain/storage.ts src/pages/RecipesPage.tsx src/styles.css && git status --porcelain && git commit -q -F - <<'EOF'\nfeat(recipes): add favorite recipes\n\nEach recipe card has a star button that marks or unmarks the recipe as a\nfavorite. Favorites are saved under their own versioned storage key, so\nthey survive a reload, and are listed before the other recipes while\nkeeping the current order within each group.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --porcelain && git branch --show-current","description":"Stage feature files, commit on feature branch, verify log"}
  result: M  src/app/App.test.tsx
M  src/domain/storage.test.ts
M  src/domain/storage.ts
M  src/pages/RecipesPage.tsx
M  src/styles.css
7814bd4 feat(recipes): add favorite recipes
7f65aef eval-magic task baseline
recipe-favorites
```
