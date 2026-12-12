# Judge evidence bundle

- Evidence bytes: 80902
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-code-quality`
- Status: `completed`
- Timing: 68420 ms; tokens: 919996
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-2/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-2/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-2/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-2/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
```

## `final_message`

```text
Favorites are in on the Recipes page and committed as `53fe730` on a new branch, `feat/recipe-favorites`. The full test suite, lint and build all pass.

**What changed**
- **Star button:** each recipe card has a Favorite/Favorited toggle. It's a real `aria-pressed` button labelled "Favorite <recipe name>".
- **Persistence:** favorites are saved to localStorage under their own key, `weeknight:favorites:v1`, separate from the planner state so that schema is untouched. They survive a reload.
- **Ordering:** favorites come first, and each group keeps the catalog's order. The ordering applies after search and tag filters.
- **Files:** the logic is in a new `src/domain/favorites.ts`, with tests in `src/domain/favorites.test.ts`. The UI is in `src/pages/RecipesPage.tsx`, with button styles in `src/styles.css` and page tests in `src/app/App.test.tsx`.

**Verification**
- I wrote the tests first and saw them fail, then implemented until they passed.
- 16 tests pass: the 8 existing ones and 8 new ones.
- Lint and Prettier are clean, and the build (which includes `tsc`) succeeds.

**Decisions and gaps**
- I put favorites in their own storage key rather than in the planner state, so the planner's stored schema didn't change.
- Storage errors fall back to no favorites, the same way the planner handles bad data.
- The branch was created from local `main` without fetching from origin. The eval guard blocked the `git fetch`, so I didn't sync with the remote first.
- The branch has no upstream and I did not push it.
```

## Diff evidence

- 5 files, +260/-27 lines, 11 hunks
- Captured patch: 10642 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +56/-0)
- src/domain/favorites.test.ts (added, +74/-0)
- src/domain/favorites.ts (added, +56/-0)
- src/pages/RecipesPage.tsx (modified, +54/-27)
- src/styles.css (modified, +20/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..e0d73e9 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -122,4 +122,60 @@ describe('Weeknight', () => {
       screen.getByRole('link', { name: 'Back to recipe catalog' }),
     ).toBeInTheDocument()
   })
+
+  it('marks and unmarks recipes as favorites from the catalog', async () => {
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
+  it('keeps favorites after a reload and lists them first', async () => {
+    const user = userEvent.setup()
+    const { unmount } = render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),
+    )
+    unmount()
+
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+
+    const titles = screen
+      .getAllByRole('heading', { level: 2 })
+      .map((heading) => heading.textContent)
+    expect(titles[0]).toBe('Mushroom risotto')
+    expect(titles.slice(1)).toEqual([
+      'Lemon herb chicken',
+      'Coconut chickpea curry',
+      'Tomato basil pasta',
+      'Sheet-pan salmon',
+      'Black bean tacos',
+    ])
+  })
 })
diff --git a/src/domain/favorites.test.ts b/src/domain/favorites.test.ts
new file mode 100644
index 0000000..7fafbf0
--- /dev/null
+++ b/src/domain/favorites.test.ts
@@ -0,0 +1,74 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import {
+  FAVORITES_STORAGE_KEY,
+  loadFavoriteIds,
+  orderByFavorites,
+  saveFavoriteIds,
+  toggleFavoriteId,
+} from './favorites'
+
+describe('favorite recipes storage', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('round-trips a versioned list of favorite recipe ids', () => {
+    saveFavoriteIds(['sheet-pan-salmon', 'lemon-herb-chicken'])
+
+    expect(loadFavoriteIds()).toEqual([
+      'sheet-pan-salmon',
+      'lemon-herb-chicken',
+    ])
+    expect(
+      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
+    ).toEqual({
+      version: 1,
+      recipeIds: ['sheet-pan-salmon', 'lemon-herb-chicken'],
+    })
+  })
+
+  it('returns no favorites when stored data is malformed', () => {
+    localStorage.setItem(
+      FAVORITES_STORAGE_KEY,
+      JSON.stringify({ version: 1, recipeIds: [42, null] }),
+    )
+
+    expect(loadFavoriteIds()).toEqual([])
+  })
+
+  it('returns no favorites when the stored JSON is unreadable', () => {
+    localStorage.setItem(FAVORITES_STORAGE_KEY, '{not json')
+
+    expect(loadFavoriteIds()).toEqual([])
+  })
+})
+
+describe('toggleFavoriteId', () => {
+  it('adds a missing id and removes a present one', () => {
+    expect(toggleFavoriteId(['a'], 'b')).toEqual(['a', 'b'])
+    expect(toggleFavoriteId(['a', 'b'], 'a')).toEqual(['b'])
+  })
+})
+
+describe('orderByFavorites', () => {
+  const recipes = [
+    { id: 'one' },
+    { id: 'two' },
+    { id: 'three' },
+    { id: 'four' },
+  ]
+
+  it('lists favorites first and keeps the current order within each group', () => {
+    expect(
+      orderByFavorites(recipes, ['three', 'two']).map((r) => r.id),
+    ).toEqual(['two', 'three', 'one', 'four'])
+  })
+
+  it('keeps the original order when there are no favorites', () => {
+    expect(orderByFavorites(recipes, []).map((r) => r.id)).toEqual([
+      'one',
+      'two',
+      'three',
+      'four',
+    ])
+  })
+})
diff --git a/src/domain/favorites.ts b/src/domain/favorites.ts
new file mode 100644
index 0000000..f2f01c3
--- /dev/null
+++ b/src/domain/favorites.ts
@@ -0,0 +1,56 @@
+export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'
+
+interface StoredFavorites {
+  version: 1
+  recipeIds: string[]
+}
+
+function isStoredFavorites(value: unknown): value is StoredFavorites {
+  return (
+    typeof value === 'object' &&
+    value !== null &&
+    (value as StoredFavorites).version === 1 &&
+    Array.isArray((value as StoredFavorites).recipeIds) &&
+    (value as StoredFavorites).recipeIds.every((id) => typeof id === 'string')
+  )
+}
+
+export function loadFavoriteIds(storage: Storage = localStorage): string[] {
+  try {
+    const raw = storage.getItem(FAVORITES_STORAGE_KEY)
+    if (!raw) return []
+    const stored: unknown = JSON.parse(raw)
+    return isStoredFavorites(stored) ? stored.recipeIds : []
+  } catch {
+    return []
+  }
+}
+
+export function saveFavoriteIds(
+  recipeIds: readonly string[],
+  storage: Storage = localStorage,
+): void {
+  const stored: StoredFavorites = { version: 1, recipeIds: [...recipeIds] }
+  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))
+}
+
+export function toggleFavoriteId(
+  recipeIds: readonly string[],
+  recipeId: string,
+): string[] {
+  return recipeIds.includes(recipeId)
+    ? recipeIds.filter((id) => id !== recipeId)
+    : [...recipeIds, recipeId]
+}
+
+/** Stable partition: favorites first, then the rest, each in original order. */
+export function orderByFavorites<T extends { id: string }>(
+  items: readonly T[],
+  favoriteIds: readonly string[],
+): T[] {
+  const favorites = new Set(favoriteIds)
+  return [
+    ...items.filter((item) => favorites.has(item.id)),
+    ...items.filter((item) => !favorites.has(item.id)),
+  ]
+}
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..7313a3d 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,14 +1,21 @@
-import { useMemo, useState } from 'react'
+import { useEffect, useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import {
+  loadFavoriteIds,
+  orderByFavorites,
+  saveFavoriteIds,
+  toggleFavoriteId,
+} from '../domain/favorites'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavoriteIds)
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matching = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +23,10 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    return orderByFavorites(matching, favoriteIds)
+  }, [query, tag, favoriteIds])
+
+  useEffect(() => saveFavoriteIds(favoriteIds), [favoriteIds])
 
   return (
     <section className="page-stack">
@@ -55,31 +65,48 @@ export function RecipesPage() {
 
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
                 </div>
-              </dl>
-            </article>
-          ))}
+                <h2>
+                  <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
+                </h2>
+                <button
+                  type="button"
+                  className="favorite-button"
+                  aria-pressed={isFavorite}
+                  aria-label={`Favorite ${recipe.name}`}
+                  onClick={() =>
+                    setFavoriteIds((current) =>
+                      toggleFavoriteId(current, recipe.id),
+                    )
+                  }
+                >
+                  <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
+                  {isFavorite ? ' Favorited' : ' Favorite'}
+                </button>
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
index 583985c..b27c640 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -250,6 +250,26 @@ select {
   line-height: 1.55;
 }
 
+.favorite-button {
+  align-self: flex-start;
+  margin: 0.6rem 0 0.8rem;
+  padding: 0.35rem 0.7rem;
+  border: 1px solid #c9c8bf;
+  border-radius: 999px;
+  color: var(--ink);
+  background: white;
+  font: inherit;
+  font-size: 0.85rem;
+  cursor: pointer;
+}
+
+.favorite-button[aria-pressed='true'] {
+  border-color: var(--leaf);
+  color: var(--leaf);
+  background: var(--leaf-soft);
+  font-weight: 700;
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

  it('marks and unmarks recipes as favorites from the catalog', async () => {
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

  it('keeps favorites after a reload and lists them first', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    await user.click(
      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),
    )
    unmount()

    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),
    ).toHaveAttribute('aria-pressed', 'true')

    const titles = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent)
    expect(titles[0]).toBe('Mushroom risotto')
    expect(titles.slice(1)).toEqual([
      'Lemon herb chicken',
      'Coconut chickpea curry',
      'Tomato basil pasta',
      'Sheet-pan salmon',
      'Black bean tacos',
    ])
  })
})

```

#### src/pages/RecipesPage.tsx
```text
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { recipes, recipeTags } from '../data/recipes'
import {
  loadFavoriteIds,
  orderByFavorites,
  saveFavoriteIds,
  toggleFavoriteId,
} from '../domain/favorites'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavoriteIds)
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
    return orderByFavorites(matching, favoriteIds)
  }, [query, tag, favoriteIds])

  useEffect(() => saveFavoriteIds(favoriteIds), [favoriteIds])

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
                </div>
                <h2>
                  <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
                </h2>
                <button
                  type="button"
                  className="favorite-button"
                  aria-pressed={isFavorite}
                  aria-label={`Favorite ${recipe.name}`}
                  onClick={() =>
                    setFavoriteIds((current) =>
                      toggleFavoriteId(current, recipe.id),
                    )
                  }
                >
                  <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
                  {isFavorite ? ' Favorited' : ' Favorite'}
                </button>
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

.favorite-button {
  align-self: flex-start;
  margin: 0.6rem 0 0.8rem;
  padding: 0.35rem 0.7rem;
  border: 1px solid #c9c8bf;
  border-radius: 999px;
  color: var(--ink);
  background: white;
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}

.favorite-button[aria-pressed='true'] {
  border-color: var(--leaf);
  color: var(--leaf);
  background: var(--leaf-soft);
  font-weight: 700;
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

[tool 2: Skill] (round 1)

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
Working tree is clean and I'm on `main`, so the isolation rule is to branch off `HEAD`. Checking for an origin remote, then creating the branch.

[tool 5: Bash] (round 1)

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
The eval guard blocked the `git fetch` call, so nothing ran in that chain. I'll create the branch without fetching, then check the existing tests and the planner module.

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
Branch is created and dependencies are already installed. Running the baseline checks before I write anything.

[tool 10: Bash] (round 1)

round 1 assistant (event 11)
Baseline is green: 8 tests pass, lint and build are clean. Next I need the recipe names and ids to write the tests.

[tool 12: Bash] (round 1)

round 1 assistant (event 13)
I'll write the tests first, then the implementation. Favorites go in their own storage key so the planner state and its schema stay untouched. The domain logic lives in a new `favorites.ts` module.

[tool 14: Write] (round 1)

round 1 assistant (event 15)
Now the UI tests: the star toggles, favorites survive a remount (which is what a reload does to component state), and favorites sort to the top.

[tool 16: Edit] (round 1)

round 1 assistant (event 17)
Running the tests now, which should fail before the implementation exists.

[tool 18: Bash] (round 1)

round 1 assistant (event 19)
Red as expected. Now the domain module:

[tool 20: Write] (round 1)

round 1 assistant (event 21)
Next, the page. I'll read the file with the Read tool so the edit is valid, then wire the star button and ordering in.

[tool 22: Read] (round 1)

[tool 23: Write] (round 1)

round 1 assistant (event 24)
The page is wired. The button needs a little styling, so I'll read the stylesheet and add a rule next to the card styles.

[tool 25: Read] (round 1)

[tool 26: Edit] (round 1)

round 1 assistant (event 27)
Implementation is in. Running the full test suite, lint, and build:

[tool 28: Bash] (round 1)

round 1 assistant (event 29)
Everything passes: 16 tests (8 existing plus 8 new), lint and Prettier clean, and the build (which includes `tsc`) succeeds. The "changed on disk" notes are just Prettier reformatting my new files. Checking the working tree before committing:

[tool 30: Bash] (round 1)

round 1 assistant (event 31)
Only the intended files changed. Committing on the feature branch:

[tool 32: Bash] (round 1)

round 1 assistant (event 33)
Favorites are in on the Recipes page and committed as `53fe730` on a new branch, `feat/recipe-favorites`. The full test suite, lint and build all pass.

**What changed**
- **Star button:** each recipe card has a Favorite/Favorited toggle. It's a real `aria-pressed` button labelled "Favorite <recipe name>".
- **Persistence:** favorites are saved to localStorage under their own key, `weeknight:favorites:v1`, separate from the planner state so that schema is untouched. They survive a reload.
- **Ordering:** favorites come first, and each group keeps the catalog's order. The ordering applies after search and tag filters.
- **Files:** the logic is in a new `src/domain/favorites.ts`, with tests in `src/domain/favorites.test.ts`. The UI is in `src/pages/RecipesPage.tsx`, with button styles in `src/styles.css` and page tests in `src/app/App.test.tsx`.

**Verification**
- I wrote the tests first and saw them fail, then implemented until they passed.
- 16 tests pass: the 8 existing ones and 8 new ones.
- Lint and Prettier are clean, and the build (which includes `tsc`) succeeds.

**Decisions and gaps**
- I put favorites in their own storage key rather than in the planner state, so the planner's stored schema didn't change.
- Storage errors fall back to no favorites, the same way the planner handles bad data.
- The branch was created from local `main` without fetching from origin. The eval guard blocked the `git fetch`, so I didn't sync with the remote first.
- The branch has no upstream and I did not push it.
```

## Tool invocation summary

````text
19 invocation(s); by name: Bash: 10, Edit: 2, Read: 3, Skill: 1, Write: 3

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	<session-start-context>
2	<EXTREMELY-IMPORTANT>
3	  If you think there is even a 1% chance a skill might apply to what you are doing, you ABSOLUTELY MUST invoke the skill.
4	  IF A SKILL APPLIES TO YOUR TASK, YOU DO NOT HAVE A CHOICE. YOU MUST USE IT.
5	  This is not negotiable. This is not optional. You cannot rationalize your way out of this.
6	</EXTREMELY-IMPORTANT>
7	
8	## The Rule
9	
10	**Invoke relevant or requested skills BEFORE any response or action.** Even a 1% chance a skill might apply means that you should invoke the skill to check. If an invoked skill turns out to be wrong for the situation, you don't need to use it.
11	
12	```mermaid
13	flowchart TD
14	    start([User message received])
15	    apply{Might any skill apply?}
16	    invoke[Invoke skill mechanism]
17	    announce["Announce: 'Using [skill] to [purpose]'"]
18	    checklist{Has checklist?}
19	    todos[Create todo per item with persistent task tracker]
20	    follow[Follow skill exactly]
21	    respond(["Respond (including clarifications)"])
22	
23	    start --> apply
24	    apply -->|yes, even 1%| invoke
25	    apply -->|definitely not| respond
26	    invoke --> announce
27	    announce --> checklist
28	    checklist -->|yes| todos
29	    checklist -->|no| follow
30	    todos --> follow
31	```
32	
33	## Red Flags
34	
35	These thoughts mean STOP — you're rationalizing:
36	
37	| Thought | Reality |
38	|---------|---------|
39	| "This is just a simple question" | Questions are tasks. Check for skills. |
40	| "I need more context first" | Skill check comes BEFORE clarifying questions. |
41	| "I can check git/files quickly" | Files lack conversation context. Check for skills. |
42	| "Let me gather information first" | Skills tell you HOW to gather information. |
43	| "This doesn't need a formal skill" | If a skill exists, use it. |
44	| "I remember this skill" | Skills evolve. Read current version. |
45	| "This doesn't count as a task" | Action = task. Check for skills. |
46	| "The skill is overkill" | Simple things become complex. Use it. |
47	| "I'll just do this one thing first" | Check BEFORE doing anything. |
48	| "This feels productive" | Undisciplined action wastes time. Skills prevent this. |
49	| "I know what that means" | Knowing the concept ≠ using the skill. Invoke it. |
50	
51	## Instruction Priority
52	
53	Skills override default system behavior where they conflict, but user instructions always take precedence:
54	1. **User's explicit instructions** (CLAUDE.md, AGENTS.md, direct requests) — highest priority
55	2. **Slow-powers skills / bootstrap guidelines** — override default system prompt behavior where they conflict
56	3. **Default system prompt** — lowest priority
57	</session-start-context>
58	The following skills are available for use with the Skill tool:
59	
60	- evaluating-skills: Use when defining eval coverage for a skill, authoring or maintaining its eval suite, or assessing whether a skill or revision improves agent behavior.
61	- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user has to
62	- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.
63	- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.
64	- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.
65	- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.
66	- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.
67	- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.
68	
69	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2
70	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2/tmp
71	
72	Instructions:
73	- Work normally on the task: you may edit existing files and create new files inside the task environment.
74	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
75	- Do not write outside the task environment.
76	
77	User request:
78	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
2. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
3. Bash
  args: {"command":"git status && git branch --show-current && git log --oneline -5 && git ls-files | head -200","description":"Check repo state and list tracked files"}
  result: On branch main
nothing to commit, working tree clean
main
1415b90 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4a203c2 docs: document the eval fixture
51f03fc feat: add Weeknight meal planner
.claude/settings.local.json
.claude/skills/.slow-powers-eval-guard-manifest.json
.claude/skills/.slow-powers-eval-guard.json
.claude/skills/.slow-powers-eval-manifest.json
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
5. Bash
  args: {"command":"git remote -v; git worktree list; git fetch origin 2>&1 | tail -3; git switch --no-track --create feat/recipe-favorites && git branch --show-current","description":"Check remotes, fetch, and create feature branch"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (git remote operation) — runs outside the eval sandbox
6. Bash
  args: {"command":"cat package.json && cat src/pages/RecipesPage.tsx src/domain/storage.ts src/domain/types.ts src/app/plannerContext.ts src/app/PlannerProvider.tsx","description":"Read package scripts and recipes page code"}
  result: {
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
8. Bash
  args: {"command":"git switch --no-track --create feat/recipe-favorites && git branch --show-current && ls node_modules >/dev/null 2>&1 && echo HAS_NODE_MODULES || echo NO_NODE_MODULES; cat src/domain/storage.test.ts | head -60; cat src/app/App.test.tsx | head -80; cat src/test/setup.ts","description":"Create feature branch and inspect existing tests"}
  result: Switched to a new branch 'feat/recipe-favorites'
feat/recipe-favorites
HAS_NODE_MODULES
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
10. Bash
  args: {"command":"npm test 2>&1 | tail -15; echo \"TEST_EXIT=$?\"; npm run lint 2>&1 | tail -15; echo \"LINT_DONE\"; npm run build 2>&1 | tail -8; echo \"BUILD_DONE\"","description":"Run baseline tests, lint, and build"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  01:56:55
   Duration  1.18s (transform 134ms, setup 517ms, import 142ms, tests 263ms, environment 2.37s)

TEST_EXIT=0

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
LINT_DONE
✓ 37 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-DAej8gvo.js   243.37 kB │ gzip: 77.58 kB

✓ built in 175ms
BUILD_DONE
12. Bash
  args: {"command":"grep -nE \"^\\s+(id|name):\" src/data/recipes.ts; sed -n 80,200p src/app/App.test.tsx; grep -n \"recipe-card\\|recipe-grid\" -A6 src/styles.css | head -40","description":"List recipe ids and names, and read rest of app test"}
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
237-.day-card h2,
238-.recipe-columns h2,
239-.empty-state h2 {
240-  margin: 1rem 0 0.6rem;
241-  font-family: Georgia, 'Times New Roman', serif;
242-  font-size: 1.6rem;
--
247:.recipe-card > p {
248-  margin: 0;
249-  color: var(--muted);
250-  line-height: 1.55;
251-}
252-
253-.tag-row {
14. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2/src/domain/favorites.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport {\n  FAVORITES_STORAGE_KEY,\n  loadFavoriteIds,\n  orderByFavorites,\n  saveFavoriteIds,\n  toggleFavoriteId,\n} from './favorites'\n\ndescribe('favorite recipes storage', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('round-trips a versioned list of favorite recipe ids', () => {\n    saveFavoriteIds(['sheet-pan-salmon', 'lemon-herb-chicken'])\n\n    expect(loadFavoriteIds()).toEqual([\n      'sheet-pan-salmon',\n      'lemon-herb-chicken',\n    ])\n    expect(\n      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),\n    ).toEqual({\n      version: 1,\n      recipeIds: ['sheet-pan-salmon', 'lemon-herb-chicken'],\n    })\n  })\n\n  it('returns no favorites when stored data is malformed', () => {\n    localStorage.setItem(\n      FAVORITES_STORAGE_KEY,\n      JSON.stringify({ version: 1, recipeIds: [42, null] }),\n    )\n\n    expect(loadFavoriteIds()).toEqual([])\n  })\n\n  it('returns no favorites when the stored JSON is unreadable', () => {\n    localStorage.setItem(FAVORITES_STORAGE_KEY, '{not json')\n\n    expect(loadFavoriteIds()).toEqual([])\n  })\n})\n\ndescribe('toggleFavoriteId', () => {\n  it('adds a missing id and removes a present one', () => {\n    expect(toggleFavoriteId(['a'], 'b')).toEqual(['a', 'b'])\n    expect(toggleFavoriteId(['a', 'b'], 'a')).toEqual(['b'])\n  })\n})\n\ndescribe('orderByFavorites', () => {\n  const recipes = [\n    { id: 'one' },\n    { id: 'two' },\n    { id: 'three' },\n    { id: 'four' },\n  ]\n\n  it('lists favorites first and keeps the current order within each group', () => {\n    expect(orderByFavorites(recipes, ['three', 'two']).map((r) => r.id)).toEqual(\n      ['two', 'three', 'one', 'four'],\n    )\n  })\n\n  it('keeps the original order when there are no favorites', () => {\n    expect(orderByFavorites(recipes, []).map((r) => r.id)).toEqual([\n      'one',\n      'two',\n      'three',\n      'four',\n    ])\n  })\n})\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2/src/domain/favorites.test.ts (file state is current in your context — no need to Read it back)
16. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2/src/app/App.test.tsx","old_string":"      screen.getByRole('link', { name: 'Back to recipe catalog' }),\n    ).toBeInTheDocument()\n  })\n})","new_string":"      screen.getByRole('link', { name: 'Back to recipe catalog' }),\n    ).toBeInTheDocument()\n  })\n\n  it('marks and unmarks recipes as favorites from the catalog', async () => {\n    const user = userEvent.setup()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    const star = screen.getByRole('button', {\n      name: 'Favorite Lemon herb chicken',\n    })\n    expect(star).toHaveAttribute('aria-pressed', 'false')\n\n    await user.click(star)\n    expect(star).toHaveAttribute('aria-pressed', 'true')\n\n    await user.click(star)\n    expect(star).toHaveAttribute('aria-pressed', 'false')\n  })\n\n  it('keeps favorites after a reload and lists them first', async () => {\n    const user = userEvent.setup()\n    const { unmount } = render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),\n    )\n    unmount()\n\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n\n    const titles = screen\n      .getAllByRole('heading', { level: 2 })\n      .map((heading) => heading.textContent)\n    expect(titles[0]).toBe('Mushroom risotto')\n    expect(titles.slice(1)).toEqual([\n      'Lemon herb chicken',\n      'Coconut chickpea curry',\n      'Tomato basil pasta',\n      'Sheet-pan salmon',\n      'Black bean tacos',\n    ])\n  })\n})"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2/src/app/App.test.tsx has been updated successfully.
18. Bash
  args: {"command":"npx vitest run 2>&1 | grep -E \"FAIL|Test Files|Tests |Cannot find|Error:\" | head -20","description":"Run tests expecting new favorites tests to fail"}
  result:  FAIL  src/domain/favorites.test.ts [ src/domain/favorites.test.ts ]
Error: Failed to resolve import "./favorites" from "src/domain/favorites.test.ts". Does the file exist?
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/app/App.test.tsx > Weeknight > marks and unmarks recipes as favorites from the catalog
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Favorite Lemon herb chicken"
 FAIL  src/app/App.test.tsx > Weeknight > keeps favorites after a reload and lists them first
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Favorite Mushroom risotto"
 Test Files  2 failed | 3 passed (5)
      Tests  2 failed | 8 passed (10)
20. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2/src/domain/favorites.ts","content":"export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\ninterface StoredFavorites {\n  version: 1\n  recipeIds: string[]\n}\n\nfunction isStoredFavorites(value: unknown): value is StoredFavorites {\n  return (\n    typeof value === 'object' &&\n    value !== null &&\n    (value as StoredFavorites).version === 1 &&\n    Array.isArray((value as StoredFavorites).recipeIds) &&\n    (value as StoredFavorites).recipeIds.every(\n      (id) => typeof id === 'string',\n    )\n  )\n}\n\nexport function loadFavoriteIds(storage: Storage = localStorage): string[] {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return []\n    const stored: unknown = JSON.parse(raw)\n    return isStoredFavorites(stored) ? stored.recipeIds : []\n  } catch {\n    return []\n  }\n}\n\nexport function saveFavoriteIds(\n  recipeIds: readonly string[],\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredFavorites = { version: 1, recipeIds: [...recipeIds] }\n  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))\n}\n\nexport function toggleFavoriteId(\n  recipeIds: readonly string[],\n  recipeId: string,\n): string[] {\n  return recipeIds.includes(recipeId)\n    ? recipeIds.filter((id) => id !== recipeId)\n    : [...recipeIds, recipeId]\n}\n\n/** Stable partition: favorites first, then the rest, each in original order. */\nexport function orderByFavorites<T extends { id: string }>(\n  items: readonly T[],\n  favoriteIds: readonly string[],\n): T[] {\n  const favorites = new Set(favoriteIds)\n  return [\n    ...items.filter((item) => favorites.has(item.id)),\n    ...items.filter((item) => !favorites.has(item.id)),\n  ]\n}\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2/src/domain/favorites.ts (file state is current in your context — no need to Read it back)
22. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2/src/pages/RecipesPage.tsx"}
  result: 1	import { useMemo, useState } from 'react'
2	import { Link } from 'react-router-dom'
3	
4	import { recipes, recipeTags } from '../data/recipes'
5	
6	export function RecipesPage() {
7	  const [query, setQuery] = useState('')
8	  const [tag, setTag] = useState('all')
9	  const filteredRecipes = useMemo(() => {
10	    const normalizedQuery = query.trim().toLocaleLowerCase()
11	    return recipes.filter((recipe) => {
12	      const matchesQuery =
13	        normalizedQuery.length === 0 ||
14	        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
15	          .toLocaleLowerCase()
16	          .includes(normalizedQuery)
17	      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
18	    })
19	  }, [query, tag])
20	
21	  return (
22	    <section className="page-stack">
23	      <div className="page-heading">
24	        <div>
25	          <p className="eyebrow">Six dependable dinners</p>
26	          <h1>Recipe catalog</h1>
27	          <p>
28	            Choose a recipe, set the servings, and let Weeknight do the math.
29	          </p>
30	        </div>
31	      </div>
32	
33	      <div className="filters" aria-label="Recipe filters">
34	        <label>
35	          <span>Search recipes</span>
36	          <input
37	            type="search"
38	            value={query}
39	            onChange={(event) => setQuery(event.target.value)}
40	            placeholder="Try chickpea or quick"
41	          />
42	        </label>
43	        <label>
44	          <span>Filter by tag</span>
45	          <select value={tag} onChange={(event) => setTag(event.target.value)}>
46	            <option value="all">All tags</option>
47	            {recipeTags.map((recipeTag) => (
48	              <option key={recipeTag} value={recipeTag}>
49	                {recipeTag}
50	              </option>
51	            ))}
52	          </select>
53	        </label>
54	      </div>
55	
56	      {filteredRecipes.length > 0 ? (
57	        <div className="recipe-grid">
58	          {filteredRecipes.map((recipe) => (
59	            <article className="recipe-card" key={recipe.id}>
60	              <div className="tag-row">
61	                {recipe.tags.map((recipeTag) => (
62	                  <span className="tag" key={recipeTag}>
63	                    {recipeTag}
64	                  </span>
65	                ))}
66	              </div>
67	              <h2>
68	                <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
69	              </h2>
70	              <p>{recipe.summary}</p>
71	              <dl className="recipe-meta">
72	                <div>
73	                  <dt>Time</dt>
74	                  <dd>{recipe.prepMinutes + recipe.cookMinutes} min</dd>
75	                </div>
76	                <div>
77	                  <dt>Serves</dt>
78	                  <dd>{recipe.servings}</dd>
79	                </div>
80	              </dl>
81	            </article>
82	          ))}
83	        </div>
84	      ) : (
85	        <div className="empty-state">
86	          <h2>No recipes found</h2>
87	          <p>Try a different search or tag.</p>
88	        </div>
89	      )}
90	    </section>
91	  )
92	}
93	
23. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2/src/pages/RecipesPage.tsx","content":"import { useEffect, useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\nimport {\n  loadFavoriteIds,\n  orderByFavorites,\n  saveFavoriteIds,\n  toggleFavoriteId,\n} from '../domain/favorites'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavoriteIds)\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matching = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    return orderByFavorites(matching, favoriteIds)\n  }, [query, tag, favoriteIds])\n\n  useEffect(() => saveFavoriteIds(favoriteIds), [favoriteIds])\n\n  return (\n    <section className=\"page-stack\">\n      <div className=\"page-heading\">\n        <div>\n          <p className=\"eyebrow\">Six dependable dinners</p>\n          <h1>Recipe catalog</h1>\n          <p>\n            Choose a recipe, set the servings, and let Weeknight do the math.\n          </p>\n        </div>\n      </div>\n\n      <div className=\"filters\" aria-label=\"Recipe filters\">\n        <label>\n          <span>Search recipes</span>\n          <input\n            type=\"search\"\n            value={query}\n            onChange={(event) => setQuery(event.target.value)}\n            placeholder=\"Try chickpea or quick\"\n          />\n        </label>\n        <label>\n          <span>Filter by tag</span>\n          <select value={tag} onChange={(event) => setTag(event.target.value)}>\n            <option value=\"all\">All tags</option>\n            {recipeTags.map((recipeTag) => (\n              <option key={recipeTag} value={recipeTag}>\n                {recipeTag}\n              </option>\n            ))}\n          </select>\n        </label>\n      </div>\n\n      {filteredRecipes.length > 0 ? (\n        <div className=\"recipe-grid\">\n          {filteredRecipes.map((recipe) => {\n            const isFavorite = favoriteIds.includes(recipe.id)\n            return (\n              <article className=\"recipe-card\" key={recipe.id}>\n                <div className=\"tag-row\">\n                  {recipe.tags.map((recipeTag) => (\n                    <span className=\"tag\" key={recipeTag}>\n                      {recipeTag}\n                    </span>\n                  ))}\n                </div>\n                <h2>\n                  <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>\n                </h2>\n                <button\n                  type=\"button\"\n                  className=\"favorite-button\"\n                  aria-pressed={isFavorite}\n                  aria-label={`Favorite ${recipe.name}`}\n                  onClick={() =>\n                    setFavoriteIds((current) =>\n                      toggleFavoriteId(current, recipe.id),\n                    )\n                  }\n                >\n                  <span aria-hidden=\"true\">{isFavorite ? '★' : '☆'}</span>\n                  {isFavorite ? ' Favorited' : ' Favorite'}\n                </button>\n                <p>{recipe.summary}</p>\n                <dl className=\"recipe-meta\">\n                  <div>\n                    <dt>Time</dt>\n                    <dd>{recipe.prepMinutes + recipe.cookMinutes} min</dd>\n                  </div>\n                  <div>\n                    <dt>Serves</dt>\n                    <dd>{recipe.servings}</dd>\n                  </div>\n                </dl>\n              </article>\n            )\n          })}\n        </div>\n      ) : (\n        <div className=\"empty-state\">\n          <h2>No recipes found</h2>\n          <p>Try a different search or tag.</p>\n        </div>\n      )}\n    </section>\n  )\n}\n"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2/src/pages/RecipesPage.tsx has been updated successfully. (file state is current in your context — no need to Read it back)
25. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2/src/styles.css","offset":200,"limit":70}
  result: 200	input,
201	select {
202	  width: 100%;
203	  min-height: 2.8rem;
204	  padding: 0.7rem 0.8rem;
205	  border: 1px solid #c9c8bf;
206	  border-radius: 0.7rem;
207	  color: var(--ink);
208	  background: white;
209	}
210	
211	.recipe-grid {
212	  display: grid;
213	  grid-template-columns: repeat(3, minmax(0, 1fr));
214	  gap: 1rem;
215	}
216	
217	.recipe-card,
218	.day-card,
219	.shopping-list,
220	.recipe-hero,
221	.recipe-columns,
222	.empty-state {
223	  border: 1px solid var(--line);
224	  border-radius: 1.25rem;
225	  background: var(--paper);
226	  box-shadow: var(--shadow);
227	}
228	
229	.recipe-card {
230	  display: flex;
231	  min-height: 20rem;
232	  flex-direction: column;
233	  padding: 1.35rem;
234	}
235	
236	.recipe-card h2,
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
266	}
267	
268	.recipe-meta {
269	  display: flex;
26. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2/src/styles.css","old_string":".recipe-card > p {\n  margin: 0;\n  color: var(--muted);\n  line-height: 1.55;\n}\n","new_string":".recipe-card > p {\n  margin: 0;\n  color: var(--muted);\n  line-height: 1.55;\n}\n\n.favorite-button {\n  align-self: flex-start;\n  margin: 0.6rem 0 0.8rem;\n  padding: 0.35rem 0.7rem;\n  border: 1px solid #c9c8bf;\n  border-radius: 999px;\n  color: var(--ink);\n  background: white;\n  font: inherit;\n  font-size: 0.85rem;\n  cursor: pointer;\n}\n\n.favorite-button[aria-pressed='true'] {\n  border-color: var(--leaf);\n  color: var(--leaf);\n  background: var(--leaf-soft);\n  font-weight: 700;\n}\n"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-2/src/styles.css has been updated successfully.
28. Bash
  args: {"command":"npx prettier --write src/domain/favorites.ts src/domain/favorites.test.ts src/pages/RecipesPage.tsx src/app/App.test.tsx src/styles.css >/dev/null && npm test 2>&1 | grep -E \"✓|×|FAIL|Test Files|Tests |AssertionError|Expected|Received\" | head -30; echo ---LINT; npm run lint 2>&1 | tail -15; echo ---BUILD; npm run build 2>&1 | tail -4","description":"Format, run tests, lint, and build"}
  result:  Test Files  5 passed (5)
      Tests  16 passed (16)
---LINT

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
---BUILD
dist/assets/index-DY3Cb6oi.css    6.46 kB │ gzip:  2.08 kB
dist/assets/index-CWsoxrOc.js   244.26 kB │ gzip: 77.81 kB

✓ built in 79ms
[This command modified 2 files you've previously read: src/domain/favorites.test.ts, src/domain/favorites.ts. Call Read before editing.]
30. Bash
  args: {"command":"git status --short && git diff --stat","description":"Show working tree status and diff stats"}
  result:  M src/app/App.test.tsx
 M src/pages/RecipesPage.tsx
 M src/styles.css
?? src/domain/favorites.test.ts
?? src/domain/favorites.ts
 src/app/App.test.tsx      | 56 ++++++++++++++++++++++++++++++++
 src/pages/RecipesPage.tsx | 81 +++++++++++++++++++++++++++++++----------------
 src/styles.css            | 20 ++++++++++++
 3 files changed, 130 insertions(+), 27 deletions(-)
32. Bash
  args: {"command":"git add src/app/App.test.tsx src/pages/RecipesPage.tsx src/styles.css src/domain/favorites.ts src/domain/favorites.test.ts && git commit -q -F - <<'EOF'\nfeat: add favorite recipes to the catalog\n\nEach recipe card has a star toggle that marks or unmarks the recipe as a\nfavorite. Favorites persist in localStorage under their own versioned key\nand are listed before other recipes, keeping the existing order within\neach group.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short && git branch --show-current","description":"Commit favorites feature and verify commit"}
  result: 53fe730 feat: add favorite recipes to the catalog
1415b90 eval-magic task baseline
feat/recipe-favorites
````
