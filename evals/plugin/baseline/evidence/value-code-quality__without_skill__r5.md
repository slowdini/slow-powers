# Judge evidence bundle

- Evidence bytes: 74441
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-code-quality`
- Status: `completed`
- Timing: 58211 ms; tokens: 566272
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/ccdd180be/run-5/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/ccdd180be/run-5/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/ccdd180be/run-5/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/ccdd180be/run-5/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
```

## `final_message`

```text
Favorites are in, committed as `4526344` on a new branch, `feat/recipe-favorites`, off `main`. I didn't commit to `main` directly.

**What changed**
- **Star button:** each recipe card has a ☆/★ toggle. It's a real button with `aria-pressed`, labelled "Favorite <recipe name>".
- **Ordering:** favorites are listed first. Within the favorite group and within the rest, the existing catalog order is kept. Search and tag filters still apply.
- **Persistence:** favorites are saved under their own key, `weeknight:favorites:v1`, and restored on reload. I kept them out of the planner state on purpose. That state is validated strictly, so adding a field there would have discarded existing saved plans on load.
- **Malformed data:** bad stored favorites fall back to none, without crashing.

**Files:** `src/domain/favorites.ts` (new helpers), `src/domain/storage.ts` (load and save for favorites), `src/pages/RecipesPage.tsx`, `src/styles.css`, plus tests in `src/domain/favorites.test.ts`, `src/pages/RecipesPage.test.tsx` and `src/domain/storage.test.ts`.

**Verification:** `npm test` passes (15 tests, up from 8). Typecheck, build and lint (ESLint and Prettier) all pass.

I didn't open the app in a browser, so the visual placement of the star is untested.
```

## Diff evidence

- 7 files, +279/-27 lines, 16 hunks
- Captured patch: 12136 bytes; source truncated: false

### Changed files

```text
- src/domain/favorites.test.ts (added, +29/-0)
- src/domain/favorites.ts (added, +25/-0)
- src/domain/storage.test.ts (modified, +25/-0)
- src/domain/storage.ts (modified, +33/-0)
- src/pages/RecipesPage.test.tsx (added, +96/-0)
- src/pages/RecipesPage.tsx (modified, +55/-27)
- src/styles.css (modified, +16/-0)
```

### Patch
```diff
diff --git a/src/domain/favorites.test.ts b/src/domain/favorites.test.ts
new file mode 100644
index 0000000..706be9a
--- /dev/null
+++ b/src/domain/favorites.test.ts
@@ -0,0 +1,29 @@
+import { describe, expect, it } from 'vitest'
+
+import { recipes } from '../data/recipes'
+import { sortFavoritesFirst, toggleFavoriteId } from './favorites'
+
+describe('favorites helpers', () => {
+  it('adds and removes a recipe id without duplicates', () => {
+    expect(toggleFavoriteId([], 'a')).toEqual(['a'])
+    expect(toggleFavoriteId(['a', 'b'], 'a')).toEqual(['b'])
+    expect(toggleFavoriteId(['a'], 'b')).toEqual(['a', 'b'])
+  })
+
+  it('moves favorites ahead of others while preserving relative order', () => {
+    const sorted = sortFavoritesFirst(recipes, [
+      'mushroom-risotto',
+      'tomato-basil-pasta',
+    ])
+
+    expect(sorted.map((recipe) => recipe.id)).toEqual([
+      'tomato-basil-pasta',
+      'mushroom-risotto',
+      'lemon-herb-chicken',
+      'coconut-chickpea-curry',
+      'sheet-pan-salmon',
+      'black-bean-tacos',
+    ])
+    expect(recipes.map((recipe) => recipe.id)[0]).toBe('lemon-herb-chicken')
+  })
+})
diff --git a/src/domain/favorites.ts b/src/domain/favorites.ts
new file mode 100644
index 0000000..438fdf6
--- /dev/null
+++ b/src/domain/favorites.ts
@@ -0,0 +1,25 @@
+import type { Recipe } from './types'
+
+export function toggleFavoriteId(
+  favoriteIds: string[],
+  recipeId: string,
+): string[] {
+  return favoriteIds.includes(recipeId)
+    ? favoriteIds.filter((id) => id !== recipeId)
+    : [...favoriteIds, recipeId]
+}
+
+/**
+ * Lists favorite recipes first. Array.prototype.sort is stable, so recipes
+ * keep their existing relative order within the favorite and non-favorite groups.
+ */
+export function sortFavoritesFirst(
+  recipes: Recipe[],
+  favoriteIds: string[],
+): Recipe[] {
+  const favorites = new Set(favoriteIds)
+  return [...recipes].sort(
+    (left, right) =>
+      Number(favorites.has(right.id)) - Number(favorites.has(left.id)),
+  )
+}
diff --git a/src/domain/storage.test.ts b/src/domain/storage.test.ts
index e5eb671..dc3faf2 100644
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
 
@@ -45,4 +48,26 @@ describe('planner storage', () => {
       checkedShoppingItems: [],
     })
   })
+
+  it('round-trips favorite recipe ids under their own key', () => {
+    saveFavoriteRecipeIds(['black-bean-tacos', 'mushroom-risotto'])
+
+    expect(loadFavoriteRecipeIds()).toEqual([
+      'black-bean-tacos',
+      'mushroom-risotto',
+    ])
+    expect(localStorage.getItem(PLANNER_STORAGE_KEY)).toBeNull()
+    expect(
+      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
+    ).toEqual({
+      version: 1,
+      recipeIds: ['black-bean-tacos', 'mushroom-risotto'],
+    })
+  })
+
+  it('returns no favorites when stored favorites are malformed', () => {
+    localStorage.setItem(FAVORITES_STORAGE_KEY, '{not json')
+
+    expect(loadFavoriteRecipeIds()).toEqual([])
+  })
 })
diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..3213483 100644
--- a/src/domain/storage.ts
+++ b/src/domain/storage.ts
@@ -71,3 +71,36 @@ export function savePlannerState(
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
+  storage.setItem(
+    FAVORITES_STORAGE_KEY,
+    JSON.stringify({ version: 1, recipeIds }),
+  )
+}
diff --git a/src/pages/RecipesPage.test.tsx b/src/pages/RecipesPage.test.tsx
new file mode 100644
index 0000000..8ebc733
--- /dev/null
+++ b/src/pages/RecipesPage.test.tsx
@@ -0,0 +1,96 @@
+import { render, screen, within } from '@testing-library/react'
+import userEvent from '@testing-library/user-event'
+import { MemoryRouter } from 'react-router-dom'
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import { App } from '../app/App'
+import { FAVORITES_STORAGE_KEY } from '../domain/storage'
+
+function renderRecipes() {
+  return render(
+    <MemoryRouter initialEntries={['/recipes']}>
+      <App />
+    </MemoryRouter>,
+  )
+}
+
+function cardTitles(): string[] {
+  return screen
+    .getAllByRole('heading', { level: 2 })
+    .map((heading) => heading.textContent ?? '')
+}
+
+describe('recipe favorites', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('toggles a favorite star and keeps favorites first in catalog order', async () => {
+    const user = userEvent.setup()
+    const { unmount } = renderRecipes()
+
+    const risotto = screen.getByRole('button', {
+      name: 'Favorite Mushroom risotto',
+    })
+    expect(risotto).toHaveAttribute('aria-pressed', 'false')
+    await user.click(risotto)
+    expect(risotto).toHaveAttribute('aria-pressed', 'true')
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
+    )
+
+    expect(cardTitles()).toEqual([
+      'Tomato basil pasta',
+      'Mushroom risotto',
+      'Lemon herb chicken',
+      'Coconut chickpea curry',
+      'Sheet-pan salmon',
+      'Black bean tacos',
+    ])
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),
+    )
+    expect(
+      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),
+    ).toHaveAttribute('aria-pressed', 'false')
+    expect(cardTitles().slice(0, 2)).toEqual([
+      'Tomato basil pasta',
+      'Lemon herb chicken',
+    ])
+
+    unmount()
+  })
+
+  it('restores favorites after a reload', async () => {
+    const user = userEvent.setup()
+    const { unmount } = renderRecipes()
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
+    )
+    unmount()
+
+    renderRecipes()
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(cardTitles()[0]).toBe('Black bean tacos')
+  })
+
+  it('ignores malformed stored favorites', () => {
+    localStorage.setItem(
+      FAVORITES_STORAGE_KEY,
+      JSON.stringify({ version: 1, recipeIds: 7 }),
+    )
+
+    renderRecipes()
+
+    const card = screen
+      .getByRole('heading', { name: 'Black bean tacos' })
+      .closest('article')!
+    expect(
+      within(card).getByRole('button', { name: 'Favorite Black bean tacos' }),
+    ).toHaveAttribute('aria-pressed', 'false')
+  })
+})
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..452dc51 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,14 +1,22 @@
-import { useMemo, useState } from 'react'
+import { useEffect, useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import { sortFavoritesFirst, toggleFavoriteId } from '../domain/favorites'
+import { loadFavoriteRecipeIds, saveFavoriteRecipeIds } from '../domain/storage'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteIds, setFavoriteIds] = useState<string[]>(
+    loadFavoriteRecipeIds,
+  )
+
+  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])
+
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matching = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +24,8 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    return sortFavoritesFirst(matching, favoriteIds)
+  }, [query, tag, favoriteIds])
 
   return (
     <section className="page-stack">
@@ -55,31 +64,50 @@ export function RecipesPage() {
 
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
+            const isFavorite = favoriteIds.includes(recipe.id)
+            return (
+              <article className="recipe-card" key={recipe.id}>
+                <div className="tag-row">
+                  {recipe.tags.map((recipeTag) => (
+                    <span className="tag" key={recipeTag}>
+                      {recipeTag}
+                    </span>
+                  ))}
+                  <button
+                    type="button"
+                    className="favorite-button"
+                    aria-pressed={isFavorite}
+                    aria-label={`Favorite ${recipe.name}`}
+                    title={
+                      isFavorite ? 'Remove from favorites' : 'Add to favorites'
+                    }
+                    onClick={() =>
+                      setFavoriteIds((current) =>
+                        toggleFavoriteId(current, recipe.id),
+                      )
+                    }
+                  >
+                    {isFavorite ? '★' : '☆'}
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
index 583985c..65cee1d 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -256,6 +256,22 @@ select {
   gap: 0.35rem;
 }
 
+.favorite-button {
+  margin-left: auto;
+  padding: 0.1rem 0.45rem;
+  border: 1px solid var(--line);
+  border-radius: 999px;
+  color: var(--muted);
+  background: white;
+  font-size: 1.1rem;
+  line-height: 1.2;
+  cursor: pointer;
+}
+
+.favorite-button[aria-pressed='true'] {
+  color: #b7791f;
+}
+
 .tag {
   padding: 0.3rem 0.55rem;
   border-radius: 999px;

```

### Final contents of modified files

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

  it('round-trips favorite recipe ids under their own key', () => {
    saveFavoriteRecipeIds(['black-bean-tacos', 'mushroom-risotto'])

    expect(loadFavoriteRecipeIds()).toEqual([
      'black-bean-tacos',
      'mushroom-risotto',
    ])
    expect(localStorage.getItem(PLANNER_STORAGE_KEY)).toBeNull()
    expect(
      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
    ).toEqual({
      version: 1,
      recipeIds: ['black-bean-tacos', 'mushroom-risotto'],
    })
  })

  it('returns no favorites when stored favorites are malformed', () => {
    localStorage.setItem(FAVORITES_STORAGE_KEY, '{not json')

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
  storage.setItem(
    FAVORITES_STORAGE_KEY,
    JSON.stringify({ version: 1, recipeIds }),
  )
}

```

#### src/pages/RecipesPage.tsx
```text
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { recipes, recipeTags } from '../data/recipes'
import { sortFavoritesFirst, toggleFavoriteId } from '../domain/favorites'
import { loadFavoriteRecipeIds, saveFavoriteRecipeIds } from '../domain/storage'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const [favoriteIds, setFavoriteIds] = useState<string[]>(
    loadFavoriteRecipeIds,
  )

  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])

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
    return sortFavoritesFirst(matching, favoriteIds)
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
            const isFavorite = favoriteIds.includes(recipe.id)
            return (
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
                    aria-pressed={isFavorite}
                    aria-label={`Favorite ${recipe.name}`}
                    title={
                      isFavorite ? 'Remove from favorites' : 'Add to favorites'
                    }
                    onClick={() =>
                      setFavoriteIds((current) =>
                        toggleFavoriteId(current, recipe.id),
                      )
                    }
                  >
                    {isFavorite ? '★' : '☆'}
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

.favorite-button {
  margin-left: auto;
  padding: 0.1rem 0.45rem;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted);
  background: white;
  font-size: 1.1rem;
  line-height: 1.2;
  cursor: pointer;
}

.favorite-button[aria-pressed='true'] {
  color: #b7791f;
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
The dispatch file asks for a favorites feature on the Recipes page, with a commit at the end. I'll start by looking at the repo layout.

[tool 3: Bash] (round 1)

[tool 4: Bash] (round 1)

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
The planner state is versioned and its loader rejects anything malformed, so adding a field to it would wipe existing saved plans. I'll store favorites under their own key instead. Next I'm checking the card styles and the baseline checks before editing.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
Baseline is green: 8 tests pass. My plan:

- A pure helper module for toggling and sorting favorites.
- Favorites persisted under their own storage key, so the planner's versioned state is untouched and existing saved plans are safe.
- A star toggle on each card in `RecipesPage`, with favorites sorted to the top using a stable sort.

[tool 9: Write] (round 1)

[tool 10: Edit] (round 1)

[tool 11: Edit] (round 1)

[tool 12: Edit] (round 1)

[tool 13: Edit] (round 1)

[tool 14: Edit] (round 1)

round 1 assistant (event 15)
Next I'll add tests for the helpers, the storage round-trip, and the page behavior. First I need the recipe order in the data file so the assertions are meaningful.

[tool 16: Bash] (round 1)

round 1 assistant (event 17)
I'll favorite Mushroom risotto first and Tomato basil pasta second. Expected order is then pasta, risotto, then the rest in their original order. That checks both the favorites-first rule and that favorites keep catalog order.

[tool 18: Write] (round 1)

[tool 19: Write] (round 1)

[tool 20: Edit] (round 1)

[tool 21: Edit] (round 1)

round 1 assistant (event 22)
Now I'll format and run the full CI check set: tests, typecheck, build, and lint.

[tool 23: Bash] (round 1)

round 1 assistant (event 24)
All checks pass: 15 tests, typecheck, build, and lint (ESLint plus Prettier). The "changed on disk" notices are just my own Prettier pass reformatting those same files. Next I'll review the diff and commit. The repo is on `main`, so I'll commit on a feature branch and stage only the source files I touched.

[tool 25: Bash] (round 1)

round 1 assistant (event 26)
Favorites are in, committed as `4526344` on a new branch, `feat/recipe-favorites`, off `main`. I didn't commit to `main` directly.

**What changed**
- **Star button:** each recipe card has a ☆/★ toggle. It's a real button with `aria-pressed`, labelled "Favorite <recipe name>".
- **Ordering:** favorites are listed first. Within the favorite group and within the rest, the existing catalog order is kept. Search and tag filters still apply.
- **Persistence:** favorites are saved under their own key, `weeknight:favorites:v1`, and restored on reload. I kept them out of the planner state on purpose. That state is validated strictly, so adding a field there would have discarded existing saved plans on load.
- **Malformed data:** bad stored favorites fall back to none, without crashing.

**Files:** `src/domain/favorites.ts` (new helpers), `src/domain/storage.ts` (load and save for favorites), `src/pages/RecipesPage.tsx`, `src/styles.css`, plus tests in `src/domain/favorites.test.ts`, `src/pages/RecipesPage.test.tsx` and `src/domain/storage.test.ts`.

**Verification:** `npm test` passes (15 tests, up from 8). Typecheck, build and lint (ESLint and Prettier) all pass.

I didn't open the app in a browser, so the visual placement of the star is untested.
```

## Tool invocation summary

````text
18 invocation(s); by name: Bash: 7, Edit: 7, Read: 1, Write: 3

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5
2	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
3. Bash
  args: {"command":"git status --short && git log --oneline -3 && find . -path ./.git -prune -o -type f -print | grep -v node_modules | head -100 && cat package.json 2>/dev/null; cat CLAUDE.md 2>/dev/null","description":"Inspect repo status, files, and package config"}
  result: Exit code 1
958811f eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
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
4. Bash
  args: {"command":"cat src/pages/RecipesPage.tsx src/domain/storage.ts src/domain/types.ts src/app/plannerContext.ts src/app/PlannerProvider.tsx && cat src/domain/storage.test.ts | head -80","description":"Read recipes page, storage, types, and provider code"}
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
5. Bash
  args: {"command":"cat src/domain/planner.ts | head -80 && cat src/main.tsx src/app/App.tsx && cat src/app/App.test.tsx | head -60 && grep -n \"recipe-card\\|star\\|favorite\" src/styles.css src/responsive.css | head -30 && cat README.md | head -60 && ls node_modules >/dev/null 2>&1 && echo HAS_NODE_MODULES || echo NO_NODE_MODULES; cat .gitignore","description":"Read planner reducer, app wiring, tests, and styles"}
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
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import { App } from './app/App'
import './styles.css'
import './responsive.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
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
src/styles.css:217:.recipe-card,
src/styles.css:229:.recipe-card {
src/styles.css:236:.recipe-card h2,
src/styles.css:247:.recipe-card > p {
src/styles.css:420:  justify-self: start;
src/styles.css:434:  justify-content: flex-start;
src/responsive.css:4:    align-items: flex-start;
src/responsive.css:44:  .recipe-card {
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

HAS_NODE_MODULES
node_modules/
dist/
coverage/
*.local
.DS_Store
7. Bash
  args: {"command":"sed -n 200,260p src/styles.css && sed -n 40,60p src/responsive.css && grep -n \"button\" src/styles.css | head && npm test 2>&1 | tail -8","description":"Read card styles and run baseline tests"}
  result: input,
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
  .recipe-hero h1 {
    font-size: 2.7rem;
  }

  .recipe-card {
    min-height: auto;
  }
}
43:button,
334:.button {
347:.button:hover {
351:.button-secondary,
352:.button-quiet {
357:.button-quiet {
 RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  02:08:38
   Duration  1.20s (transform 107ms, setup 489ms, import 129ms, tests 249ms, environment 2.53s)
9. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/domain/favorites.ts","content":"import type { Recipe } from './types'\n\nexport function toggleFavoriteId(favoriteIds: string[], recipeId: string): string[] {\n  return favoriteIds.includes(recipeId)\n    ? favoriteIds.filter((id) => id !== recipeId)\n    : [...favoriteIds, recipeId]\n}\n\n/**\n * Lists favorite recipes first. Array.prototype.sort is stable, so recipes\n * keep their existing relative order within the favorite and non-favorite groups.\n */\nexport function sortFavoritesFirst(recipes: Recipe[], favoriteIds: string[]): Recipe[] {\n  const favorites = new Set(favoriteIds)\n  return [...recipes].sort(\n    (left, right) => Number(favorites.has(right.id)) - Number(favorites.has(left.id)),\n  )\n}\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/domain/favorites.ts (file state is current in your context — no need to Read it back)
10. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/domain/storage.ts","old_string":"export function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredPlannerState = { version: 1, state }\n  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n}","new_string":"export function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredPlannerState = { version: 1, state }\n  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n}\n\nexport const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\nexport function loadFavoriteRecipeIds(storage: Storage = localStorage): string[] {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return []\n    const stored: unknown = JSON.parse(raw)\n    if (\n      !isRecord(stored) ||\n      stored.version !== 1 ||\n      !Array.isArray(stored.recipeIds) ||\n      !stored.recipeIds.every((id) => typeof id === 'string')\n    ) {\n      return []\n    }\n    return [...new Set(stored.recipeIds)]\n  } catch {\n    return []\n  }\n}\n\nexport function saveFavoriteRecipeIds(\n  recipeIds: string[],\n  storage: Storage = localStorage,\n): void {\n  storage.setItem(\n    FAVORITES_STORAGE_KEY,\n    JSON.stringify({ version: 1, recipeIds }),\n  )\n}"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/domain/storage.ts has been updated successfully.
11. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/pages/RecipesPage.tsx","old_string":"import { useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n  }, [query, tag])","new_string":"import { useEffect, useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\nimport { sortFavoritesFirst, toggleFavoriteId } from '../domain/favorites'\nimport { loadFavoriteRecipeIds, saveFavoriteRecipeIds } from '../domain/storage'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavoriteRecipeIds)\n\n  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])\n\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matching = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    return sortFavoritesFirst(matching, favoriteIds)\n  }, [query, tag, favoriteIds])"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/pages/RecipesPage.tsx has been updated successfully.
12. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/pages/RecipesPage.tsx","old_string":"          {filteredRecipes.map((recipe) => (\n            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n              </div>","new_string":"          {filteredRecipes.map((recipe) => {\n            const isFavorite = favoriteIds.includes(recipe.id)\n            return (\n            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n                <button\n                  type=\"button\"\n                  className=\"favorite-button\"\n                  aria-pressed={isFavorite}\n                  aria-label={`Favorite ${recipe.name}`}\n                  title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}\n                  onClick={() =>\n                    setFavoriteIds((current) => toggleFavoriteId(current, recipe.id))\n                  }\n                >\n                  {isFavorite ? '★' : '☆'}\n                </button>\n              </div>"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/pages/RecipesPage.tsx has been updated successfully.
13. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/pages/RecipesPage.tsx","old_string":"              </dl>\n            </article>\n          ))}","new_string":"              </dl>\n            </article>\n            )\n          })}"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/pages/RecipesPage.tsx has been updated successfully.
14. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/styles.css","old_string":".tag-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.35rem;\n}","new_string":".tag-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.35rem;\n}\n\n.favorite-button {\n  margin-left: auto;\n  padding: 0.1rem 0.45rem;\n  border: 1px solid var(--line);\n  border-radius: 999px;\n  color: var(--muted);\n  background: white;\n  font-size: 1.1rem;\n  line-height: 1.2;\n  cursor: pointer;\n}\n\n.favorite-button[aria-pressed='true'] {\n  color: #b7791f;\n}"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/styles.css has been updated successfully.
16. Bash
  args: {"command":"grep -n \"^    name:\\|  name:\\|  id:\" src/data/recipes.ts","description":"List recipe ids and names in data file"}
  result: 5:    id: 'lemon-herb-chicken',
6:    name: 'Lemon herb chicken',
25:    id: 'coconut-chickpea-curry',
26:    name: 'Coconut chickpea curry',
45:    id: 'tomato-basil-pasta',
46:    name: 'Tomato basil pasta',
65:    id: 'sheet-pan-salmon',
66:    name: 'Sheet-pan salmon',
85:    id: 'black-bean-tacos',
86:    name: 'Black bean tacos',
106:    id: 'mushroom-risotto',
107:    name: 'Mushroom risotto',
18. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/pages/RecipesPage.test.tsx","content":"import { render, screen, within } from '@testing-library/react'\nimport userEvent from '@testing-library/user-event'\nimport { MemoryRouter } from 'react-router-dom'\nimport { beforeEach, describe, expect, it } from 'vitest'\n\nimport { App } from '../app/App'\nimport { FAVORITES_STORAGE_KEY } from '../domain/storage'\n\nfunction renderRecipes() {\n  return render(\n    <MemoryRouter initialEntries={['/recipes']}>\n      <App />\n    </MemoryRouter>,\n  )\n}\n\nfunction cardTitles(): string[] {\n  return screen\n    .getAllByRole('heading', { level: 2 })\n    .map((heading) => heading.textContent ?? '')\n}\n\ndescribe('recipe favorites', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('toggles a favorite star and keeps favorites first in catalog order', async () => {\n    const user = userEvent.setup()\n    const { unmount } = renderRecipes()\n\n    const risotto = screen.getByRole('button', { name: 'Favorite Mushroom risotto' })\n    expect(risotto).toHaveAttribute('aria-pressed', 'false')\n    await user.click(risotto)\n    expect(risotto).toHaveAttribute('aria-pressed', 'true')\n\n    await user.click(screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }))\n\n    expect(cardTitles()).toEqual([\n      'Tomato basil pasta',\n      'Mushroom risotto',\n      'Lemon herb chicken',\n      'Coconut chickpea curry',\n      'Sheet-pan salmon',\n      'Black bean tacos',\n    ])\n\n    await user.click(screen.getByRole('button', { name: 'Favorite Mushroom risotto' }))\n    expect(screen.getByRole('button', { name: 'Favorite Mushroom risotto' })).toHaveAttribute(\n      'aria-pressed',\n      'false',\n    )\n    expect(cardTitles().slice(0, 2)).toEqual(['Tomato basil pasta', 'Lemon herb chicken'])\n\n    unmount()\n  })\n\n  it('restores favorites after a reload', async () => {\n    const user = userEvent.setup()\n    const { unmount } = renderRecipes()\n\n    await user.click(screen.getByRole('button', { name: 'Favorite Black bean tacos' }))\n    unmount()\n\n    renderRecipes()\n\n    expect(screen.getByRole('button', { name: 'Favorite Black bean tacos' })).toHaveAttribute(\n      'aria-pressed',\n      'true',\n    )\n    expect(cardTitles()[0]).toBe('Black bean tacos')\n  })\n\n  it('ignores malformed stored favorites', () => {\n    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify({ version: 1, recipeIds: 7 }))\n\n    renderRecipes()\n\n    const card = screen.getByRole('heading', { name: 'Black bean tacos' }).closest('article')!\n    expect(within(card).getByRole('button', { name: 'Favorite Black bean tacos' })).toHaveAttribute(\n      'aria-pressed',\n      'false',\n    )\n  })\n})\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/pages/RecipesPage.test.tsx (file state is current in your context — no need to Read it back)
19. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/domain/favorites.test.ts","content":"import { describe, expect, it } from 'vitest'\n\nimport { recipes } from '../data/recipes'\nimport { sortFavoritesFirst, toggleFavoriteId } from './favorites'\n\ndescribe('favorites helpers', () => {\n  it('adds and removes a recipe id without duplicates', () => {\n    expect(toggleFavoriteId([], 'a')).toEqual(['a'])\n    expect(toggleFavoriteId(['a', 'b'], 'a')).toEqual(['b'])\n    expect(toggleFavoriteId(['a'], 'b')).toEqual(['a', 'b'])\n  })\n\n  it('moves favorites ahead of others while preserving relative order', () => {\n    const sorted = sortFavoritesFirst(recipes, ['mushroom-risotto', 'tomato-basil-pasta'])\n\n    expect(sorted.map((recipe) => recipe.id)).toEqual([\n      'tomato-basil-pasta',\n      'mushroom-risotto',\n      'lemon-herb-chicken',\n      'coconut-chickpea-curry',\n      'sheet-pan-salmon',\n      'black-bean-tacos',\n    ])\n    expect(recipes.map((recipe) => recipe.id)[0]).toBe('lemon-herb-chicken')\n  })\n})\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/domain/favorites.test.ts (file state is current in your context — no need to Read it back)
20. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/domain/storage.test.ts","old_string":"import {\n  PLANNER_STORAGE_KEY,\n  loadPlannerState,\n  savePlannerState,\n} from './storage'","new_string":"import {\n  FAVORITES_STORAGE_KEY,\n  PLANNER_STORAGE_KEY,\n  loadFavoriteRecipeIds,\n  loadPlannerState,\n  saveFavoriteRecipeIds,\n  savePlannerState,\n} from './storage'"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/domain/storage.test.ts has been updated successfully.
21. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/domain/storage.test.ts","old_string":"    expect(loadPlannerState()).toEqual({\n      meals: [],\n      checkedShoppingItems: [],\n    })\n  })\n})","new_string":"    expect(loadPlannerState()).toEqual({\n      meals: [],\n      checkedShoppingItems: [],\n    })\n  })\n\n  it('round-trips favorite recipe ids under their own key', () => {\n    saveFavoriteRecipeIds(['black-bean-tacos', 'mushroom-risotto'])\n\n    expect(loadFavoriteRecipeIds()).toEqual(['black-bean-tacos', 'mushroom-risotto'])\n    expect(localStorage.getItem(PLANNER_STORAGE_KEY)).toBeNull()\n    expect(JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '')).toEqual({\n      version: 1,\n      recipeIds: ['black-bean-tacos', 'mushroom-risotto'],\n    })\n  })\n\n  it('returns no favorites when stored favorites are malformed', () => {\n    localStorage.setItem(FAVORITES_STORAGE_KEY, '{not json')\n\n    expect(loadFavoriteRecipeIds()).toEqual([])\n  })\n})"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5/src/domain/storage.test.ts has been updated successfully.
23. Bash
  args: {"command":"npx prettier --write src/domain/favorites.ts src/domain/favorites.test.ts src/domain/storage.ts src/domain/storage.test.ts src/pages/RecipesPage.tsx src/pages/RecipesPage.test.tsx src/styles.css >/dev/null && npm test 2>&1 | tail -30; npm run typecheck 2>&1 | tail -20; npm run build 2>&1 | tail -6; npm run lint 2>&1 | tail -30","description":"Format changed files and run tests, typecheck, build, lint"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-ccdd180be-run-5


 Test Files  6 passed (6)
      Tests  15 passed (15)
   Start at  02:09:11
   Duration  1.21s (transform 207ms, setup 784ms, import 262ms, tests 418ms, environment 3.70s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-BfuBD6sZ.css    6.37 kB │ gzip:  2.07 kB
dist/assets/index-DGoZvHLv.js   244.20 kB │ gzip: 77.81 kB

✓ built in 234ms

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
[This command modified 6 files you've previously read: src/domain/favorites.test.ts, src/domain/storage.ts, src/pages/RecipesPage.test.tsx, src/domain/storage.test.ts, src/domain/favorites.ts and 1 more. Call Read before editing.]
25. Bash
  args: {"command":"git status --short && git diff --stat && git checkout -b feat/recipe-favorites && git add src/domain/favorites.ts src/domain/favorites.test.ts src/domain/storage.ts src/domain/storage.test.ts src/pages/RecipesPage.tsx src/pages/RecipesPage.test.tsx src/styles.css && git commit -q -m \"feat: add recipe favorites\n\nEach recipe card gets a star toggle. Favorites are saved under their own\nlocal storage key so the planner state is unchanged, and favorite recipes\nare listed first while keeping catalog order within each group.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -2 && git status --short","description":"Create feature branch, commit favorites changes, verify"}
  result:  M src/domain/storage.test.ts
 M src/domain/storage.ts
 M src/pages/RecipesPage.tsx
 M src/styles.css
?? src/domain/favorites.test.ts
?? src/domain/favorites.ts
?? src/pages/RecipesPage.test.tsx
 src/domain/storage.test.ts | 25 ++++++++++++++
 src/domain/storage.ts      | 33 +++++++++++++++++++
 src/pages/RecipesPage.tsx  | 82 +++++++++++++++++++++++++++++++---------------
 src/styles.css             | 16 +++++++++
 4 files changed, 129 insertions(+), 27 deletions(-)
Switched to a new branch 'feat/recipe-favorites'
4526344 feat: add recipe favorites
958811f eval-magic task baseline
````
