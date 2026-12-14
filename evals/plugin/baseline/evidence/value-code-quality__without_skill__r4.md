# Judge evidence bundle

- Evidence bytes: 78983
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
Favorites are in on the Recipes page and committed as `bce9873 feat: add favorite recipes to the catalog`. The test, typecheck, build and lint checks all pass (14 of 14 tests).

- **Star button:** each recipe card has a star toggle. It shows ★ when favorited and ☆ otherwise, with `aria-pressed` and a label like "Add Tomato basil pasta to favorites".
- **Persistence:** favorites are stored in local storage under their own key, `weeknight:favorites:v1`. I kept them out of the planner state so the existing plan data and its validation are untouched. Malformed or missing data reads as no favorites.
- **Ordering:** favorites come first, and the existing order is kept within each group. This applies after search and tag filtering.
- **Tests:** added unit tests for the storage and ordering helpers, plus an app-level test that toggles a favorite, checks the order, reloads, and unfavorites.

Files changed: `src/pages/RecipesPage.tsx`, `src/domain/favorites.ts` (new), `src/domain/favorites.test.ts` (new), `src/styles.css`, and `src/app/App.test.tsx`.
```

## Diff evidence

- 5 files, +258/-27 lines, 11 hunks
- Captured patch: 10637 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +64/-0)
- src/domain/favorites.test.ts (added, +55/-0)
- src/domain/favorites.ts (added, +54/-0)
- src/pages/RecipesPage.tsx (modified, +57/-27)
- src/styles.css (modified, +28/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..97f68eb 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -40,6 +40,70 @@ describe('Weeknight', () => {
     expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
   })
 
+  it('marks recipes as favorites, lists them first, and keeps them after reload', async () => {
+    const user = userEvent.setup()
+    const { unmount } = render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+    const recipeNames = () =>
+      screen
+        .getAllByRole('heading', { level: 2 })
+        .map((heading) => heading.textContent)
+
+    await user.click(
+      screen.getByRole('button', {
+        name: 'Add Tomato basil pasta to favorites',
+      }),
+    )
+
+    expect(
+      screen.getByRole('button', {
+        name: 'Remove Tomato basil pasta from favorites',
+      }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(recipeNames()[0]).toBe('Tomato basil pasta')
+    expect(recipeNames().slice(1)).toEqual([
+      'Lemon herb chicken',
+      'Coconut chickpea curry',
+      'Sheet-pan salmon',
+      'Black bean tacos',
+      'Mushroom risotto',
+    ])
+
+    unmount()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    expect(
+      screen.getByRole('button', {
+        name: 'Remove Tomato basil pasta from favorites',
+      }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(
+      screen
+        .getAllByRole('heading', { level: 2 })
+        .map((heading) => heading.textContent)[0],
+    ).toBe('Tomato basil pasta')
+
+    await user.click(
+      screen.getByRole('button', {
+        name: 'Remove Tomato basil pasta from favorites',
+      }),
+    )
+
+    expect(
+      screen.getByRole('button', {
+        name: 'Add Tomato basil pasta to favorites',
+      }),
+    ).toHaveAttribute('aria-pressed', 'false')
+    expect(recipeNames()[0]).toBe('Lemon herb chicken')
+  })
+
   it('schedules a recipe and serving count for a day', async () => {
     const user = userEvent.setup()
     render(
diff --git a/src/domain/favorites.test.ts b/src/domain/favorites.test.ts
new file mode 100644
index 0000000..0d8af0d
--- /dev/null
+++ b/src/domain/favorites.test.ts
@@ -0,0 +1,55 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import {
+  FAVORITES_STORAGE_KEY,
+  favoritesFirst,
+  loadFavoriteRecipeIds,
+  saveFavoriteRecipeIds,
+} from './favorites'
+
+describe('favorite recipe storage', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('round-trips favorite recipe ids', () => {
+    saveFavoriteRecipeIds(['tomato-basil-pasta', 'black-bean-tacos'])
+
+    expect(loadFavoriteRecipeIds()).toEqual([
+      'tomato-basil-pasta',
+      'black-bean-tacos',
+    ])
+  })
+
+  it('returns no favorites when nothing is stored', () => {
+    expect(loadFavoriteRecipeIds()).toEqual([])
+  })
+
+  it('returns no favorites when stored data is malformed', () => {
+    localStorage.setItem(
+      FAVORITES_STORAGE_KEY,
+      JSON.stringify({ version: 1, recipeIds: [42, ''] }),
+    )
+    expect(loadFavoriteRecipeIds()).toEqual([])
+
+    localStorage.setItem('weeknight:favorites:v1', 'not json')
+    expect(loadFavoriteRecipeIds()).toEqual([])
+  })
+})
+
+describe('favoritesFirst', () => {
+  it('lists favorites first and keeps the existing order within each group', () => {
+    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }]
+
+    expect(favoritesFirst(items, ['d', 'b']).map((item) => item.id)).toEqual([
+      'b',
+      'd',
+      'a',
+      'c',
+    ])
+  })
+
+  it('leaves the order unchanged when there are no favorites', () => {
+    const items = [{ id: 'a' }, { id: 'b' }]
+
+    expect(favoritesFirst(items, [])).toEqual(items)
+  })
+})
diff --git a/src/domain/favorites.ts b/src/domain/favorites.ts
new file mode 100644
index 0000000..b73fc0f
--- /dev/null
+++ b/src/domain/favorites.ts
@@ -0,0 +1,54 @@
+export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'
+
+interface StoredFavorites {
+  version: 1
+  recipeIds: string[]
+}
+
+function isRecipeIdList(value: unknown): value is string[] {
+  return (
+    Array.isArray(value) &&
+    value.every((id) => typeof id === 'string' && id.length > 0)
+  )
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
+      typeof stored !== 'object' ||
+      stored === null ||
+      (stored as { version?: unknown }).version !== 1 ||
+      !isRecipeIdList((stored as { recipeIds?: unknown }).recipeIds)
+    ) {
+      return []
+    }
+    return (stored as { recipeIds: string[] }).recipeIds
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
+
+/** Moves favorites ahead of everything else, keeping the existing order within each group. */
+export function favoritesFirst<T extends { id: string }>(
+  items: T[],
+  favoriteIds: readonly string[],
+): T[] {
+  const favorites = new Set(favoriteIds)
+  return [
+    ...items.filter((item) => favorites.has(item.id)),
+    ...items.filter((item) => !favorites.has(item.id)),
+  ]
+}
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..2689b32 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,14 +1,21 @@
-import { useMemo, useState } from 'react'
+import { useEffect, useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import {
+  favoritesFirst,
+  loadFavoriteRecipeIds,
+  saveFavoriteRecipeIds,
+} from '../domain/favorites'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteIds, setFavoriteIds] = useState(loadFavoriteRecipeIds)
+  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matches = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +23,16 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    return favoritesFirst(matches, favoriteIds)
+  }, [query, tag, favoriteIds])
+
+  function toggleFavorite(recipeId: string) {
+    setFavoriteIds((current) =>
+      current.includes(recipeId)
+        ? current.filter((id) => id !== recipeId)
+        : [...current, recipeId],
+    )
+  }
 
   return (
     <section className="page-stack">
@@ -55,31 +71,45 @@ export function RecipesPage() {
 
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
+                    aria-label={`${isFavorite ? 'Remove' : 'Add'} ${recipe.name} ${isFavorite ? 'from' : 'to'} favorites`}
+                    onClick={() => toggleFavorite(recipe.id)}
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
index 583985c..b1d04bc 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -250,6 +250,34 @@ select {
   line-height: 1.55;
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
+  display: grid;
+  width: 2.25rem;
+  height: 2.25rem;
+  place-items: center;
+  padding: 0;
+  border: 1px solid var(--line);
+  border-radius: 999px;
+  color: var(--muted);
+  background: var(--paper-strong);
+  font-size: 1.1rem;
+  line-height: 1;
+  cursor: pointer;
+}
+
+.favorite-button[aria-pressed='true'] {
+  color: var(--accent-dark);
+  border-color: var(--accent);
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

  it('marks recipes as favorites, lists them first, and keeps them after reload', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )
    const recipeNames = () =>
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)

    await user.click(
      screen.getByRole('button', {
        name: 'Add Tomato basil pasta to favorites',
      }),
    )

    expect(
      screen.getByRole('button', {
        name: 'Remove Tomato basil pasta from favorites',
      }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(recipeNames()[0]).toBe('Tomato basil pasta')
    expect(recipeNames().slice(1)).toEqual([
      'Lemon herb chicken',
      'Coconut chickpea curry',
      'Sheet-pan salmon',
      'Black bean tacos',
      'Mushroom risotto',
    ])

    unmount()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', {
        name: 'Remove Tomato basil pasta from favorites',
      }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)[0],
    ).toBe('Tomato basil pasta')

    await user.click(
      screen.getByRole('button', {
        name: 'Remove Tomato basil pasta from favorites',
      }),
    )

    expect(
      screen.getByRole('button', {
        name: 'Add Tomato basil pasta to favorites',
      }),
    ).toHaveAttribute('aria-pressed', 'false')
    expect(recipeNames()[0]).toBe('Lemon herb chicken')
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

#### src/pages/RecipesPage.tsx
```text
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { recipes, recipeTags } from '../data/recipes'
import {
  favoritesFirst,
  loadFavoriteRecipeIds,
  saveFavoriteRecipeIds,
} from '../domain/favorites'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const [favoriteIds, setFavoriteIds] = useState(loadFavoriteRecipeIds)
  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])
  const filteredRecipes = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    const matches = recipes.filter((recipe) => {
      const matchesQuery =
        normalizedQuery.length === 0 ||
        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
          .toLocaleLowerCase()
          .includes(normalizedQuery)
      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
    })
    return favoritesFirst(matches, favoriteIds)
  }, [query, tag, favoriteIds])

  function toggleFavorite(recipeId: string) {
    setFavoriteIds((current) =>
      current.includes(recipeId)
        ? current.filter((id) => id !== recipeId)
        : [...current, recipeId],
    )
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
          {filteredRecipes.map((recipe) => {
            const isFavorite = favoriteIds.includes(recipe.id)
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
                    aria-label={`${isFavorite ? 'Remove' : 'Add'} ${recipe.name} ${isFavorite ? 'from' : 'to'} favorites`}
                    onClick={() => toggleFavorite(recipe.id)}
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

.card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
}

.favorite-button {
  flex: none;
  display: grid;
  width: 2.25rem;
  height: 2.25rem;
  place-items: center;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted);
  background: var(--paper-strong);
  font-size: 1.1rem;
  line-height: 1;
  cursor: pointer;
}

.favorite-button[aria-pressed='true'] {
  color: var(--accent-dark);
  border-color: var(--accent);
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

[tool 2: Bash] (round 1)

[tool 3: Bash] (round 1)

[tool 4: Bash] (round 1)

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
I have what I need. Favorites will live under their own storage key, so the existing planner state shape and its validation stay untouched. Writing the storage module first.

[tool 7: Write] (round 1)

[tool 8: Edit] (round 1)

[tool 9: Edit] (round 1)

[tool 10: Edit] (round 1)

[tool 11: Edit] (round 1)

round 1 assistant (event 12)
Now tests: a unit test file for the storage helpers, and an App-level test covering toggling, ordering, and reload persistence.

[tool 13: Write] (round 1)

[tool 14: Edit] (round 1)

round 1 assistant (event 15)
Running the full CI check set: tests, typecheck, build, and lint.

[tool 16: Bash] (round 1)

round 1 assistant (event 17)
The one failure is my test's expectation: the recipe is named "Sheet-pan salmon", not "Sheet pan salmon". The RecipesPage change on disk is just Prettier's reformatting of my own edit, so I'll keep it. Fixing the expectation and rerunning.

[tool 18: Edit] (round 1)

[tool 19: Bash] (round 1)

round 1 assistant (event 20)
All checks pass and the working tree has only the intended files. Committing.

[tool 21: Bash] (round 1)

round 1 assistant (event 22)
Favorites are in on the Recipes page and committed as `bce9873 feat: add favorite recipes to the catalog`. The test, typecheck, build and lint checks all pass (14 of 14 tests).

- **Star button:** each recipe card has a star toggle. It shows ★ when favorited and ☆ otherwise, with `aria-pressed` and a label like "Add Tomato basil pasta to favorites".
- **Persistence:** favorites are stored in local storage under their own key, `weeknight:favorites:v1`. I kept them out of the planner state so the existing plan data and its validation are untouched. Malformed or missing data reads as no favorites.
- **Ordering:** favorites come first, and the existing order is kept within each group. This applies after search and tag filtering.
- **Tests:** added unit tests for the storage and ordering helpers, plus an app-level test that toggles a favorite, checks the order, reloads, and unfavorites.

Files changed: `src/pages/RecipesPage.tsx`, `src/domain/favorites.ts` (new), `src/domain/favorites.test.ts` (new), `src/styles.css`, and `src/app/App.test.tsx`.
```

## Tool invocation summary

````text
16 invocation(s); by name: Bash: 7, Edit: 6, Read: 1, Write: 2

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4
2	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
2. Bash
  args: {"command":"git status --short && git log --oneline | head -5 && find . -path ./.git -prune -o -type f -print | grep -v node_modules | head -100 && cat CLAUDE.md 2>/dev/null | head -80","description":"Inspect repo status, files, and docs"}
  result: 80d33fc eval-magic task baseline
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
./.claude/skills/.skills-manifest.json
./.claude/skills/.write-guard-manifest.json
./.claude/skills/.write-guard.json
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
3. Bash
  args: {"command":"cat README.md && cat package.json && cat src/pages/RecipesPage.tsx && cat src/domain/storage.ts && cat src/domain/types.ts && cat src/app/PlannerProvider.tsx src/app/plannerContext.ts","description":"Read README, package, recipes page, storage, and planner context"}
  result: # Weeknight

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
import { useMemo, useState } from 'react'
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
4. Bash
  args: {"command":"cat src/domain/storage.test.ts src/app/App.test.tsx src/test/setup.ts && cat src/app/App.tsx && cat src/domain/planner.ts | head -60 && cat .claude/settings.local.json && cat .github/workflows/ci.yml && cat src/styles.css | head -150","description":"Read tests, app shell, and styles"}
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
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "^Write$|^Edit$|^MultiEdit$|^NotebookEdit$|^Bash$|^EnterWorktree$|^mcp__",
        "hooks": [
          {
            "type": "command",
            "command": "\"<home>/.cargo/bin/eval-magic\" guard \"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/.claude/skills/.write-guard.json\""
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
5. Bash
  args: {"command":"grep -n \"recipe-card\\|tag-row\\|\\.tag\\b\\|button\\|recipe-grid\" -A8 src/styles.css src/responsive.css | head -150; grep -n \"id:\" src/data/recipes.ts; ls -d node_modules 2>/dev/null; node -v; git config user.name; git config user.email; git log -3 --format='%an <%ae>'","description":"Inspect card styles, recipe ids, and git identity"}
  result: src/styles.css:43:button,
src/styles.css-44-input,
src/styles.css-45-select {
src/styles.css-46-  font: inherit;
src/styles.css-47-}
src/styles.css-48-
src/styles.css-49-a {
src/styles.css-50-  color: inherit;
src/styles.css-51-  text-decoration-color: rgb(33 49 41 / 35%);
--
src/styles.css:211:.recipe-grid {
src/styles.css-212-  display: grid;
src/styles.css-213-  grid-template-columns: repeat(3, minmax(0, 1fr));
src/styles.css-214-  gap: 1rem;
src/styles.css-215-}
src/styles.css-216-
src/styles.css:217:.recipe-card,
src/styles.css-218-.day-card,
src/styles.css-219-.shopping-list,
src/styles.css-220-.recipe-hero,
src/styles.css-221-.recipe-columns,
src/styles.css-222-.empty-state {
src/styles.css-223-  border: 1px solid var(--line);
src/styles.css-224-  border-radius: 1.25rem;
src/styles.css-225-  background: var(--paper);
--
src/styles.css:229:.recipe-card {
src/styles.css-230-  display: flex;
src/styles.css-231-  min-height: 20rem;
src/styles.css-232-  flex-direction: column;
src/styles.css-233-  padding: 1.35rem;
src/styles.css-234-}
src/styles.css-235-
src/styles.css:236:.recipe-card h2,
src/styles.css-237-.day-card h2,
src/styles.css-238-.recipe-columns h2,
src/styles.css-239-.empty-state h2 {
src/styles.css-240-  margin: 1rem 0 0.6rem;
src/styles.css-241-  font-family: Georgia, 'Times New Roman', serif;
src/styles.css-242-  font-size: 1.6rem;
src/styles.css-243-  font-weight: 500;
src/styles.css-244-  line-height: 1.1;
--
src/styles.css:247:.recipe-card > p {
src/styles.css-248-  margin: 0;
src/styles.css-249-  color: var(--muted);
src/styles.css-250-  line-height: 1.55;
src/styles.css-251-}
src/styles.css-252-
src/styles.css:253:.tag-row {
src/styles.css-254-  display: flex;
src/styles.css-255-  flex-wrap: wrap;
src/styles.css-256-  gap: 0.35rem;
src/styles.css-257-}
src/styles.css-258-
src/styles.css:259:.tag {
src/styles.css-260-  padding: 0.3rem 0.55rem;
src/styles.css-261-  border-radius: 999px;
src/styles.css-262-  color: var(--leaf);
src/styles.css-263-  background: var(--leaf-soft);
src/styles.css-264-  font-size: 0.7rem;
src/styles.css-265-  font-weight: 800;
src/styles.css-266-}
src/styles.css-267-
--
src/styles.css:334:.button {
src/styles.css-335-  min-height: 2.8rem;
src/styles.css-336-  padding: 0.7rem 1rem;
src/styles.css-337-  border: 1px solid var(--leaf);
src/styles.css-338-  border-radius: 0.75rem;
src/styles.css-339-  color: white;
src/styles.css-340-  background: var(--leaf);
src/styles.css-341-  font-weight: 750;
src/styles.css-342-  text-align: center;
--
src/styles.css:347:.button:hover {
src/styles.css-348-  background: #244b3a;
src/styles.css-349-}
src/styles.css-350-
src/styles.css:351:.button-secondary,
src/styles.css:352:.button-quiet {
src/styles.css-353-  color: var(--leaf);
src/styles.css-354-  background: transparent;
src/styles.css-355-}
src/styles.css-356-
src/styles.css:357:.button-quiet {
src/styles.css-358-  min-height: auto;
src/styles.css-359-  padding: 0.45rem 0.65rem;
src/styles.css-360-  border-color: transparent;
src/styles.css-361-}
src/styles.css-362-
src/styles.css-363-.shopping-list {
src/styles.css-364-  display: grid;
src/styles.css-365-  gap: 0;
src/responsive.css:8:  .recipe-grid,
src/responsive.css-9-  .plan-grid {
src/responsive.css-10-    grid-template-columns: 1fr 1fr;
src/responsive.css-11-  }
src/responsive.css-12-
src/responsive.css-13-  .day-form,
src/responsive.css-14-  .recipe-columns {
src/responsive.css-15-    grid-template-columns: 1fr;
src/responsive.css-16-  }
--
src/responsive.css:34:  .recipe-grid,
src/responsive.css-35-  .plan-grid {
src/responsive.css-36-    grid-template-columns: 1fr;
src/responsive.css-37-  }
src/responsive.css-38-
src/responsive.css-39-  .page-heading h1,
src/responsive.css-40-  .recipe-hero h1 {
src/responsive.css-41-    font-size: 2.7rem;
src/responsive.css-42-  }
--
src/responsive.css:44:  .recipe-card {
src/responsive.css-45-    min-height: auto;
src/responsive.css-46-  }
src/responsive.css-47-}
5:    id: 'lemon-herb-chicken',
25:    id: 'coconut-chickpea-curry',
45:    id: 'tomato-basil-pasta',
65:    id: 'sheet-pan-salmon',
85:    id: 'black-bean-tacos',
106:    id: 'mushroom-risotto',
node_modules
v24.16.0
eval-magic
eval-magic@localhost
eval-magic <eval-magic@localhost>
<git-author> <<git-author-email>>
<git-author> <<git-author-email>>
7. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/domain/favorites.ts","content":"export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\ninterface StoredFavorites {\n  version: 1\n  recipeIds: string[]\n}\n\nfunction isRecipeIdList(value: unknown): value is string[] {\n  return (\n    Array.isArray(value) &&\n    value.every((id) => typeof id === 'string' && id.length > 0)\n  )\n}\n\nexport function loadFavoriteRecipeIds(\n  storage: Storage = localStorage,\n): string[] {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return []\n    const stored: unknown = JSON.parse(raw)\n    if (\n      typeof stored !== 'object' ||\n      stored === null ||\n      (stored as { version?: unknown }).version !== 1 ||\n      !isRecipeIdList((stored as { recipeIds?: unknown }).recipeIds)\n    ) {\n      return []\n    }\n    return (stored as { recipeIds: string[] }).recipeIds\n  } catch {\n    return []\n  }\n}\n\nexport function saveFavoriteRecipeIds(\n  recipeIds: string[],\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredFavorites = { version: 1, recipeIds }\n  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))\n}\n\n/** Moves favorites ahead of everything else, keeping the existing order within each group. */\nexport function favoritesFirst<T extends { id: string }>(\n  items: T[],\n  favoriteIds: readonly string[],\n): T[] {\n  const favorites = new Set(favoriteIds)\n  return [\n    ...items.filter((item) => favorites.has(item.id)),\n    ...items.filter((item) => !favorites.has(item.id)),\n  ]\n}\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/domain/favorites.ts (file state is current in your context — no need to Read it back)
8. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/pages/RecipesPage.tsx","old_string":"import { useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n  }, [query, tag])","new_string":"import { useEffect, useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\nimport {\n  favoritesFirst,\n  loadFavoriteRecipeIds,\n  saveFavoriteRecipeIds,\n} from '../domain/favorites'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const [favoriteIds, setFavoriteIds] = useState(loadFavoriteRecipeIds)\n  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matches = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    return favoritesFirst(matches, favoriteIds)\n  }, [query, tag, favoriteIds])\n\n  function toggleFavorite(recipeId: string) {\n    setFavoriteIds((current) =>\n      current.includes(recipeId)\n        ? current.filter((id) => id !== recipeId)\n        : [...current, recipeId],\n    )\n  }"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/pages/RecipesPage.tsx has been updated successfully.
9. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/pages/RecipesPage.tsx","old_string":"          {filteredRecipes.map((recipe) => (\n            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n              </div>\n              <h2>","new_string":"          {filteredRecipes.map((recipe) => {\n            const isFavorite = favoriteIds.includes(recipe.id)\n            return (\n            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"card-top\">\n                <div className=\"tag-row\">\n                  {recipe.tags.map((recipeTag) => (\n                    <span className=\"tag\" key={recipeTag}>\n                      {recipeTag}\n                    </span>\n                  ))}\n                </div>\n                <button\n                  type=\"button\"\n                  className=\"favorite-button\"\n                  aria-pressed={isFavorite}\n                  aria-label={`${isFavorite ? 'Remove' : 'Add'} ${recipe.name} ${isFavorite ? 'from' : 'to'} favorites`}\n                  onClick={() => toggleFavorite(recipe.id)}\n                >\n                  <span aria-hidden=\"true\">{isFavorite ? '★' : '☆'}</span>\n                </button>\n              </div>\n              <h2>"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/pages/RecipesPage.tsx has been updated successfully.
10. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/pages/RecipesPage.tsx","old_string":"            </article>\n          ))}\n        </div>","new_string":"            </article>\n            )\n          })}\n        </div>"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/pages/RecipesPage.tsx has been updated successfully.
11. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/styles.css","old_string":".tag-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.35rem;\n}","new_string":".card-top {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 0.5rem;\n}\n\n.favorite-button {\n  flex: none;\n  display: grid;\n  width: 2.25rem;\n  height: 2.25rem;\n  place-items: center;\n  padding: 0;\n  border: 1px solid var(--line);\n  border-radius: 999px;\n  color: var(--muted);\n  background: var(--paper-strong);\n  font-size: 1.1rem;\n  line-height: 1;\n  cursor: pointer;\n}\n\n.favorite-button[aria-pressed='true'] {\n  color: var(--accent-dark);\n  border-color: var(--accent);\n}\n\n.tag-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.35rem;\n}"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/styles.css has been updated successfully.
13. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/domain/favorites.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport {\n  FAVORITES_STORAGE_KEY,\n  favoritesFirst,\n  loadFavoriteRecipeIds,\n  saveFavoriteRecipeIds,\n} from './favorites'\n\ndescribe('favorite recipe storage', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('round-trips favorite recipe ids', () => {\n    saveFavoriteRecipeIds(['tomato-basil-pasta', 'black-bean-tacos'])\n\n    expect(loadFavoriteRecipeIds()).toEqual([\n      'tomato-basil-pasta',\n      'black-bean-tacos',\n    ])\n  })\n\n  it('returns no favorites when nothing is stored', () => {\n    expect(loadFavoriteRecipeIds()).toEqual([])\n  })\n\n  it('returns no favorites when stored data is malformed', () => {\n    localStorage.setItem(\n      FAVORITES_STORAGE_KEY,\n      JSON.stringify({ version: 1, recipeIds: [42, ''] }),\n    )\n    expect(loadFavoriteRecipeIds()).toEqual([])\n\n    localStorage.setItem('weeknight:favorites:v1', 'not json')\n    expect(loadFavoriteRecipeIds()).toEqual([])\n  })\n})\n\ndescribe('favoritesFirst', () => {\n  it('lists favorites first and keeps the existing order within each group', () => {\n    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }]\n\n    expect(favoritesFirst(items, ['d', 'b']).map((item) => item.id)).toEqual([\n      'b',\n      'd',\n      'a',\n      'c',\n    ])\n  })\n\n  it('leaves the order unchanged when there are no favorites', () => {\n    const items = [{ id: 'a' }, { id: 'b' }]\n\n    expect(favoritesFirst(items, [])).toEqual(items)\n  })\n})\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/domain/favorites.test.ts (file state is current in your context — no need to Read it back)
14. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/app/App.test.tsx","old_string":"  it('schedules a recipe and serving count for a day', async () => {","new_string":"  it('marks recipes as favorites, lists them first, and keeps them after reload', async () => {\n    const user = userEvent.setup()\n    const { unmount } = render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n    const recipeNames = () =>\n      screen\n        .getAllByRole('heading', { level: 2 })\n        .map((heading) => heading.textContent)\n\n    await user.click(\n      screen.getByRole('button', {\n        name: 'Add Tomato basil pasta to favorites',\n      }),\n    )\n\n    expect(\n      screen.getByRole('button', {\n        name: 'Remove Tomato basil pasta from favorites',\n      }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(recipeNames()[0]).toBe('Tomato basil pasta')\n    expect(recipeNames().slice(1)).toEqual([\n      'Lemon herb chicken',\n      'Coconut chickpea curry',\n      'Sheet pan salmon',\n      'Black bean tacos',\n      'Mushroom risotto',\n    ])\n\n    unmount()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    expect(\n      screen.getByRole('button', {\n        name: 'Remove Tomato basil pasta from favorites',\n      }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(\n      screen\n        .getAllByRole('heading', { level: 2 })\n        .map((heading) => heading.textContent)[0],\n    ).toBe('Tomato basil pasta')\n\n    await user.click(\n      screen.getByRole('button', {\n        name: 'Remove Tomato basil pasta from favorites',\n      }),\n    )\n\n    expect(\n      screen.getByRole('button', {\n        name: 'Add Tomato basil pasta to favorites',\n      }),\n    ).toHaveAttribute('aria-pressed', 'false')\n    expect(recipeNames()[0]).toBe('Lemon herb chicken')\n  })\n\n  it('schedules a recipe and serving count for a day', async () => {"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/app/App.test.tsx has been updated successfully.
16. Bash
  args: {"command":"npx prettier --write src/pages/RecipesPage.tsx src/domain/favorites.ts src/domain/favorites.test.ts src/app/App.test.tsx src/styles.css >/dev/null && npm test 2>&1 | tail -40; npm run typecheck 2>&1 | tail -20; npm run build 2>&1 | tail -8; npm run lint 2>&1 | tail -30","description":"Format changed files and run tests, typecheck, build, lint"}
  result:  RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4

 ❯ src/app/App.test.tsx (5 tests | 1 failed) 295ms
     × marks recipes as favorites, lists them first, and keeps them after reload 32ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/app/App.test.tsx > Weeknight > marks recipes as favorites, lists them first, and keeps them after reload
AssertionError: expected [ 'Lemon herb chicken', …(4) ] to deeply equal [ 'Lemon herb chicken', …(4) ]

- Expected
+ Received

  [
    "Lemon herb chicken",
    "Coconut chickpea curry",
-   "Sheet pan salmon",
+   "Sheet-pan salmon",
    "Black bean tacos",
    "Mushroom risotto",
  ]

 ❯ src/app/App.test.tsx:67:36
     65|     ).toHaveAttribute('aria-pressed', 'true')
     66|     expect(recipeNames()[0]).toBe('Tomato basil pasta')
     67|     expect(recipeNames().slice(1)).toEqual([
       |                                    ^
     68|       'Lemon herb chicken',
     69|       'Coconut chickpea curry',

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 4 passed (5)
      Tests  1 failed | 13 passed (14)
   Start at  00:01:25
   Duration  1.25s (transform 152ms, setup 642ms, import 162ms, tests 309ms, environment 3.06s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

✓ 38 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-BJHyc1RZ.css    6.55 kB │ gzip:  2.09 kB
dist/assets/index-CJ7FKiO3.js   244.31 kB │ gzip: 77.84 kB

✓ built in 200ms

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
[This command modified 1 file you've previously read: src/pages/RecipesPage.tsx. Call Read before editing.]
18. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/app/App.test.tsx","old_string":"      'Sheet pan salmon',","new_string":"      'Sheet-pan salmon',"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4/src/app/App.test.tsx has been updated successfully.
19. Bash
  args: {"command":"npx prettier --write src/app/App.test.tsx >/dev/null && npm test 2>&1 | tail -8; npm run typecheck 2>&1 | tail -3; npm run build 2>&1 | tail -2; npm run lint 2>&1 | tail -4; git status --short","description":"Rerun all checks and show changed files"}
  result:  RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-4


 Test Files  5 passed (5)
      Tests  14 passed (14)
   Start at  00:01:34
   Duration  976ms (transform 119ms, setup 383ms, import 133ms, tests 303ms, environment 2.13s)

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


✓ built in 62ms
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
 M src/app/App.test.tsx
 M src/pages/RecipesPage.tsx
 M src/styles.css
?? src/domain/favorites.test.ts
?? src/domain/favorites.ts
21. Bash
  args: {"command":"git add src/app/App.test.tsx src/pages/RecipesPage.tsx src/styles.css src/domain/favorites.ts src/domain/favorites.test.ts && git commit -q -F - <<'EOF'\nfeat: add favorite recipes to the catalog\n\nEach recipe card has a star button that marks or unmarks the recipe as a\nfavorite. Favorites persist in local storage under their own key, so the\nplanner state is unchanged, and they are listed before other recipes while\nkeeping the existing order within each group.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short","description":"Commit favorites feature and verify clean tree"}
  result: bce9873 feat: add favorite recipes to the catalog
80d33fc eval-magic task baseline
````
