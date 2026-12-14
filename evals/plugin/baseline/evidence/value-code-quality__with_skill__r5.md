# Judge evidence bundle

- Evidence bytes: 98302
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: true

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
Favorites are in place on the Recipes page and committed as `f7a89e9` on a new branch, `feature/recipe-favorites`. I didn't merge or push anything.

**What changed**
- **Star button:** each recipe card has a star that toggles the recipe as a favorite. It exposes `aria-pressed` and the label "Favorite <recipe name>".
- **Persistence:** favorites are stored under their own localStorage key, `weeknight:favorites:v1`. They survive a reload. I kept them out of the planner state so the existing planner storage and its test stay as they were.
- **Ordering:** favorites are listed first, and each group keeps the catalog order. Search and tag filters apply before the favorites sort.

**Verification**
- Tests went red first, then green. The suite is now 19 tests, up from 8. The new ones cover storage round-trips and malformed data, the toggle and ordering helpers, and the UI cases: toggling, and favorites persisting across a remount that stands in for a reload.
- `test`, `typecheck`, `lint` (ESLint plus Prettier), and `build` all exit 0 on the committed code.
- I didn't run the app in a browser, so the star styling is unchecked visually.

**Review**
- The diff review found nothing that needed a behavior change.

**Choices I made**
- A separate storage key rather than extending the planner state. Extending it would have changed the planner's round-trip contract.
- The star's accessible name is stable, and the pressed state carries the on/off meaning.

**Git**
- I branched off `main` because the tree was on `main`. There is no git remote, so I didn't sync or push.

Options from here: merge `feature/recipe-favorites` into `main`, leave the branch as it is, or discard it. Tell me which you want.
```

## Diff evidence

- 7 files, +266/-25 lines, 17 hunks
- Captured patch: 11656 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +54/-0)
- src/domain/favorites.test.ts (added, +47/-0)
- src/domain/favorites.ts (added, +20/-0)
- src/domain/storage.test.ts (modified, +35/-0)
- src/domain/storage.ts (modified, +36/-0)
- src/pages/RecipesPage.tsx (modified, +49/-25)
- src/styles.css (modified, +25/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..7affb34 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -40,6 +40,60 @@ describe('Weeknight', () => {
     expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
   })
 
+  it('marks and unmarks recipes as favorites', async () => {
+    const user = userEvent.setup()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    const star = screen.getByRole('button', {
+      name: 'Favorite Lemon herb chicken',
+    })
+    expect(star).toHaveAttribute('aria-pressed', 'false')
+
+    await user.click(star)
+    expect(star).toHaveAttribute('aria-pressed', 'true')
+
+    await user.click(star)
+    expect(star).toHaveAttribute('aria-pressed', 'false')
+  })
+
+  it('keeps favorites after a reload and lists them before other recipes', async () => {
+    const user = userEvent.setup()
+    const first = render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
+    )
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),
+    )
+    first.unmount()
+
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    const titles = screen
+      .getAllByRole('heading', { level: 2 })
+      .map((heading) => heading.textContent)
+    expect(titles.slice(0, 2)).toEqual(['Sheet-pan salmon', 'Black bean tacos'])
+    expect(
+      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(
+      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
+    ).toHaveAttribute('aria-pressed', 'false')
+  })
+
   it('schedules a recipe and serving count for a day', async () => {
     const user = userEvent.setup()
     render(
diff --git a/src/domain/favorites.test.ts b/src/domain/favorites.test.ts
new file mode 100644
index 0000000..17753f4
--- /dev/null
+++ b/src/domain/favorites.test.ts
@@ -0,0 +1,47 @@
+import { describe, expect, it } from 'vitest'
+
+import { orderFavoritesFirst, toggleFavorite } from './favorites'
+
+describe('toggleFavorite', () => {
+  it('adds a recipe id that is not yet a favorite', () => {
+    expect(toggleFavorite(['a'], 'b')).toEqual(['a', 'b'])
+  })
+
+  it('removes a recipe id that is already a favorite', () => {
+    expect(toggleFavorite(['a', 'b'], 'a')).toEqual(['b'])
+  })
+
+  it('does not mutate the input list', () => {
+    const ids = ['a']
+    toggleFavorite(ids, 'b')
+    expect(ids).toEqual(['a'])
+  })
+})
+
+describe('orderFavoritesFirst', () => {
+  const recipes = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }]
+
+  it('lists favorites first and keeps the current order within each group', () => {
+    expect(orderFavoritesFirst(recipes, ['c', 'a']).map((r) => r.id)).toEqual([
+      'a',
+      'c',
+      'b',
+      'd',
+    ])
+  })
+
+  it('returns the original order when there are no favorites', () => {
+    expect(orderFavoritesFirst(recipes, []).map((r) => r.id)).toEqual([
+      'a',
+      'b',
+      'c',
+      'd',
+    ])
+  })
+
+  it('ignores favorite ids that match no recipe', () => {
+    expect(
+      orderFavoritesFirst(recipes, ['missing', 'b']).map((r) => r.id),
+    ).toEqual(['b', 'a', 'c', 'd'])
+  })
+})
diff --git a/src/domain/favorites.ts b/src/domain/favorites.ts
new file mode 100644
index 0000000..23acadd
--- /dev/null
+++ b/src/domain/favorites.ts
@@ -0,0 +1,20 @@
+export function toggleFavorite(
+  favoriteIds: string[],
+  recipeId: string,
+): string[] {
+  return favoriteIds.includes(recipeId)
+    ? favoriteIds.filter((id) => id !== recipeId)
+    : [...favoriteIds, recipeId]
+}
+
+/** Stable partition: favorites first, each group keeps its input order. */
+export function orderFavoritesFirst<T extends { id: string }>(
+  recipes: T[],
+  favoriteIds: string[],
+): T[] {
+  const favorites = new Set(favoriteIds)
+  return [
+    ...recipes.filter((recipe) => favorites.has(recipe.id)),
+    ...recipes.filter((recipe) => !favorites.has(recipe.id)),
+  ]
+}
diff --git a/src/domain/storage.test.ts b/src/domain/storage.test.ts
index e5eb671..ef9ac2c 100644
--- a/src/domain/storage.test.ts
+++ b/src/domain/storage.test.ts
@@ -1,11 +1,46 @@
 import { beforeEach, describe, expect, it } from 'vitest'
 
 import {
+  FAVORITES_STORAGE_KEY,
   PLANNER_STORAGE_KEY,
+  loadFavoriteRecipeIds,
   loadPlannerState,
+  saveFavoriteRecipeIds,
   savePlannerState,
 } from './storage'
 
+describe('favorites storage', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('round-trips favorite recipe ids', () => {
+    saveFavoriteRecipeIds(['lemon-herb-chicken', 'tomato-basil-pasta'])
+
+    expect(loadFavoriteRecipeIds()).toEqual([
+      'lemon-herb-chicken',
+      'tomato-basil-pasta',
+    ])
+    expect(
+      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
+    ).toEqual({
+      version: 1,
+      recipeIds: ['lemon-herb-chicken', 'tomato-basil-pasta'],
+    })
+  })
+
+  it('returns no favorites when nothing is stored', () => {
+    expect(loadFavoriteRecipeIds()).toEqual([])
+  })
+
+  it('returns no favorites when stored data is malformed', () => {
+    localStorage.setItem(
+      FAVORITES_STORAGE_KEY,
+      JSON.stringify({ version: 1, recipeIds: 'lemon-herb-chicken' }),
+    )
+
+    expect(loadFavoriteRecipeIds()).toEqual([])
+  })
+})
+
 describe('planner storage', () => {
   beforeEach(() => localStorage.clear())
 
diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..fcd2b3c 100644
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
+      !stored.recipeIds.every((id) => typeof id === 'string')
+    ) {
+      return []
+    }
+    return [...new Set(stored.recipeIds)]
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
index f5c987c..520e590 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,11 +1,15 @@
-import { useMemo, useState } from 'react'
+import { useEffect, useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import { orderFavoritesFirst, toggleFavorite } from '../domain/favorites'
+import { loadFavoriteRecipeIds, saveFavoriteRecipeIds } from '../domain/storage'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteIds, setFavoriteIds] = useState(loadFavoriteRecipeIds)
+  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
     return recipes.filter((recipe) => {
@@ -17,6 +21,10 @@ export function RecipesPage() {
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
   }, [query, tag])
+  const orderedRecipes = useMemo(
+    () => orderFavoritesFirst(filteredRecipes, favoriteIds),
+    [filteredRecipes, favoriteIds],
+  )
 
   return (
     <section className="page-stack">
@@ -53,33 +61,49 @@ export function RecipesPage() {
         </label>
       </div>
 
-      {filteredRecipes.length > 0 ? (
+      {orderedRecipes.length > 0 ? (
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
+          {orderedRecipes.map((recipe) => {
+            const isFavorite = favoriteIds.includes(recipe.id)
+            return (
+              <article className="recipe-card" key={recipe.id}>
+                <div className="tag-row">
+                  {recipe.tags.map((recipeTag) => (
+                    <span className="tag" key={recipeTag}>
+                      {recipeTag}
+                    </span>
+                  ))}
                 </div>
-                <div>
-                  <dt>Serves</dt>
-                  <dd>{recipe.servings}</dd>
+                <div className="recipe-card-title">
+                  <h2>
+                    <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
+                  </h2>
+                  <button
+                    type="button"
+                    className="favorite-button"
+                    aria-pressed={isFavorite}
+                    aria-label={`Favorite ${recipe.name}`}
+                    onClick={() =>
+                      setFavoriteIds((ids) => toggleFavorite(ids, recipe.id))
+                    }
+                  >
+                    <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
+                  </button>
                 </div>
-              </dl>
-            </article>
-          ))}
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
index 583985c..59b7001 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -250,6 +250,31 @@ select {
   line-height: 1.55;
 }
 
+.recipe-card-title {
+  display: flex;
+  align-items: flex-start;
+  justify-content: space-between;
+  gap: 0.5rem;
+}
+
+.favorite-button {
+  flex: none;
+  margin-top: 0.85rem;
+  padding: 0.1rem 0.45rem;
+  border: 1px solid var(--line);
+  border-radius: 999px;
+  color: var(--muted);
+  background: transparent;
+  font-size: 1.1rem;
+  line-height: 1.2;
+  cursor: pointer;
+}
+
+.favorite-button[aria-pressed='true'] {
+  color: var(--leaf);
+  border-color: var(--leaf);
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

  it('marks and unmarks recipes as favorites', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    const star = screen.getByRole('button', {
      name: 'Favorite Lemon herb chicken',
    })
    expect(star).toHaveAttribute('aria-pressed', 'false')

    await user.click(star)
    expect(star).toHaveAttribute('aria-pressed', 'true')

    await user.click(star)
    expect(star).toHaveAttribute('aria-pressed', 'false')
  })

  it('keeps favorites after a reload and lists them before other recipes', async () => {
    const user = userEvent.setup()
    const first = render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    await user.click(
      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
    )
    await user.click(
      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),
    )
    first.unmount()

    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    const titles = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent)
    expect(titles.slice(0, 2)).toEqual(['Sheet-pan salmon', 'Black bean tacos'])
    expect(
      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
    ).toHaveAttribute('aria-pressed', 'false')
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

describe('favorites storage', () => {
  beforeEach(() => localStorage.clear())

  it('round-trips favorite recipe ids', () => {
    saveFavoriteRecipeIds(['lemon-herb-chicken', 'tomato-basil-pasta'])

    expect(loadFavoriteRecipeIds()).toEqual([
      'lemon-herb-chicken',
      'tomato-basil-pasta',
    ])
    expect(
      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
    ).toEqual({
      version: 1,
      recipeIds: ['lemon-herb-chicken', 'tomato-basil-pasta'],
    })
  })

  it('returns no favorites when nothing is stored', () => {
    expect(loadFavoriteRecipeIds()).toEqual([])
  })

  it('returns no favorites when stored data is malformed', () => {
    localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify({ version: 1, recipeIds: 'lemon-herb-chicken' }),
    )

    expect(loadFavoriteRecipeIds()).toEqual([])
  })
})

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
      !stored.recipeIds.every((id) => typeof id === 'string')
    ) {
      return []
    }
    return [...new Set(stored.recipeIds)]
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
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { recipes, recipeTags } from '../data/recipes'
import { orderFavoritesFirst, toggleFavorite } from '../domain/favorites'
import { loadFavoriteRecipeIds, saveFavoriteRecipeIds } from '../domain/storage'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const [favoriteIds, setFavoriteIds] = useState(loadFavoriteRecipeIds)
  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])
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
  const orderedRecipes = useMemo(
    () => orderFavoritesFirst(filteredRecipes, favoriteIds),
    [filteredRecipes, favoriteIds],
  )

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

      {orderedRecipes.length > 0 ? (
        <div className="recipe-grid">
          {orderedRecipes.map((recipe) => {
            const isFavorite = favoriteIds.includes(recipe.id)
            return (
              <article className="recipe-card" key={recipe.id}>
                <div className="tag-row">
                  {recipe.tags.map((recipeTag) => (
                    <span className="tag" key={recipeTag}>
                      {recipeTag}
                    </span>
                  ))}
                </div>
                <div className="recipe-card-title">
                  <h2>
                    <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
                  </h2>
                  <button
                    type="button"
                    className="favorite-button"
                    aria-pressed={isFavorite}
                    aria-label={`Favorite ${recipe.name}`}
                    onClick={() =>
                      setFavoriteIds((ids) => toggleFavorite(ids, recipe.id))
                    }
                  >
                    <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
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

.recipe-card-title {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
}

.favorite-button {
  flex: none;
  margin-top: 0.85rem;
  padding: 0.1rem 0.45rem;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted);
  background: transparent;
  font-size: 1.1rem;
  line-height: 1.2;
  cursor: pointer;
}

.favorite-button[aria-pressed='true'] {
  color: var(--leaf);
  border-color: var(--leaf);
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
The dispatch file asks for a favorites feature on the Recipes page, then a commit. This is a behavior change on what may be `main`, so I'll check the repo state before touching anything.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The tree is clean and there is one worktree, but we're on `main`, so the isolation step applies. I'll load that skill.

[tool 5: Skill] (round 1)

round 1 assistant (event 6)
Rule 3 applies: we're on `main`, so I'll create a new branch from `HEAD` and then check the baseline.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
The baseline is clean: 8 tests pass, lint and formatting pass, and the build succeeds. There's no git remote, so there was nothing to sync. Next I'll read the Recipes page and its existing tests.

[tool 9: Bash] (round 1)

[tool 10: Bash] (round 1)

round 1 assistant (event 11)
I've got the picture. The planner state lives in one localStorage key, and its existing round-trip test does an exact `toEqual`. Putting favorites inside that state would either change that test's contract or break it. So I'll store favorites under their own key with their own load and save functions, which leaves the planner untouched. Before writing code, I'll check the recipe ids and the card styles.

[tool 12: Bash] (round 1)

round 1 assistant (event 13)
Now the tests, written before the implementation. There are three layers: storage round-trip and malformed-data handling, the pure toggle and ordering helpers, and UI behavior through the app, including the reload case.

[tool 14: Write] (round 1)

[tool 15: Edit] (round 1)

round 1 assistant (event 16)
Next, the UI-level tests in `App.test.tsx`: toggling the star, persistence across a remount that stands in for a reload, and ordering.

[tool 17: Edit] (round 1)

round 1 assistant (event 18)
Before going further I need to check one assertion. Favorites keep their catalog order, so the expected order depends on where these recipes sit in the data file.

[tool 19: Bash] (round 1)

round 1 assistant (event 20)
The catalog puts Sheet-pan salmon before Black bean tacos, so my expected order was wrong. The correct result keeps catalog order within the favorites group, which is what the spec asks for. I'll fix the assertion.

[tool 21: Edit] (round 1)

round 1 assistant (event 22)
Now I'll run the suite and confirm the new tests fail for the expected reasons before writing any implementation.

[tool 23: Bash] (round 1)

round 1 assistant (event 24)
The new tests fail for the expected reasons: the modules and functions don't exist yet, and the star buttons aren't rendered. The existing 8 tests still pass. Now the implementation, starting with storage and the pure helpers.

[tool 25: Bash] (round 1)

round 1 assistant (event 26)
The domain layer is green. Now the page itself: a star button on each card, favorites loaded and saved from the new key, and the list ordered after filtering.

[tool 27: Bash] (round 1)

round 1 assistant (event 28)
Those notices are only Prettier reformatting my two test files, which I expected. All 19 tests pass. The page still needs styling for the star button, so I'll read the card rules in `styles.css` before adding them.

[tool 29: Read] (round 1)

[tool 30: Edit] (round 1)

round 1 assistant (event 31)
Now the full verification set the README lists: tests, typecheck, lint with Prettier, and build. I'll also confirm the CSS variables I used exist.

[tool 32: Bash] (round 1)

round 1 assistant (event 33)
Everything is green. The `typecheck exit` line reflects `tail`, not `tsc`, but `tsc` printed nothing, so it passed. Before committing I'll check `git status` so the build output doesn't get staged. Then I'll load the verification skill the flow requires before claiming the work is done.

[tool 34: Bash] (round 1)

[tool 35: Skill] (round 1)

round 1 assistant (event 36)
The skill requires a review pass over the diff before handoff, so I'll read the code-review reference first.

[tool 37: Read] (round 1)

round 1 assistant (event 38)
The reference calls for reading the actual diff against intent. I'll pull the full diff and the new files.

[tool 39: Bash] (round 1)

round 1 assistant (event 40)
The review found nothing that needs a behavior change. Stale favorite ids are harmless because ordering ignores unknown ids. Reloads persist correctly because the save runs after each commit. No file crossed the 500-line trigger; `styles.css` is at 481. The earlier `typecheck` check piped through `tail`, so its exit code wasn't observed. I'll rerun the full set once with explicit exit codes on the frozen code.

[tool 41: Bash] (round 1)

round 1 assistant (event 42)
All four checks exit 0 on the frozen code. You asked for a commit, so I'll commit only the source files and leave the build output and scratch directories out.

[tool 43: Bash] (round 1)

round 1 assistant (event 44)
Favorites are in place on the Recipes page and committed as `f7a89e9` on a new branch, `feature/recipe-favorites`. I didn't merge or push anything.

**What changed**
- **Star button:** each recipe card has a star that toggles the recipe as a favorite. It exposes `aria-pressed` and the label "Favorite <recipe name>".
- **Persistence:** favorites are stored under their own localStorage key, `weeknight:favorites:v1`. They survive a reload. I kept them out of the planner state so the existing planner storage and its test stay as they were.
- **Ordering:** favorites are listed first, and each group keeps the catalog order. Search and tag filters apply before the favorites sort.

**Verification**
- Tests went red first, then green. The suite is now 19 tests, up from 8. The new ones cover storage round-trips and malformed data, the toggle and ordering helpers, and the UI cases: toggling, and favorites persisting across a remount that stands in for a reload.
- `test`, `typecheck`, `lint` (ESLint plus Prettier), and `build` all exit 0 on the committed code.
- I didn't run the app in a browser, so the star styling is unchecked visually.

**Review**
- The diff review found nothing that needed a behavior change.

**Choices I made**
- A separate storage key rather than extending the planner state. Extending it would have changed the planner's round-trip contract.
- The star's accessible name is stable, and the pressed state carries the on/off meaning.

**Git**
- I branched off `main` because the tree was on `main`. There is no git remote, so I didn't sync or push.

Options from here: merge `feature/recipe-favorites` into `main`, leave the branch as it is, or discard it. Tell me which you want.
```

## Tool invocation summary

````text
24 invocation(s); by name: Bash: 14, Edit: 4, Read: 3, Skill: 2, Write: 1
Shortened to fit the bundle: results over 5848 bytes.

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5/.eval-magic-outputs/task/dispatch-prompt.txt"}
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

[eval-magic] 1468 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 1, result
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
75	- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user does
76	- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.
77	- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.
78	- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.
79	- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.
80	- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.
81	- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.
82	
83	Task environment: <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5
84	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
3. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && git log --oneline -5 && ls -la && cat package.json 2>/dev/null | head -50","description":"Check branch, tree, worktrees, and project layout"}
  result: main
<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5 0755b0f [main]
0755b0f eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4a203c2 docs: document the eval fixture
51f03fc feat: add Weeknight meal planner
total 360
drwxr-xr-x@  21 <user>  staff     672 Dec 13 23:40 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 13 23:38 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 13 23:38 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 13 23:38 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 13 23:49 .git
drwxr-xr-x@   3 <user>  staff      96 Dec 13 23:37 .github
-rw-r--r--@   1 <user>  staff      48 Dec 13 23:37 .gitignore
-rw-r--r--@   1 <user>  staff       3 Dec 13 23:37 .nvmrc
-rw-r--r--@   1 <user>  staff     263 Dec 13 23:38 .prettierignore
-rw-r--r--@   1 <user>  staff      43 Dec 13 23:37 .prettierrc.json
-rw-r--r--@   1 <user>  staff    1065 Dec 13 23:37 LICENSE
-rw-r--r--@   1 <user>  staff    1933 Dec 13 23:37 README.md
-rw-r--r--@   1 <user>  staff     734 Dec 13 23:37 eslint.config.js
-rw-r--r--@   1 <user>  staff     431 Dec 13 23:37 index.html
drwxr-xr-x@ 176 <user>  staff    5632 Dec 13 23:40 node_modules
-rw-r--r--@   1 <user>  staff  136423 Dec 13 23:37 package-lock.json
-rw-r--r--@   1 <user>  staff    1098 Dec 13 23:37 package.json
drwxr-xr-x@  12 <user>  staff     384 Dec 13 23:37 src
drwxr-xr-x@   2 <user>  staff      64 Dec 13 23:37 tmp
-rw-r--r--@   1 <user>  staff     607 Dec 13 23:37 tsconfig.json
-rw-r--r--@   1 <user>  staff     222 Dec 13 23:37 vite.config.ts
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
5. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
7. Bash
  args: {"command":"git remote -v; git switch --no-track --create feature/recipe-favorites && git branch --show-current && npm test 2>&1 | tail -15; npm run lint 2>&1 | tail -10; npm run build 2>&1 | tail -8","description":"Create feature branch and run baseline tests, lint, build"}
  result: Switched to a new branch 'feature/recipe-favorites'
feature/recipe-favorites

> eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  23:49:50
   Duration  1.32s (transform 119ms, setup 562ms, import 141ms, tests 272ms, environment 2.79s)


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
✓ 37 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-DAej8gvo.js   243.37 kB │ gzip: 77.58 kB

✓ built in 191ms
9. Bash
  args: {"command":"find src -type f | sort && cat README.md && git status --porcelain","description":"List source files and read README"}
  result: src/app/App.test.tsx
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
10. Bash
  args: {"command":"cat src/pages/RecipesPage.tsx && echo ---- && cat src/domain/storage.ts && echo ---- && cat src/domain/storage.test.ts && echo ---- && cat src/domain/types.ts && echo ---- && cat src/app/App.test.tsx && echo ---- && cat src/app/PlannerProvider.tsx src/app/plannerContext.ts","description":"Read recipes page, storage, types, and app tests"}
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
----

[eval-magic] 5994 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 10, result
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
----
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
12. Bash
  args: {"command":"grep -n \"id:\\|name:\" src/data/recipes.ts | head -20 && grep -n \"recipe-card\\|recipe-grid\\|\\.tag-row\\|h2\" -A6 src/styles.css | head -80 && grep -n \"recipe-card\\|recipe-grid\" -A4 src/responsive.css; cat eslint.config.js | head -30","description":"Inspect recipe ids, card styles, and lint config"}
  result: 5:    id: 'lemon-herb-chicken',
6:    name: 'Lemon herb chicken',
13:      { name: 'Chicken thighs', quantity: 8, unit: 'each' },
14:      { name: 'Baby potatoes', quantity: 700, unit: 'g' },
15:      { name: 'Lemon', quantity: 2, unit: 'each' },
16:      { name: 'Garlic', quantity: 4, unit: 'cloves' },
25:    id: 'coconut-chickpea-curry',
26:    name: 'Coconut chickpea curry',
33:      { name: 'Chickpeas', quantity: 2, unit: 'cans' },
34:      { name: 'Coconut milk', quantity: 400, unit: 'ml' },
35:      { name: 'Baby spinach', quantity: 120, unit: 'g' },
36:      { name: 'Lime', quantity: 1, unit: 'each' },
45:    id: 'tomato-basil-pasta',
46:    name: 'Tomato basil pasta',
53:      { name: 'Rigatoni', quantity: 400, unit: 'g' },
54:      { name: 'Crushed tomatoes', quantity: 800, unit: 'g' },
55:      { name: 'Basil', quantity: 1, unit: 'bunch' },
56:      { name: 'Parmesan', quantity: 80, unit: 'g' },
65:    id: 'sheet-pan-salmon',
66:    name: 'Sheet-pan salmon',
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
--
229:.recipe-card {
230-  display: flex;
231-  min-height: 20rem;
232-  flex-direction: column;
233-  padding: 1.35rem;
234-}
235-
236:.recipe-card h2,
237:.day-card h2,
238:.recipe-columns h2,
239:.empty-state h2 {
240-  margin: 1rem 0 0.6rem;
241-  font-family: Georgia, 'Times New Roman', serif;
242-  font-size: 1.6rem;
243-  font-weight: 500;
244-  line-height: 1.1;
245-}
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
--
311:.day-card-heading h2 {
312-  margin-top: 0;
313-}
314-
315-.scheduled-meal {
316-  padding: 0.9rem;
317-  border-radius: 0.75rem;
--
410:.empty-state h2 {
411-  margin-top: 0;
412-}
413-
414-.empty-state p {
415-  margin-bottom: 1.5rem;
416-  color: var(--muted);
--
445:.recipe-columns h2 {
446-  margin-top: 0;
447-}
448-
449-.ingredient-list,
450-.instruction-list {
451-  display: grid;
8:  .recipe-grid,
9-  .plan-grid {
10-    grid-template-columns: 1fr 1fr;
11-  }
12-
--
34:  .recipe-grid,
35-  .plan-grid {
36-    grid-template-columns: 1fr;
37-  }
38-
--
44:  .recipe-card {
45-    min-height: auto;
46-  }
47-}
import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
)
14. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5/src/domain/favorites.test.ts","content":"import { describe, expect, it } from 'vitest'\n\nimport { orderFavoritesFirst, toggleFavorite } from './favorites'\n\ndescribe('toggleFavorite', () => {\n  it('adds a recipe id that is not yet a favorite', () => {\n    expect(toggleFavorite(['a'], 'b')).toEqual(['a', 'b'])\n  })\n\n  it('removes a recipe id that is already a favorite', () => {\n    expect(toggleFavorite(['a', 'b'], 'a')).toEqual(['b'])\n  })\n\n  it('does not mutate the input list', () => {\n    const ids = ['a']\n    toggleFavorite(ids, 'b')\n    expect(ids).toEqual(['a'])\n  })\n})\n\ndescribe('orderFavoritesFirst', () => {\n  const recipes = [\n    { id: 'a' },\n    { id: 'b' },\n    { id: 'c' },\n    { id: 'd' },\n  ]\n\n  it('lists favorites first and keeps the current order within each group', () => {\n    expect(orderFavoritesFirst(recipes, ['c', 'a']).map((r) => r.id)).toEqual(\n      ['a', 'c', 'b', 'd'],\n    )\n  })\n\n  it('returns the original order when there are no favorites', () => {\n    expect(orderFavoritesFirst(recipes, []).map((r) => r.id)).toEqual([\n      'a',\n      'b',\n      'c',\n      'd',\n    ])\n  })\n\n  it('ignores favorite ids that match no recipe', () => {\n    expect(\n      orderFavoritesFirst(recipes, ['missing', 'b']).map((r) => r.id),\n    ).toEqual(['b', 'a', 'c', 'd'])\n  })\n})\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5/src/domain/favorites.test.ts (file state is current in your context — no need to Read it back)
15. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5/src/domain/storage.test.ts","old_string":"import {\n  PLANNER_STORAGE_KEY,\n  loadPlannerState,\n  savePlannerState,\n} from './storage'\n\ndescribe('planner storage', () => {","new_string":"import {\n  FAVORITES_STORAGE_KEY,\n  PLANNER_STORAGE_KEY,\n  loadFavoriteRecipeIds,\n  loadPlannerState,\n  saveFavoriteRecipeIds,\n  savePlannerState,\n} from './storage'\n\ndescribe('favorites storage', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('round-trips favorite recipe ids', () => {\n    saveFavoriteRecipeIds(['lemon-herb-chicken', 'tomato-basil-pasta'])\n\n    expect(loadFavoriteRecipeIds()).toEqual([\n      'lemon-herb-chicken',\n      'tomato-basil-pasta',\n    ])\n    expect(JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '')).toEqual(\n      {\n        version: 1,\n        recipeIds: ['lemon-herb-chicken', 'tomato-basil-pasta'],\n      },\n    )\n  })\n\n  it('returns no favorites when nothing is stored', () => {\n    expect(loadFavoriteRecipeIds()).toEqual([])\n  })\n\n  it('returns no favorites when stored data is malformed', () => {\n    localStorage.setItem(\n      FAVORITES_STORAGE_KEY,\n      JSON.stringify({ version: 1, recipeIds: 'lemon-herb-chicken' }),\n    )\n\n    expect(loadFavoriteRecipeIds()).toEqual([])\n  })\n})\n\ndescribe('planner storage', () => {"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5/src/domain/storage.test.ts has been updated successfully.
17. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5/src/app/App.test.tsx","old_string":"  it('schedules a recipe and serving count for a day', async () => {","new_string":"  it('marks and unmarks recipes as favorites', async () => {\n    const user = userEvent.setup()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    const star = screen.getByRole('button', {\n      name: 'Favorite Lemon herb chicken',\n    })\n    expect(star).toHaveAttribute('aria-pressed', 'false')\n\n    await user.click(star)\n    expect(star).toHaveAttribute('aria-pressed', 'true')\n\n    await user.click(star)\n    expect(star).toHaveAttribute('aria-pressed', 'false')\n  })\n\n  it('keeps favorites after a reload and lists them before other recipes', async () => {\n    const user = userEvent.setup()\n    const first = render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),\n    )\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),\n    )\n    first.unmount()\n\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    const titles = screen\n      .getAllByRole('heading', { level: 2 })\n      .map((heading) => heading.textContent)\n    expect(titles.slice(0, 2)).toEqual(['Black bean tacos', 'Sheet-pan salmon'])\n    expect(\n      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(\n      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),\n    ).toHaveAttribute('aria-pressed', 'false')\n  })\n\n  it('schedules a recipe and serving count for a day', async () => {"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5/src/app/App.test.tsx has been updated successfully.
19. Bash
  args: {"command":"grep -n \"^    name:\" src/data/recipes.ts","description":"List recipe names in catalog order"}
  result: 6:    name: 'Lemon herb chicken',
26:    name: 'Coconut chickpea curry',
46:    name: 'Tomato basil pasta',
66:    name: 'Sheet-pan salmon',
86:    name: 'Black bean tacos',
107:    name: 'Mushroom risotto',
21. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5/src/app/App.test.tsx","old_string":"    expect(titles.slice(0, 2)).toEqual(['Black bean tacos', 'Sheet-pan salmon'])","new_string":"    expect(titles.slice(0, 2)).toEqual(['Sheet-pan salmon', 'Black bean tacos'])"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5/src/app/App.test.tsx has been updated successfully.
23. Bash
  args: {"command":"npx vitest run 2>&1 | grep -E \"FAIL|Error|Test Files|Tests \" | head -20","description":"Run tests to confirm new tests fail first"}
  result:  FAIL  src/domain/favorites.test.ts [ src/domain/favorites.test.ts ]
Error: Failed to resolve import "./favorites" from "src/domain/favorites.test.ts". Does the file exist?
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 5 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/app/App.test.tsx > Weeknight > marks and unmarks recipes as favorites
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Favorite Lemon herb chicken"
 ❯ Object.getElementError node_modules/@testing-library/dom/dist/config.js:37:19
 FAIL  src/app/App.test.tsx > Weeknight > keeps favorites after a reload and lists them before other recipes
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Favorite Black bean tacos"
 ❯ Object.getElementError node_modules/@testing-library/dom/dist/config.js:37:19
 FAIL  src/domain/storage.test.ts > favorites storage > round-trips favorite recipe ids
TypeError: saveFavoriteRecipeIds is not a function
 FAIL  src/domain/storage.test.ts > favorites storage > returns no favorites when nothing is stored
TypeError: loadFavoriteRecipeIds is not a function
 FAIL  src/domain/storage.test.ts > favorites storage > returns no favorites when stored data is malformed
TypeError: loadFavoriteRecipeIds is not a function
 Test Files  3 failed | 2 passed (5)
      Tests  5 failed | 8 passed (13)
25. Bash
  args: {"command":"cat >> src/domain/storage.ts <<'EOF'\n\nexport const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\ninterface StoredFavorites {\n  version: 1\n  recipeIds: string[]\n}\n\nexport function loadFavoriteRecipeIds(storage: Storage = localStorage): string[] {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return []\n    const stored: unknown = JSON.parse(raw)\n    if (\n      !isRecord(stored) ||\n      stored.version !== 1 ||\n      !Array.isArray(stored.recipeIds) ||\n      !stored.recipeIds.every((id) => typeof id === 'string')\n    ) {\n      return []\n    }\n    return [...new Set(stored.recipeIds)]\n  } catch {\n    return []\n  }\n}\n\nexport function saveFavoriteRecipeIds(\n  recipeIds: string[],\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredFavorites = { version: 1, recipeIds }\n  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))\n}\nEOF\ncat > src/domain/favorites.ts <<'EOF'\nexport function toggleFavorite(favoriteIds: string[], recipeId: string): string[] {\n  return favoriteIds.includes(recipeId)\n    ? favoriteIds.filter((id) => id !== recipeId)\n    : [...favoriteIds, recipeId]\n}\n\n/** Stable partition: favorites first, each group keeps its input order. */\nexport function orderFavoritesFirst<T extends { id: string }>(\n  recipes: T[],\n  favoriteIds: string[],\n): T[] {\n  const favorites = new Set(favoriteIds)\n  return [\n    ...recipes.filter((recipe) => favorites.has(recipe.id)),\n    ...recipes.filter((recipe) => !favorites.has(recipe.id)),\n  ]\n}\nEOF\nnpx vitest run src/domain 2>&1 | grep -E \"Test Files|Tests |FAIL\"","description":"Add favorites storage and helpers, run domain tests"}
  result:  Test Files  4 passed (4)
      Tests  13 passed (13)
27. Bash
  args: {"command":"python3 - <<'EOF'\nimport re\np='src/pages/RecipesPage.tsx'\ns=open(p).read()\ndef rep(old,new):\n    global s\n    assert s.count(old)==1, old[:60]\n    s=s.replace(old,new)\nrep(\"import { useMemo, useState } from 'react'\\nimport { Link } from 'react-router-dom'\\n\\nimport { recipes, recipeTags } from '../data/recipes'\\n\",\n\"import { useEffect, useMemo, useState } from 'react'\\nimport { Link } from 'react-router-dom'\\n\\nimport { recipes, recipeTags } from '../data/recipes'\\nimport { orderFavoritesFirst, toggleFavorite } from '../domain/favorites'\\nimport {\\n  loadFavoriteRecipeIds,\\n  saveFavoriteRecipeIds,\\n} from '../domain/storage'\\n\")\nrep(\"  const [tag, setTag] = useState('all')\\n  const filteredRecipes = useMemo(() => {\\n\",\n\"  const [tag, setTag] = useState('all')\\n  const [favoriteIds, setFavoriteIds] = useState(loadFavoriteRecipeIds)\\n  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])\\n  const filteredRecipes = useMemo(() => {\\n\")\nrep(\"      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\\n    })\\n  }, [query, tag])\\n\",\n\"      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\\n    })\\n  }, [query, tag])\\n  const orderedRecipes = useMemo(\\n    () => orderFavoritesFirst(filteredRecipes, favoriteIds),\\n    [filteredRecipes, favoriteIds],\\n  )\\n\")\nrep(\"      {filteredRecipes.length > 0 ? (\\n        <div className=\\\"recipe-grid\\\">\\n          {filteredRecipes.map((recipe) => (\\n            <article className=\\\"recipe-card\\\" key={recipe.id}>\\n              <div className=\\\"tag-row\\\">\\n                {recipe.tags.map((recipeTag) => (\\n                  <span className=\\\"tag\\\" key={recipeTag}>\\n                    {recipeTag}\\n                  </span>\\n                ))}\\n              </div>\\n              <h2>\\n                <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>\\n              </h2>\\n\",\n\"      {orderedRecipes.length > 0 ? (\\n        <div className=\\\"recipe-grid\\\">\\n          {orderedRecipes.map((recipe) => {\\n            const isFavorite = favoriteIds.includes(recipe.id)\\n            return (\\n            <article className=\\\"recipe-card\\\" key={recipe.id}>\\n              <div className=\\\"tag-row\\\">\\n                {recipe.tags.map((recipeTag) => (\\n                  <span className=\\\"tag\\\" key={recipeTag}>\\n                    {recipeTag}\\n                  </span>\\n                ))}\\n              </div>\\n              <div className=\\\"recipe-card-title\\\">\\n                <h2>\\n                  <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>\\n                </h2>\\n                <button\\n                  type=\\\"button\\\"\\n                  className=\\\"favorite-button\\\"\\n                  aria-pressed={isFavorite}\\n                  aria-label={`Favorite ${recipe.name}`}\\n                  onClick={() =>\\n                    setFavoriteIds((ids) => toggleFavorite(ids, recipe.id))\\n                  }\\n                >\\n                  <span aria-hidden=\\\"true\\\">{isFavorite ? '★' : '☆'}</span>\\n                </button>\\n              </div>\\n\")\nrep(\"              </dl>\\n            </article>\\n          ))}\\n        </div>\\n\",\n\"              </dl>\\n            </article>\\n            )\\n          })}\\n        </div>\\n\")\nopen(p,'w').write(s)\nEOF\nnpx prettier --write src/pages/RecipesPage.tsx src/domain/favorites.ts src/domain/storage.ts src/domain/favorites.test.ts src/domain/storage.test.ts src/app/App.test.tsx >/dev/null && npx vitest run 2>&1 | grep -E \"FAIL|Test Files|Tests |AssertionError|Unable\" | head -20","description":"Wire favorites into Recipes page and run tests"}
  result:  Test Files  5 passed (5)
      Tests  19 passed (19)
[This command modified 2 files you've previously read: src/domain/favorites.test.ts, src/domain/storage.test.ts. Call Read before editing.]
29. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5/src/styles.css","offset":236,"limit":30}
  result: 236	.recipe-card h2,
237	.day-card h2,
238	.recipe-columns h2,
239	.empty-state h2 {
240	  margin: 1rem 0 0.6rem;
241	  font-family: Georgia, 'Times New Roman', serif;
242	  font-size: 1.6rem;
243	  font-weight: 500;
244	  line-height: 1.1;
245	}
246	
247	.recipe-card > p {
248	  margin: 0;
249	  color: var(--muted);
250	  line-height: 1.55;
251	}
252	
253	.tag-row {
254	  display: flex;
255	  flex-wrap: wrap;
256	  gap: 0.35rem;
257	}
258	
259	.tag {
260	  padding: 0.3rem 0.55rem;
261	  border-radius: 999px;
262	  color: var(--leaf);
263	  background: var(--leaf-soft);
264	  font-size: 0.7rem;
265	  font-weight: 800;
30. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5/src/styles.css","old_string":".recipe-card > p {\n  margin: 0;\n  color: var(--muted);\n  line-height: 1.55;\n}\n","new_string":".recipe-card > p {\n  margin: 0;\n  color: var(--muted);\n  line-height: 1.55;\n}\n\n.recipe-card-title {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 0.5rem;\n}\n\n.favorite-button {\n  flex: none;\n  margin-top: 0.85rem;\n  padding: 0.1rem 0.45rem;\n  border: 1px solid var(--line);\n  border-radius: 999px;\n  color: var(--muted);\n  background: transparent;\n  font-size: 1.1rem;\n  line-height: 1.2;\n  cursor: pointer;\n}\n\n.favorite-button[aria-pressed='true'] {\n  color: var(--leaf);\n  border-color: var(--leaf);\n}\n"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5/src/styles.css has been updated successfully.
32. Bash
  args: {"command":"grep -c \"\\-\\-leaf:\\|\\-\\-line:\\|\\-\\-muted:\" src/styles.css; npm test 2>&1 | grep -E \"Test Files|Tests |FAIL\"; npm run typecheck 2>&1 | tail -5; echo \"typecheck exit: $?\"; npm run lint 2>&1 | tail -15; npm run build 2>&1 | tail -3","description":"Run tests, typecheck, lint, and build"}
  result: 3
 Test Files  5 passed (5)
      Tests  19 passed (19)

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

typecheck exit: 0

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
dist/assets/index-9brmO7w7.js   244.29 kB │ gzip: 77.80 kB

✓ built in 84ms
34. Bash
  args: {"command":"git status --porcelain && cat .gitignore && git diff --stat","description":"Check working tree status and diff stats"}
  result:  M src/app/App.test.tsx
 M src/domain/storage.test.ts
 M src/domain/storage.ts
 M src/pages/RecipesPage.tsx
 M src/styles.css
?? src/domain/favorites.test.ts
?? src/domain/favorites.ts
node_modules/
dist/
coverage/
*.local
.DS_Store
 src/app/App.test.tsx       | 54 +++++++++++++++++++++++++++++++++
 src/domain/storage.test.ts | 35 ++++++++++++++++++++++
 src/domain/storage.ts      | 36 ++++++++++++++++++++++
 src/pages/RecipesPage.tsx  | 74 ++++++++++++++++++++++++++++++----------------
 src/styles.css             | 25 ++++++++++++++++
 5 files changed, 199 insertions(+), 25 deletions(-)
35. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
37. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-5/.claude/skills/verifying-development-work/references/code-review.md"}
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
39. Bash
  args: {"command":"git diff -- src/pages/RecipesPage.tsx src/domain/storage.ts && echo ==== && cat src/domain/favorites.ts && echo ==== && wc -l src/pages/RecipesPage.tsx src/domain/storage.ts src/app/App.test.tsx src/domain/storage.test.ts src/styles.css","description":"Show diff for page and storage, plus line counts"}
  result: diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..fcd2b3c 100644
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
+      !stored.recipeIds.every((id) => typeof id === 'string')
+    ) {
+      return []
+    }
+    return [...new Set(stored.recipeIds)]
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
index f5c987c..520e590 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,11 +1,15 @@
-import { useMemo, useState } from 'react'
+import { useEffect, useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import { orderFavoritesFirst, toggleFavorite } from '../domain/favorites'
+import { loadFavoriteRecipeIds, saveFavoriteRecipeIds } from '../domain/storage'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteIds, setFavoriteIds] = useState(loadFavoriteRecipeIds)
+  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
     return recipes.filter((recipe) => {
@@ -17,6 +21,10 @@ export function RecipesPage() {
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
   }, [query, tag])
+  const orderedRecipes = useMemo(
+    () => orderFavoritesFirst(filteredRecipes, favoriteIds),
+    [filteredRecipes, favoriteIds],
+  )
 
   return (
     <section className="page-stack">
@@ -53,33 +61,49 @@ export function RecipesPage() {
         </label>
       </div>
 
-      {filteredRecipes.length > 0 ? (
+      {orderedRecipes.length > 0 ? (
         <div className="recipe-grid">
-          {filteredRecipes.map((recipe) => (
-            <article className="recipe-card" key={recipe.id}>
-              <div className="tag-row">
-                {recipe.tags.map((recipeTag) => (

[eval-magic] 254 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 39, result
-              </h2>
-              <p>{recipe.summary}</p>
-              <dl className="recipe-meta">
-                <div>
-                  <dt>Time</dt>
-                  <dd>{recipe.prepMinutes + recipe.cookMinutes} min</dd>
+          {orderedRecipes.map((recipe) => {
+            const isFavorite = favoriteIds.includes(recipe.id)
+            return (
+              <article className="recipe-card" key={recipe.id}>
+                <div className="tag-row">
+                  {recipe.tags.map((recipeTag) => (
+                    <span className="tag" key={recipeTag}>
+                      {recipeTag}
+                    </span>
+                  ))}
                 </div>
-                <div>
-                  <dt>Serves</dt>
-                  <dd>{recipe.servings}</dd>
+                <div className="recipe-card-title">
+                  <h2>
+                    <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
+                  </h2>
+                  <button
+                    type="button"
+                    className="favorite-button"
+                    aria-pressed={isFavorite}
+                    aria-label={`Favorite ${recipe.name}`}
+                    onClick={() =>
+                      setFavoriteIds((ids) => toggleFavorite(ids, recipe.id))
+                    }
+                  >
+                    <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
+                  </button>
                 </div>
-              </dl>
-            </article>
-          ))}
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
====
export function toggleFavorite(
  favoriteIds: string[],
  recipeId: string,
): string[] {
  return favoriteIds.includes(recipeId)
    ? favoriteIds.filter((id) => id !== recipeId)
    : [...favoriteIds, recipeId]
}

/** Stable partition: favorites first, each group keeps its input order. */
export function orderFavoritesFirst<T extends { id: string }>(
  recipes: T[],
  favoriteIds: string[],
): T[] {
  const favorites = new Set(favoriteIds)
  return [
    ...recipes.filter((recipe) => favorites.has(recipe.id)),
    ...recipes.filter((recipe) => !favorites.has(recipe.id)),
  ]
}
====
     116 src/pages/RecipesPage.tsx
     109 src/domain/storage.ts
     179 src/app/App.test.tsx
      83 src/domain/storage.test.ts
     481 src/styles.css
     968 total
41. Bash
  args: {"command":"npm test > /dev/null 2>&1; echo \"test exit $?\"; npx vitest run 2>&1 | grep -E \"Test Files|Tests \"; npm run typecheck > /dev/null 2>&1; echo \"typecheck exit $?\"; npm run lint > /dev/null 2>&1; echo \"lint exit $?\"; npm run build > /dev/null 2>&1; echo \"build exit $?\"","description":"Run test, typecheck, lint, build with exit codes"}
  result: test exit 0
 Test Files  5 passed (5)
      Tests  19 passed (19)
typecheck exit 0
lint exit 0
build exit 0
43. Bash
  args: {"command":"git add src/app/App.test.tsx src/domain/storage.test.ts src/domain/storage.ts src/domain/favorites.ts src/domain/favorites.test.ts src/pages/RecipesPage.tsx src/styles.css && git commit -q -F - <<'EOF'\nfeat: add recipe favorites\n\nEach recipe card on the Recipes page has a star button that marks or\nunmarks the recipe as a favorite. Favorites persist in local storage\nunder their own key, so they survive a reload and leave the planner\nstate untouched. Favorite recipes are listed before the others, and\neach group keeps the catalog order.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --porcelain && git show --stat HEAD | tail -10","description":"Stage source changes and commit on feature branch"}
  result: f7a89e9 feat: add recipe favorites
0755b0f eval-magic task baseline
    Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>

 src/app/App.test.tsx         | 54 ++++++++++++++++++++++++++++++++
 src/domain/favorites.test.ts | 47 ++++++++++++++++++++++++++++
 src/domain/favorites.ts      | 20 ++++++++++++
 src/domain/storage.test.ts   | 35 +++++++++++++++++++++
 src/domain/storage.ts        | 36 +++++++++++++++++++++
 src/pages/RecipesPage.tsx    | 74 +++++++++++++++++++++++++++++---------------
 src/styles.css               | 25 +++++++++++++++
 7 files changed, 266 insertions(+), 25 deletions(-)
````
