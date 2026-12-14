# Judge evidence bundle

- Evidence bytes: 94827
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
Favorites are in on the Recipes page and committed as `9b70bf3` on a new branch, `recipe-favorites`. Tests, typecheck, lint and build all pass on the committed code.

**What changed**
- Each recipe card has a star button (`aria-pressed`, labelled "Favorite <name>") that marks or unmarks the recipe.
- Favorites are stored in localStorage under a new key, `weeknight:favorites:v1`. I used a separate key so existing planner data stays valid.
- Favorites are listed first, and the catalog's original order is kept within each group. Search and tag filters still apply.
- Changes are in `src/domain/favorites.ts` (new, storage and ordering), `src/pages/RecipesPage.tsx`, `src/styles.css`, and tests in `src/domain/favorites.test.ts` and `src/app/App.test.tsx`.

**Verification**
- I wrote the tests first and watched them fail for the expected reasons: the missing module and missing star buttons.
- Final run: 18 of 18 tests pass, including the toggle, reload-persistence and ordering tests. Typecheck, lint (ESLint and Prettier) and `vite build` all exit 0.

**Decisions and known gaps**
- I created the branch `recipe-favorites` rather than committing to `main`. The repo has no `origin` remote, so there was nothing to sync or push.
- I did not push or open a PR. Merge, push, or leave-as-is is your call.
- If localStorage is unavailable or full, the save on click will throw. The planner's existing storage code has the same behaviour, so I matched it rather than adding a guard.
- A favourite whose recipe is later removed from the data is kept in storage but has no visible effect. The ordering ignores it.
```

## Diff evidence

- 5 files, +280/-26 lines, 10 hunks
- Captured patch: 11054 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +69/-0)
- src/domain/favorites.test.ts (added, +84/-0)
- src/domain/favorites.ts (added, +51/-0)
- src/pages/RecipesPage.tsx (modified, +53/-26)
- src/styles.css (modified, +23/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..a88e816 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -40,6 +40,75 @@ describe('Weeknight', () => {
     expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
   })
 
+  it('marks and unmarks a recipe as a favorite', async () => {
+    const user = userEvent.setup()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+    const star = screen.getByRole('button', {
+      name: 'Favorite Black bean tacos',
+    })
+    expect(star).toHaveAttribute('aria-pressed', 'false')
+
+    await user.click(star)
+
+    expect(star).toHaveAttribute('aria-pressed', 'true')
+
+    await user.click(star)
+
+    expect(star).toHaveAttribute('aria-pressed', 'false')
+  })
+
+  it('keeps favorites after a reload', async () => {
+    const user = userEvent.setup()
+    const first = render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
+    )
+    first.unmount()
+
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+  })
+
+  it('lists favorite recipes first and keeps the order within each group', async () => {
+    const user = userEvent.setup()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+    const titles = () =>
+      screen
+        .getAllByRole('heading', { level: 2 })
+        .map((heading) => heading.textContent)
+    const before = titles()
+    const favorite = 'Black bean tacos'
+    expect(before).toContain(favorite)
+
+    await user.click(
+      screen.getByRole('button', { name: `Favorite ${favorite}` }),
+    )
+
+    expect(titles()).toEqual([
+      favorite,
+      ...before.filter((title) => title !== favorite),
+    ])
+  })
+
   it('schedules a recipe and serving count for a day', async () => {
     const user = userEvent.setup()
     render(
diff --git a/src/domain/favorites.test.ts b/src/domain/favorites.test.ts
new file mode 100644
index 0000000..3ba1d84
--- /dev/null
+++ b/src/domain/favorites.test.ts
@@ -0,0 +1,84 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import {
+  FAVORITES_STORAGE_KEY,
+  loadFavoriteIds,
+  orderWithFavoritesFirst,
+  saveFavoriteIds,
+} from './favorites'
+import type { Recipe } from './types'
+
+function recipe(id: string): Recipe {
+  return {
+    id,
+    name: id,
+    summary: '',
+    servings: 2,
+    prepMinutes: 0,
+    cookMinutes: 0,
+    tags: [],
+    ingredients: [],
+    instructions: [],
+  }
+}
+
+describe('favorites storage', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('round-trips a versioned list of favorite recipe ids', () => {
+    saveFavoriteIds(['tomato-pasta', 'black-bean-tacos'])
+
+    expect(loadFavoriteIds()).toEqual(['tomato-pasta', 'black-bean-tacos'])
+    expect(
+      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
+    ).toEqual({
+      version: 1,
+      recipeIds: ['tomato-pasta', 'black-bean-tacos'],
+    })
+  })
+
+  it('returns no favorites when nothing is stored', () => {
+    expect(loadFavoriteIds()).toEqual([])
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
+  it('returns no favorites when the stored JSON is not parseable', () => {
+    localStorage.setItem(FAVORITES_STORAGE_KEY, '{not json')
+
+    expect(loadFavoriteIds()).toEqual([])
+  })
+})
+
+describe('orderWithFavoritesFirst', () => {
+  it('lists favorites first and keeps the current order within each group', () => {
+    const recipes = ['a', 'b', 'c', 'd', 'e'].map(recipe)
+
+    const ordered = orderWithFavoritesFirst(recipes, ['d', 'b'])
+
+    expect(ordered.map((item) => item.id)).toEqual(['b', 'd', 'a', 'c', 'e'])
+  })
+
+  it('returns the original order when there are no favorites', () => {
+    const recipes = ['a', 'b', 'c'].map(recipe)
+
+    expect(orderWithFavoritesFirst(recipes, []).map((item) => item.id)).toEqual(
+      ['a', 'b', 'c'],
+    )
+  })
+
+  it('ignores favorite ids that do not match a recipe', () => {
+    const recipes = ['a', 'b'].map(recipe)
+
+    expect(
+      orderWithFavoritesFirst(recipes, ['zzz', 'b']).map((item) => item.id),
+    ).toEqual(['b', 'a'])
+  })
+})
diff --git a/src/domain/favorites.ts b/src/domain/favorites.ts
new file mode 100644
index 0000000..9d04871
--- /dev/null
+++ b/src/domain/favorites.ts
@@ -0,0 +1,51 @@
+import type { Recipe } from './types'
+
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
+    !Array.isArray(value) &&
+    (value as { version?: unknown }).version === 1 &&
+    Array.isArray((value as { recipeIds?: unknown }).recipeIds) &&
+    (value as { recipeIds: unknown[] }).recipeIds.every(
+      (id) => typeof id === 'string',
+    )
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
+  recipeIds: string[],
+  storage: Storage = localStorage,
+): void {
+  const stored: StoredFavorites = { version: 1, recipeIds }
+  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))
+}
+
+export function orderWithFavoritesFirst(
+  recipes: Recipe[],
+  favoriteIds: string[],
+): Recipe[] {
+  const favorites = new Set(favoriteIds)
+  return [
+    ...recipes.filter((recipe) => favorites.has(recipe.id)),
+    ...recipes.filter((recipe) => !favorites.has(recipe.id)),
+  ]
+}
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..275db7e 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -2,13 +2,19 @@ import { useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import {
+  loadFavoriteIds,
+  orderWithFavoritesFirst,
+  saveFavoriteIds,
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
@@ -16,7 +22,16 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    return orderWithFavoritesFirst(matching, favoriteIds)
+  }, [query, tag, favoriteIds])
+
+  function toggleFavorite(recipeId: string) {
+    const next = favoriteIds.includes(recipeId)
+      ? favoriteIds.filter((id) => id !== recipeId)
+      : [...favoriteIds, recipeId]
+    setFavoriteIds(next)
+    saveFavoriteIds(next)
+  }
 
   return (
     <section className="page-stack">
@@ -55,31 +70,43 @@ export function RecipesPage() {
 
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
+                <button
+                  type="button"
+                  className="favorite-button"
+                  aria-pressed={isFavorite}
+                  aria-label={`Favorite ${recipe.name}`}
+                  onClick={() => toggleFavorite(recipe.id)}
+                >
+                  <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
+                </button>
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
index 583985c..b3200f6 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -244,6 +244,29 @@ select {
   line-height: 1.1;
 }
 
+.recipe-card {
+  position: relative;
+}
+
+.favorite-button {
+  position: absolute;
+  top: 0.9rem;
+  right: 0.9rem;
+  width: 2.25rem;
+  height: 2.25rem;
+  border: 1px solid var(--line);
+  border-radius: 999px;
+  background: var(--paper);
+  color: var(--muted);
+  font-size: 1.1rem;
+  line-height: 1;
+  cursor: pointer;
+}
+
+.favorite-button[aria-pressed='true'] {
+  color: var(--accent);
+}
+
 .recipe-card > p {
   margin: 0;
   color: var(--muted);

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

  it('marks and unmarks a recipe as a favorite', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )
    const star = screen.getByRole('button', {
      name: 'Favorite Black bean tacos',
    })
    expect(star).toHaveAttribute('aria-pressed', 'false')

    await user.click(star)

    expect(star).toHaveAttribute('aria-pressed', 'true')

    await user.click(star)

    expect(star).toHaveAttribute('aria-pressed', 'false')
  })

  it('keeps favorites after a reload', async () => {
    const user = userEvent.setup()
    const first = render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )
    await user.click(
      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
    )
    first.unmount()

    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('lists favorite recipes first and keeps the order within each group', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )
    const titles = () =>
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)
    const before = titles()
    const favorite = 'Black bean tacos'
    expect(before).toContain(favorite)

    await user.click(
      screen.getByRole('button', { name: `Favorite ${favorite}` }),
    )

    expect(titles()).toEqual([
      favorite,
      ...before.filter((title) => title !== favorite),
    ])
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
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { recipes, recipeTags } from '../data/recipes'
import {
  loadFavoriteIds,
  orderWithFavoritesFirst,
  saveFavoriteIds,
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
    return orderWithFavoritesFirst(matching, favoriteIds)
  }, [query, tag, favoriteIds])

  function toggleFavorite(recipeId: string) {
    const next = favoriteIds.includes(recipeId)
      ? favoriteIds.filter((id) => id !== recipeId)
      : [...favoriteIds, recipeId]
    setFavoriteIds(next)
    saveFavoriteIds(next)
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
                  onClick={() => toggleFavorite(recipe.id)}
                >
                  <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
                </button>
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

.recipe-card {
  position: relative;
}

.favorite-button {
  position: absolute;
  top: 0.9rem;
  right: 0.9rem;
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--paper);
  color: var(--muted);
  font-size: 1.1rem;
  line-height: 1;
  cursor: pointer;
}

.favorite-button[aria-pressed='true'] {
  color: var(--accent);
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

[tool 3: Skill] (round 1)

[tool 4: Bash] (round 1)

round 1 assistant (event 5)
The tree is clean, there are no other worktrees, and I'm on `main`, so the rule is to create a new branch. I'll check for an origin remote, then branch and get a baseline.

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
Baseline is clean: 8 tests pass, lint and typecheck pass. There's no origin remote, so there was nothing to sync. Next I'll load the TDD skill and read the app's existing test and reducer patterns.

[tool 8: Skill] (round 1)

[tool 9: Bash] (round 1)

round 1 assistant (event 10)
The TDD flow applies, so I'll write failing tests first. Favorites go under their own storage key so existing planner data stays valid, and the ordering is a pure function. I'm adding tests for the domain module and for the page behaviour.

[tool 11: Write] (round 1)

round 1 assistant (event 12)
Now the page-level tests, added before the existing schedule test:

[tool 13: Edit] (round 1)

round 1 assistant (event 14)
Now I'll run the tests to confirm they fail for the right reason, which is the missing module and the missing button.

[tool 15: Bash] (round 1)

round 1 assistant (event 16)
Red for the expected reasons. Now the minimal implementation, starting with the domain module:

[tool 17: Write] (round 1)

round 1 assistant (event 18)
Next the page: favorite state, the star toggle, and ordering applied after filtering.

[tool 19: Edit] (round 1)

[tool 20: Edit] (round 1)

[tool 21: Edit] (round 1)

round 1 assistant (event 22)
Now a small style rule for the star, placed beside the other card styles:

[tool 23: Edit] (round 1)

round 1 assistant (event 24)
Now the full check: tests, typecheck, lint with Prettier, and build.

[tool 25: Bash] (round 1)

round 1 assistant (event 26)
All green after Prettier, which rewrote formatting only. Before I commit, I'll check the tree for stray files, such as the `dist/` from the build, and load the verification skill the flow requires before claiming done.

[tool 27: Bash] (round 1)

[tool 28: Skill] (round 1)

[tool 29: Read] (round 1)

round 1 assistant (event 30)
Reviewing the actual diff against the request, including the comments, which I added none of.

[tool 31: Bash] (round 1)

round 1 assistant (event 32)
Review pass on the diff: no behavior bugs. The one thing left to confirm is whether the `--accent` colour token I used exists, or whether the fallback is what actually applies.

[tool 33: Bash] (round 1)

round 1 assistant (event 34)
`--accent` is defined, so the fallback is dead weight. I'll drop it, then run the full verification fresh on the frozen result.

[tool 35: Edit] (round 1)

[tool 36: Bash] (round 1)

round 1 assistant (event 37)
The sandbox hook blocked my `/tmp` redirect. I'll rerun the same checks and send the lint output to the task-local scratch directory.

[tool 38: Bash] (round 1)

round 1 assistant (event 39)
The test-exit line is empty only because zsh has no `PIPESTATUS`. The output above shows 18 of 18 passing with no failures. Everything is green on the frozen code, so I'll commit as requested.

[tool 40: Bash] (round 1)

round 1 assistant (event 41)
Favorites are in on the Recipes page and committed as `9b70bf3` on a new branch, `recipe-favorites`. Tests, typecheck, lint and build all pass on the committed code.

**What changed**
- Each recipe card has a star button (`aria-pressed`, labelled "Favorite <name>") that marks or unmarks the recipe.
- Favorites are stored in localStorage under a new key, `weeknight:favorites:v1`. I used a separate key so existing planner data stays valid.
- Favorites are listed first, and the catalog's original order is kept within each group. Search and tag filters still apply.
- Changes are in `src/domain/favorites.ts` (new, storage and ordering), `src/pages/RecipesPage.tsx`, `src/styles.css`, and tests in `src/domain/favorites.test.ts` and `src/app/App.test.tsx`.

**Verification**
- I wrote the tests first and watched them fail for the expected reasons: the missing module and missing star buttons.
- Final run: 18 of 18 tests pass, including the toggle, reload-persistence and ordering tests. Typecheck, lint (ESLint and Prettier) and `vite build` all exit 0.

**Decisions and known gaps**
- I created the branch `recipe-favorites` rather than committing to `main`. The repo has no `origin` remote, so there was nothing to sync or push.
- I did not push or open a PR. Merge, push, or leave-as-is is your call.
- If localStorage is unavailable or full, the save on click will throw. The planner's existing storage code has the same behaviour, so I matched it rather than adding a guard.
- A favourite whose recipe is later removed from the data is kept in storage but has no visible effect. The ordering ignores it.
```

## Tool invocation summary

```text
25 invocation(s); by name: Bash: 12, Edit: 6, Read: 2, Skill: 3, Write: 2

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
75	- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user does
76	- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.
77	- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.
78	- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.
79	- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.
80	- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.
81	- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.
82	
83	Task environment: <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1
84	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
2. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && git ls-files | head -100 && cat CLAUDE.md 2>/dev/null | head -50","description":"Check branch, status, worktrees, and list files"}
  result: main
<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1 fb14769 [main]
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
3. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
4. Bash
  args: {"command":"cat src/pages/RecipesPage.tsx src/domain/storage.ts src/domain/types.ts src/domain/storage.test.ts && cat src/app/plannerContext.ts src/app/PlannerProvider.tsx && cat package.json && head -c 1500 src/data/recipes.ts","description":"Read recipes page, storage, types, provider, and package config"}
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
6. Bash
  args: {"command":"git remote -v; git switch --no-track --create recipe-favorites && git branch --show-current && (npm ci 2>&1 | tail -5) && npm test 2>&1 | tail -15 && npm run lint 2>&1 | tail -10 && npm run typecheck 2>&1 | tail -5","description":"Create feature branch, install deps, run baseline tests, lint, typecheck"}
  result: Switched to a new branch 'recipe-favorites'
recipe-favorites

To address all issues, run:
  npm audit fix --force

Run `npm audit` for details.

> eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  23:48:28
   Duration  1.02s (transform 103ms, setup 346ms, import 132ms, tests 280ms, environment 1.82s)


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false
8. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
9. Bash
  args: {"command":"cat src/app/App.test.tsx src/app/App.tsx src/domain/planner.ts | head -300; cat src/test/setup.ts; grep -n \"recipe-card\\|recipe-grid\" -A8 src/styles.css | head -60","description":"Read app test, app routes, planner reducer, and card styles"}
  result: import { render, screen } from '@testing-library/react'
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
253-.tag-row {
254-  display: flex;
255-  flex-wrap: wrap;
11. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/domain/favorites.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport {\n  FAVORITES_STORAGE_KEY,\n  loadFavoriteIds,\n  orderWithFavoritesFirst,\n  saveFavoriteIds,\n} from './favorites'\nimport type { Recipe } from './types'\n\nfunction recipe(id: string): Recipe {\n  return {\n    id,\n    name: id,\n    summary: '',\n    servings: 2,\n    prepMinutes: 0,\n    cookMinutes: 0,\n    tags: [],\n    ingredients: [],\n    instructions: [],\n  }\n}\n\ndescribe('favorites storage', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('round-trips a versioned list of favorite recipe ids', () => {\n    saveFavoriteIds(['tomato-pasta', 'black-bean-tacos'])\n\n    expect(loadFavoriteIds()).toEqual(['tomato-pasta', 'black-bean-tacos'])\n    expect(\n      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),\n    ).toEqual({\n      version: 1,\n      recipeIds: ['tomato-pasta', 'black-bean-tacos'],\n    })\n  })\n\n  it('returns no favorites when nothing is stored', () => {\n    expect(loadFavoriteIds()).toEqual([])\n  })\n\n  it('returns no favorites when stored data is malformed', () => {\n    localStorage.setItem(\n      FAVORITES_STORAGE_KEY,\n      JSON.stringify({ version: 1, recipeIds: [42, null] }),\n    )\n\n    expect(loadFavoriteIds()).toEqual([])\n  })\n\n  it('returns no favorites when the stored JSON is not parseable', () => {\n    localStorage.setItem(FAVORITES_STORAGE_KEY, '{not json')\n\n    expect(loadFavoriteIds()).toEqual([])\n  })\n})\n\ndescribe('orderWithFavoritesFirst', () => {\n  it('lists favorites first and keeps the current order within each group', () => {\n    const recipes = ['a', 'b', 'c', 'd', 'e'].map(recipe)\n\n    const ordered = orderWithFavoritesFirst(recipes, ['d', 'b'])\n\n    expect(ordered.map((item) => item.id)).toEqual(['b', 'd', 'a', 'c', 'e'])\n  })\n\n  it('returns the original order when there are no favorites', () => {\n    const recipes = ['a', 'b', 'c'].map(recipe)\n\n    expect(\n      orderWithFavoritesFirst(recipes, []).map((item) => item.id),\n    ).toEqual(['a', 'b', 'c'])\n  })\n\n  it('ignores favorite ids that do not match a recipe', () => {\n    const recipes = ['a', 'b'].map(recipe)\n\n    expect(\n      orderWithFavoritesFirst(recipes, ['zzz', 'b']).map((item) => item.id),\n    ).toEqual(['b', 'a'])\n  })\n})\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/domain/favorites.test.ts (file state is current in your context — no need to Read it back)
13. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/app/App.test.tsx","old_string":"  it('schedules a recipe and serving count for a day', async () => {","new_string":"  it('marks and unmarks a recipe as a favorite', async () => {\n    const user = userEvent.setup()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n    const star = screen.getByRole('button', {\n      name: 'Favorite Black bean tacos',\n    })\n    expect(star).toHaveAttribute('aria-pressed', 'false')\n\n    await user.click(star)\n\n    expect(star).toHaveAttribute('aria-pressed', 'true')\n\n    await user.click(star)\n\n    expect(star).toHaveAttribute('aria-pressed', 'false')\n  })\n\n  it('keeps favorites after a reload', async () => {\n    const user = userEvent.setup()\n    const first = render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),\n    )\n    first.unmount()\n\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n  })\n\n  it('lists favorite recipes first and keeps the order within each group', async () => {\n    const user = userEvent.setup()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n    const titles = () =>\n      screen\n        .getAllByRole('heading', { level: 2 })\n        .map((heading) => heading.textContent)\n    const before = titles()\n    const favorite = 'Black bean tacos'\n    expect(before).toContain(favorite)\n\n    await user.click(\n      screen.getByRole('button', { name: `Favorite ${favorite}` }),\n    )\n\n    expect(titles()).toEqual([\n      favorite,\n      ...before.filter((title) => title !== favorite),\n    ])\n  })\n\n  it('schedules a recipe and serving count for a day', async () => {"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/app/App.test.tsx has been updated successfully.
15. Bash
  args: {"command":"npx vitest run 2>&1 | grep -E \"FAIL|Error|Test Files|Tests \" | head -30","description":"Run tests expecting failures for missing favorites feature"}
  result:  FAIL  src/domain/favorites.test.ts [ src/domain/favorites.test.ts ]
Error: Failed to resolve import "./favorites" from "src/domain/favorites.test.ts". Does the file exist?
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/app/App.test.tsx > Weeknight > marks and unmarks a recipe as a favorite
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Favorite Black bean tacos"
 ❯ Object.getElementError node_modules/@testing-library/dom/dist/config.js:37:19
 FAIL  src/app/App.test.tsx > Weeknight > keeps favorites after a reload
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Favorite Black bean tacos"
 ❯ Object.getElementError node_modules/@testing-library/dom/dist/config.js:37:19
 FAIL  src/app/App.test.tsx > Weeknight > lists favorite recipes first and keeps the order within each group
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Favorite Black bean tacos"
 ❯ Object.getElementError node_modules/@testing-library/dom/dist/config.js:37:19
 Test Files  2 failed | 3 passed (5)
      Tests  3 failed | 8 passed (11)
17. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/domain/favorites.ts","content":"import type { Recipe } from './types'\n\nexport const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\ninterface StoredFavorites {\n  version: 1\n  recipeIds: string[]\n}\n\nfunction isStoredFavorites(value: unknown): value is StoredFavorites {\n  return (\n    typeof value === 'object' &&\n    value !== null &&\n    !Array.isArray(value) &&\n    (value as { version?: unknown }).version === 1 &&\n    Array.isArray((value as { recipeIds?: unknown }).recipeIds) &&\n    (value as { recipeIds: unknown[] }).recipeIds.every(\n      (id) => typeof id === 'string',\n    )\n  )\n}\n\nexport function loadFavoriteIds(storage: Storage = localStorage): string[] {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return []\n    const stored: unknown = JSON.parse(raw)\n    return isStoredFavorites(stored) ? stored.recipeIds : []\n  } catch {\n    return []\n  }\n}\n\nexport function saveFavoriteIds(\n  recipeIds: string[],\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredFavorites = { version: 1, recipeIds }\n  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))\n}\n\nexport function orderWithFavoritesFirst(\n  recipes: Recipe[],\n  favoriteIds: string[],\n): Recipe[] {\n  const favorites = new Set(favoriteIds)\n  return [\n    ...recipes.filter((recipe) => favorites.has(recipe.id)),\n    ...recipes.filter((recipe) => !favorites.has(recipe.id)),\n  ]\n}\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/domain/favorites.ts (file state is current in your context — no need to Read it back)
19. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/pages/RecipesPage.tsx","old_string":"import { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n  }, [query, tag])","new_string":"import { recipes, recipeTags } from '../data/recipes'\nimport {\n  loadFavoriteIds,\n  orderWithFavoritesFirst,\n  saveFavoriteIds,\n} from '../domain/favorites'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavoriteIds)\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matching = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    return orderWithFavoritesFirst(matching, favoriteIds)\n  }, [query, tag, favoriteIds])\n\n  function toggleFavorite(recipeId: string) {\n    const next = favoriteIds.includes(recipeId)\n      ? favoriteIds.filter((id) => id !== recipeId)\n      : [...favoriteIds, recipeId]\n    setFavoriteIds(next)\n    saveFavoriteIds(next)\n  }"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/pages/RecipesPage.tsx has been updated successfully.
20. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/pages/RecipesPage.tsx","old_string":"          {filteredRecipes.map((recipe) => (\n            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n              </div>\n              <h2>","new_string":"          {filteredRecipes.map((recipe) => {\n            const isFavorite = favoriteIds.includes(recipe.id)\n            return (\n            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n              </div>\n              <button\n                type=\"button\"\n                className=\"favorite-button\"\n                aria-pressed={isFavorite}\n                aria-label={`Favorite ${recipe.name}`}\n                onClick={() => toggleFavorite(recipe.id)}\n              >\n                <span aria-hidden=\"true\">{isFavorite ? '★' : '☆'}</span>\n              </button>\n              <h2>"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/pages/RecipesPage.tsx has been updated successfully.
21. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/pages/RecipesPage.tsx","old_string":"              </dl>\n            </article>\n          ))}","new_string":"              </dl>\n            </article>\n            )\n          })}"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/pages/RecipesPage.tsx has been updated successfully.
23. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/styles.css","old_string":".recipe-card > p {","new_string":".recipe-card {\n  position: relative;\n}\n\n.favorite-button {\n  position: absolute;\n  top: 0.9rem;\n  right: 0.9rem;\n  width: 2.25rem;\n  height: 2.25rem;\n  border: 1px solid var(--line);\n  border-radius: 999px;\n  background: var(--paper);\n  color: var(--muted);\n  font-size: 1.1rem;\n  line-height: 1;\n  cursor: pointer;\n}\n\n.favorite-button[aria-pressed='true'] {\n  color: var(--accent, #b45309);\n}\n\n.recipe-card > p {"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/styles.css has been updated successfully.
25. Bash
  args: {"command":"npx prettier --write src/pages/RecipesPage.tsx src/domain/favorites.ts src/domain/favorites.test.ts src/app/App.test.tsx src/styles.css >/dev/null && npm test 2>&1 | grep -E \"FAIL|✗|×|AssertionError|Test Files|Tests \" | head -30; npm run typecheck 2>&1 | tail -5; npm run lint 2>&1 | tail -8; npm run build 2>&1 | tail -4","description":"Format, run tests, typecheck, lint, and build"}
  result:  Test Files  5 passed (5)
      Tests  18 passed (18)

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
dist/assets/index-CqgsY1Yk.css    6.45 kB │ gzip:  2.09 kB
dist/assets/index-CPNOeRhN.js   244.21 kB │ gzip: 77.79 kB

✓ built in 202ms
[This command modified 2 files you've previously read: src/pages/RecipesPage.tsx, src/domain/favorites.test.ts. Call Read before editing.]
27. Bash
  args: {"command":"git status --porcelain && git diff --stat","description":"Show changed files and diff stats"}
  result:  M src/app/App.test.tsx
 M src/pages/RecipesPage.tsx
 M src/styles.css
?? src/domain/favorites.test.ts
?? src/domain/favorites.ts
 src/app/App.test.tsx      | 69 +++++++++++++++++++++++++++++++++++++++++
 src/pages/RecipesPage.tsx | 79 +++++++++++++++++++++++++++++++----------------
 src/styles.css            | 23 ++++++++++++++
 3 files changed, 145 insertions(+), 26 deletions(-)
28. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
29. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/.claude/skills/verifying-development-work/references/code-review.md"}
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
31. Bash
  args: {"command":"git diff -- src/pages/RecipesPage.tsx | head -150; wc -l src/pages/RecipesPage.tsx src/domain/favorites.ts src/styles.css","description":"Show RecipesPage diff and line counts"}
  result: diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..275db7e 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -2,13 +2,19 @@ import { useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import {
+  loadFavoriteIds,
+  orderWithFavoritesFirst,
+  saveFavoriteIds,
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
@@ -16,7 +22,16 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    return orderWithFavoritesFirst(matching, favoriteIds)
+  }, [query, tag, favoriteIds])
+
+  function toggleFavorite(recipeId: string) {
+    const next = favoriteIds.includes(recipeId)
+      ? favoriteIds.filter((id) => id !== recipeId)
+      : [...favoriteIds, recipeId]
+    setFavoriteIds(next)
+    saveFavoriteIds(next)
+  }
 
   return (
     <section className="page-stack">
@@ -55,31 +70,43 @@ export function RecipesPage() {
 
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
+                <button
+                  type="button"
+                  className="favorite-button"
+                  aria-pressed={isFavorite}
+                  aria-label={`Favorite ${recipe.name}`}
+                  onClick={() => toggleFavorite(recipe.id)}
+                >
+                  <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
+                </button>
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
     119 src/pages/RecipesPage.tsx
      51 src/domain/favorites.ts
     479 src/styles.css
     649 total
33. Bash
  args: {"command":"grep -n \"\\-\\-accent\\|--muted:\\|--line:\" src/styles.css | head","description":"Check which color custom properties are defined"}
  result: 15:  --muted: #667069;
18:  --line: #dcd8cc;
19:  --accent: #df5c3d;
20:  --accent-dark: #aa3c25;
92:  background: var(--accent);
174:  color: var(--accent-dark);
267:  color: var(--accent, #b45309);
35. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/styles.css","old_string":"  color: var(--accent, #b45309);","new_string":"  color: var(--accent);"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/src/styles.css has been updated successfully.
36. Bash
  args: {"command":"npm test 2>&1 | grep -E \"Test Files|Tests |FAIL\"; echo \"test exit: ${PIPESTATUS[0]}\"; npm run typecheck >/dev/null 2>&1; echo \"typecheck exit: $?\"; npm run lint >/tmp/lint.out 2>&1; echo \"lint exit: $?\"; tail -2 /tmp/lint.out; npm run build >/dev/null 2>&1; echo \"build exit: $?\"; git status --porcelain","description":"Run tests, typecheck, lint, and build on frozen code"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (output redirection to a file) — runs outside the eval sandbox. For temporary or scratch files, use <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-1/tmp.
38. Bash
  args: {"command":"mkdir -p tmp && npm test 2>&1 | grep -E \"Test Files|Tests |FAIL\"; echo \"test exit: ${PIPESTATUS[0]}\"; npm run typecheck >/dev/null 2>&1; echo \"typecheck exit: $?\"; npm run lint > tmp/lint.out 2>&1; echo \"lint exit: $?\"; tail -2 tmp/lint.out; npm run build >/dev/null 2>&1; echo \"build exit: $?\"; git status --porcelain","description":"Run tests, typecheck, lint, and build on frozen code"}
  result:  Test Files  5 passed (5)
      Tests  18 passed (18)
test exit: 
typecheck exit: 0
lint exit: 0
Checking formatting...
All matched files use Prettier code style!
build exit: 0
 M src/app/App.test.tsx
 M src/pages/RecipesPage.tsx
 M src/styles.css
?? src/domain/favorites.test.ts
?? src/domain/favorites.ts
40. Bash
  args: {"command":"git add src/app/App.test.tsx src/pages/RecipesPage.tsx src/styles.css src/domain/favorites.ts src/domain/favorites.test.ts && git commit -q -F - <<'EOF'\nfeat: add favorite recipes to the catalog\n\nEach recipe card gets a star toggle that marks or unmarks the recipe as a\nfavorite. Favorites persist in localStorage under their own key, so the\nplanner's stored data is unaffected. Favorite recipes are listed first on\nthe Recipes page, keeping the current order within each group.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --porcelain && git branch --show-current","description":"Commit favorites feature and confirm clean state"}
  result: 9b70bf3 feat: add favorite recipes to the catalog
fb14769 eval-magic task baseline
recipe-favorites
```
