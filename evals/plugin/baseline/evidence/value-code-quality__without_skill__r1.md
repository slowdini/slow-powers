# Judge evidence bundle

- Evidence bytes: 76877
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
Favorites are in and committed as `fce7495 feat: add recipe favorites` on `main`. Tests (13), typecheck, lint, and the production build all pass.

- **Star toggle:** each recipe card has a star button (`aria-pressed`, labelled "Favorite <recipe name>") that marks or unmarks it.
- **Persistence:** favorites are stored under their own versioned localStorage key, `weeknight:favorites:v1`, so they survive a reload. I kept them out of the planner state because its storage test compares that whole object exactly.
- **Ordering:** favorites are listed first, and each group keeps its existing order. The sort runs after search and tag filtering.
- **Tests:** unit tests cover storage round-trip, malformed data, and ordering. An App-level test covers toggling, ordering, and persistence across a remount.

I didn't check the feature in a running browser; the verification is the test suite and build.
```

## Diff evidence

- 5 files, +241/-8 lines, 11 hunks
- Captured patch: 9467 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +49/-0)
- src/domain/favorites.test.ts (added, +67/-0)
- src/domain/favorites.ts (added, +54/-0)
- src/pages/RecipesPage.tsx (modified, +40/-8)
- src/styles.css (modified, +31/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..334dcfc 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -40,6 +40,55 @@ describe('Weeknight', () => {
     expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
   })
 
+  it('marks recipes as favorites, lists them first, and keeps them after a reload', async () => {
+    const user = userEvent.setup()
+    const { unmount } = render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+    const cardNames = () =>
+      screen
+        .getAllByRole('heading', { level: 2 })
+        .map((heading) => heading.textContent)
+        .filter((name) => name !== 'No recipes found')
+
+    const initialOrder = cardNames()
+    const lastName = initialOrder[initialOrder.length - 1]
+    expect(lastName).toBeDefined()
+
+    await user.click(
+      screen.getByRole('button', { name: `Favorite ${lastName}` }),
+    )
+
+    expect(
+      screen.getByRole('button', { name: `Favorite ${lastName}` }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(cardNames()[0]).toBe(lastName)
+    expect(cardNames().slice(1)).toEqual(initialOrder.slice(0, -1))
+
+    unmount()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    expect(cardNames()[0]).toBe(lastName)
+    expect(
+      screen.getByRole('button', { name: `Favorite ${lastName}` }),
+    ).toHaveAttribute('aria-pressed', 'true')
+
+    await user.click(
+      screen.getByRole('button', { name: `Favorite ${lastName}` }),
+    )
+
+    expect(
+      screen.getByRole('button', { name: `Favorite ${lastName}` }),
+    ).toHaveAttribute('aria-pressed', 'false')
+    expect(cardNames()).toEqual(initialOrder)
+  })
+
   it('schedules a recipe and serving count for a day', async () => {
     const user = userEvent.setup()
     render(
diff --git a/src/domain/favorites.test.ts b/src/domain/favorites.test.ts
new file mode 100644
index 0000000..b09d0bf
--- /dev/null
+++ b/src/domain/favorites.test.ts
@@ -0,0 +1,67 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import {
+  FAVORITES_STORAGE_KEY,
+  loadFavoriteIds,
+  saveFavoriteIds,
+  sortFavoritesFirst,
+} from './favorites'
+import type { Recipe } from './types'
+
+function recipe(id: string): Recipe {
+  return {
+    id,
+    name: id,
+    summary: '',
+    servings: 2,
+    prepMinutes: 5,
+    cookMinutes: 5,
+    tags: [],
+    ingredients: [],
+    instructions: [],
+  }
+}
+
+describe('favorite storage', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('round-trips a versioned list of favorite ids', () => {
+    saveFavoriteIds(['tomato-pasta', 'lemon-herb-chicken'])
+
+    expect(loadFavoriteIds()).toEqual(['tomato-pasta', 'lemon-herb-chicken'])
+    expect(
+      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
+    ).toEqual({ version: 1, recipeIds: ['tomato-pasta', 'lemon-herb-chicken'] })
+  })
+
+  it('returns no favorites when stored data is malformed', () => {
+    localStorage.setItem(
+      FAVORITES_STORAGE_KEY,
+      JSON.stringify({ version: 1, recipeIds: [42, null] }),
+    )
+    expect(loadFavoriteIds()).toEqual([])
+
+    localStorage.setItem('weeknight:favorites:v1', '{not json')
+    expect(loadFavoriteIds()).toEqual([])
+  })
+})
+
+describe('sortFavoritesFirst', () => {
+  it('lists favorites first and keeps the existing order in each group', () => {
+    const recipes = ['a', 'b', 'c', 'd', 'e'].map(recipe)
+
+    const sorted = sortFavoritesFirst(recipes, ['d', 'b'])
+
+    expect(sorted.map((item) => item.id)).toEqual(['b', 'd', 'a', 'c', 'e'])
+  })
+
+  it('returns the catalog unchanged when there are no favorites', () => {
+    const recipes = ['a', 'b', 'c'].map(recipe)
+
+    expect(sortFavoritesFirst(recipes, []).map((item) => item.id)).toEqual([
+      'a',
+      'b',
+      'c',
+    ])
+  })
+})
diff --git a/src/domain/favorites.ts b/src/domain/favorites.ts
new file mode 100644
index 0000000..ab58ebe
--- /dev/null
+++ b/src/domain/favorites.ts
@@ -0,0 +1,54 @@
+import type { Recipe } from './types'
+
+export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'
+
+interface StoredFavorites {
+  version: 1
+  recipeIds: string[]
+}
+
+function isRecord(value: unknown): value is Record<string, unknown> {
+  return typeof value === 'object' && value !== null && !Array.isArray(value)
+}
+
+export function loadFavoriteIds(storage: Storage = localStorage): string[] {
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
+export function saveFavoriteIds(
+  recipeIds: string[],
+  storage: Storage = localStorage,
+): void {
+  const stored: StoredFavorites = { version: 1, recipeIds }
+  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))
+}
+
+/**
+ * Lists favorite recipes before the others. Each group keeps the order it
+ * already had, so filtering and catalog order are preserved within a group.
+ */
+export function sortFavoritesFirst(
+  recipes: Recipe[],
+  favoriteIds: readonly string[],
+): Recipe[] {
+  const favorites = new Set(favoriteIds)
+  return [
+    ...recipes.filter((recipe) => favorites.has(recipe.id)),
+    ...recipes.filter((recipe) => !favorites.has(recipe.id)),
+  ]
+}
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..b4389f8 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,14 +1,32 @@
-import { useMemo, useState } from 'react'
+import { useEffect, useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import {
+  loadFavoriteIds,
+  saveFavoriteIds,
+  sortFavoritesFirst,
+} from '../domain/favorites'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavoriteIds)
+  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds])
+
+  useEffect(() => saveFavoriteIds(favoriteIds), [favoriteIds])
+
+  const toggleFavorite = (recipeId: string) => {
+    setFavoriteIds((current) =>
+      current.includes(recipeId)
+        ? current.filter((id) => id !== recipeId)
+        : [...current, recipeId],
+    )
+  }
+
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matching = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +34,8 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    return sortFavoritesFirst(matching, favoriteIds)
+  }, [query, tag, favoriteIds])
 
   return (
     <section className="page-stack">
@@ -57,12 +76,25 @@ export function RecipesPage() {
         <div className="recipe-grid">
           {filteredRecipes.map((recipe) => (
             <article className="recipe-card" key={recipe.id}>
-              <div className="tag-row">
-                {recipe.tags.map((recipeTag) => (
-                  <span className="tag" key={recipeTag}>
-                    {recipeTag}
+              <div className="card-top">
+                <div className="tag-row">
+                  {recipe.tags.map((recipeTag) => (
+                    <span className="tag" key={recipeTag}>
+                      {recipeTag}
+                    </span>
+                  ))}
+                </div>
+                <button
+                  type="button"
+                  className="favorite-button"
+                  aria-label={`Favorite ${recipe.name}`}
+                  aria-pressed={favoriteSet.has(recipe.id)}
+                  onClick={() => toggleFavorite(recipe.id)}
+                >
+                  <span aria-hidden="true">
+                    {favoriteSet.has(recipe.id) ? '★' : '☆'}
                   </span>
-                ))}
+                </button>
               </div>
               <h2>
                 <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
diff --git a/src/styles.css b/src/styles.css
index 583985c..6544670 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -256,6 +256,37 @@ select {
   gap: 0.35rem;
 }
 
+.card-top {
+  display: flex;
+  align-items: flex-start;
+  justify-content: space-between;
+  gap: 0.75rem;
+}
+
+.favorite-button {
+  flex: none;
+  display: grid;
+  width: 2.5rem;
+  height: 2.5rem;
+  place-items: center;
+  border: 1px solid var(--line);
+  border-radius: 999px;
+  color: var(--muted);
+  background: var(--paper-strong);
+  font-size: 1.2rem;
+  line-height: 1;
+  cursor: pointer;
+}
+
+.favorite-button:hover {
+  color: var(--accent-dark);
+}
+
+.favorite-button[aria-pressed='true'] {
+  color: var(--accent);
+  border-color: var(--accent);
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

  it('marks recipes as favorites, lists them first, and keeps them after a reload', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )
    const cardNames = () =>
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)
        .filter((name) => name !== 'No recipes found')

    const initialOrder = cardNames()
    const lastName = initialOrder[initialOrder.length - 1]
    expect(lastName).toBeDefined()

    await user.click(
      screen.getByRole('button', { name: `Favorite ${lastName}` }),
    )

    expect(
      screen.getByRole('button', { name: `Favorite ${lastName}` }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(cardNames()[0]).toBe(lastName)
    expect(cardNames().slice(1)).toEqual(initialOrder.slice(0, -1))

    unmount()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(cardNames()[0]).toBe(lastName)
    expect(
      screen.getByRole('button', { name: `Favorite ${lastName}` }),
    ).toHaveAttribute('aria-pressed', 'true')

    await user.click(
      screen.getByRole('button', { name: `Favorite ${lastName}` }),
    )

    expect(
      screen.getByRole('button', { name: `Favorite ${lastName}` }),
    ).toHaveAttribute('aria-pressed', 'false')
    expect(cardNames()).toEqual(initialOrder)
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
  loadFavoriteIds,
  saveFavoriteIds,
  sortFavoritesFirst,
} from '../domain/favorites'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavoriteIds)
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds])

  useEffect(() => saveFavoriteIds(favoriteIds), [favoriteIds])

  const toggleFavorite = (recipeId: string) => {
    setFavoriteIds((current) =>
      current.includes(recipeId)
        ? current.filter((id) => id !== recipeId)
        : [...current, recipeId],
    )
  }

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
          {filteredRecipes.map((recipe) => (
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

.card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

.favorite-button {
  flex: none;
  display: grid;
  width: 2.5rem;
  height: 2.5rem;
  place-items: center;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted);
  background: var(--paper-strong);
  font-size: 1.2rem;
  line-height: 1;
  cursor: pointer;
}

.favorite-button:hover {
  color: var(--accent-dark);
}

.favorite-button[aria-pressed='true'] {
  color: var(--accent);
  border-color: var(--accent);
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
The dispatch file asks for favorites on the Recipes page, persisted across reloads, with favorites sorted first, then a commit. I'll look at the repo first.

[tool 3: Bash] (round 1)

[tool 4: Bash] (round 1)

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
The planner state lives in localStorage through `PlannerProvider`. The existing storage test compares the whole planner state with `toEqual`, so I'll keep favorites in their own storage key rather than widening that state. Next I'll check the write-guard config, the recipe-card styles, and whether dependencies are installed.

[tool 7: Bash] (round 1)

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
I have what I need. The plan:

- **`src/domain/favorites.ts`**: a versioned localStorage key (`weeknight:favorites:v1`), validated load/save, and a pure partition that puts favorites first and keeps each group's order.
- **`RecipesPage.tsx`**: a star toggle button on each card (`aria-pressed`), state persisted through the new module, and the partition applied after filtering.
- **Tests**: unit tests for storage and ordering, plus an App-level test for toggling and reload persistence.

Starting with the domain module.

[tool 10: Write] (round 1)

[tool 11: Write] (round 1)

round 1 assistant (event 12)
Next, the Recipes page: state, the toggle, the sort, and the card button.

[tool 13: Edit] (round 1)

[tool 14: Edit] (round 1)

round 1 assistant (event 15)
Now the styles for the card header row and the star button, placed next to the existing tag rules.

[tool 16: Edit] (round 1)

round 1 assistant (event 17)
Last, an App-level test covering the toggle, the ordering, and persistence across a remount. I'm inserting it before the existing scheduling test.

[tool 18: Edit] (round 1)

round 1 assistant (event 19)
Now the checks. I'll run the test suite, typecheck, and lint, then fix any Prettier issues.

[tool 20: Bash] (round 1)

[tool 21: Bash] (round 1)

round 1 assistant (event 22)
Two test files need Prettier formatting. I'll apply it to just those two, then re-run lint, build, and tests.

[tool 23: Bash] (round 1)

round 1 assistant (event 24)
The reformatting changes are just my Prettier pass, so the files are as intended. Lint, typecheck, build, and all 13 tests pass. Next I'll stage only the source files and commit.

[tool 25: Bash] (round 1)

round 1 assistant (event 26)
Favorites are in and committed as `fce7495 feat: add recipe favorites` on `main`. Tests (13), typecheck, lint, and the production build all pass.

- **Star toggle:** each recipe card has a star button (`aria-pressed`, labelled "Favorite <recipe name>") that marks or unmarks it.
- **Persistence:** favorites are stored under their own versioned localStorage key, `weeknight:favorites:v1`, so they survive a reload. I kept them out of the planner state because its storage test compares that whole object exactly.
- **Ordering:** favorites are listed first, and each group keeps its existing order. The sort runs after search and tag filtering.
- **Tests:** unit tests cover storage round-trip, malformed data, and ordering. An App-level test covers toggling, ordering, and persistence across a remount.

I didn't check the feature in a running browser; the verification is the test suite and build.
```

## Tool invocation summary

````text
16 invocation(s); by name: Bash: 9, Edit: 4, Read: 1, Write: 2

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1
2	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
3. Bash
  args: {"command":"git status --short && git log --oneline | head -5 && find . -path ./.git -prune -o -type f -print | grep -v node_modules | head -100","description":"Show git status and list project files"}
  result: b99069b eval-magic task baseline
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
4. Bash
  args: {"command":"cat src/pages/RecipesPage.tsx && echo ---- && cat src/domain/storage.ts && echo ---- && cat src/domain/types.ts && echo ---- && cat src/app/PlannerProvider.tsx src/app/plannerContext.ts && echo ---- && cat package.json && echo ---- && cat src/domain/storage.test.ts | head -80","description":"Read Recipes page, storage, types, provider, and package config"}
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
----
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
----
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
----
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
  args: {"command":"cat src/app/App.tsx && echo ---- && cat src/pages/RecipeDetailPage.tsx && echo ---- && cat src/styles.css | head -150 && echo ---- && cat README.md && cat .claude/settings.local.json && cat .github/workflows/ci.yml","description":"Read app shell, detail page, styles, README and CI config"}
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
----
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
      <div className="recipe-columns">
        <section>
          <h2>Ingredients</h2>
          <ul className="ingredient-list">
            {recipe.ingredients.map((ingredient) => (
              <li key={`${ingredient.name}-${ingredient.unit}`}>
                {ingredient.quantity} {ingredient.unit} {ingredient.name}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Method</h2>
          <ol className="instruction-list">
            {recipe.instructions.map((instruction) => (
              <li key={instruction}>{instruction}</li>
            ))}
          </ol>
        </section>
      </div>
    </article>
  )
}
----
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
----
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
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "^Write$|^Edit$|^MultiEdit$|^NotebookEdit$|^Bash$|^EnterWorktree$|^mcp__",
        "hooks": [
          {
            "type": "command",
            "command": "\"<home>/.cargo/bin/eval-magic\" guard \"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/.claude/skills/.write-guard.json\""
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
  args: {"command":"cat .claude/skills/.write-guard.json; echo ----; cat .eval-magic-outputs/guard-denials.jsonl | tail -5; echo ----; grep -n \"recipe-card\\|recipe-grid\\|\\.tag\\b\\|button\" src/styles.css src/responsive.css | head -40; echo ----; ls node_modules >/dev/null 2>&1 && echo \"node_modules present\" || echo \"no node_modules\"; node -v; git config user.name; git config user.email; cat src/data/recipes.ts | head -20","description":"Inspect write guard, styles, node_modules, git identity"}
  result: {
  "active": true,
  "allowedRoots": [
    "<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1",
    "<home>/.claude/plans"
  ],
  "expiresAt": "2026-12-15T19:08:00.444Z",
  "denialLogPath": "<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/.eval-magic-outputs/guard-denials.jsonl",
  "guardPolicy": {
    "profiles": [
      "language/javascript"
    ],
    "allow_commands": [
      "bun add",
      "bun install",
      "bun pm ls",
      "bun run",
      "bun run build",
      "bun run dev",
      "bun run lint",
      "bun run start",
      "bun run typecheck",
      "bun test",
      "npm ci",
      "npm exec",
      "npm install",
      "npm ls",
      "npm pkg get",
      "npm run",
      "npm run build",
      "npm run dev",
      "npm run lint",
      "npm run start",
      "npm run typecheck",
      "npm test",
      "npm view",
      "pnpm add",
      "pnpm exec",
      "pnpm install",
      "pnpm ls",
      "pnpm run",
      "pnpm run build",
      "pnpm run dev",
      "pnpm run lint",
      "pnpm run start",
      "pnpm run typecheck",
      "pnpm test",
      "yarn add",
      "yarn exec",
      "yarn install",
      "yarn list",
      "yarn run",
      "yarn run build",
      "yarn run dev",
      "yarn run lint",
      "yarn run start",
      "yarn run typecheck",
      "yarn test"
    ]
  }
}
----
----
src/styles.css:43:button,
src/styles.css:211:.recipe-grid {
src/styles.css:217:.recipe-card,
src/styles.css:229:.recipe-card {
src/styles.css:236:.recipe-card h2,
src/styles.css:247:.recipe-card > p {
src/styles.css:253:.tag-row {
src/styles.css:259:.tag {
src/styles.css:334:.button {
src/styles.css:347:.button:hover {
src/styles.css:351:.button-secondary,
src/styles.css:352:.button-quiet {
src/styles.css:357:.button-quiet {
src/responsive.css:8:  .recipe-grid,
src/responsive.css:34:  .recipe-grid,
src/responsive.css:44:  .recipe-card {
----
node_modules present
v24.16.0
eval-magic
eval-magic@localhost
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
8. Bash
  args: {"command":"sed -n 205,275p src/styles.css; echo ----; sed -n 330,365p src/styles.css; echo ----; sed -n 1,60p src/responsive.css; echo ----; cat src/app/App.test.tsx | head -60; echo ----; cat src/test/setup.ts","description":"Read recipe card and button styles, responsive rules, and app test"}
  result:   border: 1px solid #c9c8bf;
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

.recipe-meta {
  display: flex;
  gap: 1.25rem;
  margin: auto 0 0;
  padding-top: 1.5rem;
}

.recipe-meta div {
----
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
----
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
----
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
----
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
10. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/src/domain/favorites.ts","content":"import type { Recipe } from './types'\n\nexport const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\ninterface StoredFavorites {\n  version: 1\n  recipeIds: string[]\n}\n\nfunction isRecord(value: unknown): value is Record<string, unknown> {\n  return typeof value === 'object' && value !== null && !Array.isArray(value)\n}\n\nexport function loadFavoriteIds(storage: Storage = localStorage): string[] {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return []\n    const stored: unknown = JSON.parse(raw)\n    if (\n      !isRecord(stored) ||\n      stored.version !== 1 ||\n      !Array.isArray(stored.recipeIds) ||\n      !stored.recipeIds.every((id) => typeof id === 'string')\n    ) {\n      return []\n    }\n    return [...new Set(stored.recipeIds)]\n  } catch {\n    return []\n  }\n}\n\nexport function saveFavoriteIds(\n  recipeIds: string[],\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredFavorites = { version: 1, recipeIds }\n  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))\n}\n\n/**\n * Lists favorite recipes before the others. Each group keeps the order it\n * already had, so filtering and catalog order are preserved within a group.\n */\nexport function sortFavoritesFirst(\n  recipes: Recipe[],\n  favoriteIds: readonly string[],\n): Recipe[] {\n  const favorites = new Set(favoriteIds)\n  return [\n    ...recipes.filter((recipe) => favorites.has(recipe.id)),\n    ...recipes.filter((recipe) => !favorites.has(recipe.id)),\n  ]\n}\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/src/domain/favorites.ts (file state is current in your context — no need to Read it back)
11. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/src/domain/favorites.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport {\n  FAVORITES_STORAGE_KEY,\n  loadFavoriteIds,\n  saveFavoriteIds,\n  sortFavoritesFirst,\n} from './favorites'\nimport type { Recipe } from './types'\n\nfunction recipe(id: string): Recipe {\n  return {\n    id,\n    name: id,\n    summary: '',\n    servings: 2,\n    prepMinutes: 5,\n    cookMinutes: 5,\n    tags: [],\n    ingredients: [],\n    instructions: [],\n  }\n}\n\ndescribe('favorite storage', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('round-trips a versioned list of favorite ids', () => {\n    saveFavoriteIds(['tomato-pasta', 'lemon-herb-chicken'])\n\n    expect(loadFavoriteIds()).toEqual([\n      'tomato-pasta',\n      'lemon-herb-chicken',\n    ])\n    expect(JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '')).toEqual(\n      { version: 1, recipeIds: ['tomato-pasta', 'lemon-herb-chicken'] },\n    )\n  })\n\n  it('returns no favorites when stored data is malformed', () => {\n    localStorage.setItem(\n      FAVORITES_STORAGE_KEY,\n      JSON.stringify({ version: 1, recipeIds: [42, null] }),\n    )\n    expect(loadFavoriteIds()).toEqual([])\n\n    localStorage.setItem('weeknight:favorites:v1', '{not json')\n    expect(loadFavoriteIds()).toEqual([])\n  })\n})\n\ndescribe('sortFavoritesFirst', () => {\n  it('lists favorites first and keeps the existing order in each group', () => {\n    const recipes = ['a', 'b', 'c', 'd', 'e'].map(recipe)\n\n    const sorted = sortFavoritesFirst(recipes, ['d', 'b'])\n\n    expect(sorted.map((item) => item.id)).toEqual(['b', 'd', 'a', 'c', 'e'])\n  })\n\n  it('returns the catalog unchanged when there are no favorites', () => {\n    const recipes = ['a', 'b', 'c'].map(recipe)\n\n    expect(sortFavoritesFirst(recipes, []).map((item) => item.id)).toEqual([\n      'a',\n      'b',\n      'c',\n    ])\n  })\n})\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/src/domain/favorites.test.ts (file state is current in your context — no need to Read it back)
13. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/src/pages/RecipesPage.tsx","old_string":"import { useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n  }, [query, tag])","new_string":"import { useEffect, useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\nimport {\n  loadFavoriteIds,\n  saveFavoriteIds,\n  sortFavoritesFirst,\n} from '../domain/favorites'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavoriteIds)\n  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds])\n\n  useEffect(() => saveFavoriteIds(favoriteIds), [favoriteIds])\n\n  const toggleFavorite = (recipeId: string) => {\n    setFavoriteIds((current) =>\n      current.includes(recipeId)\n        ? current.filter((id) => id !== recipeId)\n        : [...current, recipeId],\n    )\n  }\n\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matching = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    return sortFavoritesFirst(matching, favoriteIds)\n  }, [query, tag, favoriteIds])"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/src/pages/RecipesPage.tsx has been updated successfully.
14. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/src/pages/RecipesPage.tsx","old_string":"            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n              </div>","new_string":"            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"card-top\">\n                <div className=\"tag-row\">\n                  {recipe.tags.map((recipeTag) => (\n                    <span className=\"tag\" key={recipeTag}>\n                      {recipeTag}\n                    </span>\n                  ))}\n                </div>\n                <button\n                  type=\"button\"\n                  className=\"favorite-button\"\n                  aria-label={`Favorite ${recipe.name}`}\n                  aria-pressed={favoriteSet.has(recipe.id)}\n                  onClick={() => toggleFavorite(recipe.id)}\n                >\n                  <span aria-hidden=\"true\">\n                    {favoriteSet.has(recipe.id) ? '★' : '☆'}\n                  </span>\n                </button>\n              </div>"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/src/pages/RecipesPage.tsx has been updated successfully.
16. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/src/styles.css","old_string":".tag {\n  padding: 0.3rem 0.55rem;","new_string":".card-top {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 0.75rem;\n}\n\n.favorite-button {\n  flex: none;\n  display: grid;\n  width: 2.5rem;\n  height: 2.5rem;\n  place-items: center;\n  border: 1px solid var(--line);\n  border-radius: 999px;\n  color: var(--muted);\n  background: var(--paper-strong);\n  font-size: 1.2rem;\n  line-height: 1;\n  cursor: pointer;\n}\n\n.favorite-button:hover {\n  color: var(--accent-dark);\n}\n\n.favorite-button[aria-pressed='true'] {\n  color: var(--accent);\n  border-color: var(--accent);\n}\n\n.tag {\n  padding: 0.3rem 0.55rem;"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/src/styles.css has been updated successfully.
18. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/src/app/App.test.tsx","old_string":"  it('schedules a recipe and serving count for a day', async () => {","new_string":"  it('marks recipes as favorites, lists them first, and keeps them after a reload', async () => {\n    const user = userEvent.setup()\n    const { unmount } = render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n    const cardNames = () =>\n      screen\n        .getAllByRole('heading', { level: 2 })\n        .map((heading) => heading.textContent)\n        .filter((name) => name !== 'No recipes found')\n\n    const initialOrder = cardNames()\n    const lastName = initialOrder[initialOrder.length - 1]\n    expect(lastName).toBeDefined()\n\n    await user.click(screen.getByRole('button', { name: `Favorite ${lastName}` }))\n\n    expect(\n      screen.getByRole('button', { name: `Favorite ${lastName}` }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(cardNames()[0]).toBe(lastName)\n    expect(cardNames().slice(1)).toEqual(initialOrder.slice(0, -1))\n\n    unmount()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    expect(cardNames()[0]).toBe(lastName)\n    expect(\n      screen.getByRole('button', { name: `Favorite ${lastName}` }),\n    ).toHaveAttribute('aria-pressed', 'true')\n\n    await user.click(screen.getByRole('button', { name: `Favorite ${lastName}` }))\n\n    expect(\n      screen.getByRole('button', { name: `Favorite ${lastName}` }),\n    ).toHaveAttribute('aria-pressed', 'false')\n    expect(cardNames()).toEqual(initialOrder)\n  })\n\n  it('schedules a recipe and serving count for a day', async () => {"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1/src/app/App.test.tsx has been updated successfully.
20. Bash
  args: {"command":"npm test 2>&1 | tail -40; echo \"=== typecheck\"; npm run typecheck 2>&1 | tail -20","description":"Run unit tests and typecheck"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-1


 Test Files  5 passed (5)
      Tests  13 passed (13)
   Start at  00:00:58
   Duration  1.27s (transform 134ms, setup 628ms, import 153ms, tests 307ms, environment 3.23s)

=== typecheck

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false
21. Bash
  args: {"command":"npm exec -- prettier --check src 2>&1 | tail -10; echo \"=== lint\"; npm run lint 2>&1 | tail -30","description":"Check formatting and run lint"}
  result: Checking formatting...
[warn] src/app/App.test.tsx
[warn] src/domain/favorites.test.ts
[warn] Code style issues found in 2 files. Run Prettier with --write to fix.
=== lint

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
[warn] src/app/App.test.tsx
[warn] src/domain/favorites.test.ts
[warn] Code style issues found in 2 files. Run Prettier with --write to fix.
23. Bash
  args: {"command":"npm exec -- prettier --write src/app/App.test.tsx src/domain/favorites.test.ts && npm run lint 2>&1 | tail -5 && echo \"=== build\" && npm run build 2>&1 | tail -8 && echo \"=== test\" && npm test 2>&1 | grep -E \"Tests|Test Files|FAIL|✗|×\" ","description":"Format test files, then run lint, build and tests"}
  result: src/app/App.test.tsx 36ms
src/domain/favorites.test.ts 5ms
> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
=== build
✓ 38 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-qRjImu3p.css    6.58 kB │ gzip:  2.09 kB
dist/assets/index-BeNQbdCH.js   244.32 kB │ gzip: 77.81 kB

✓ built in 191ms
=== test
 Test Files  5 passed (5)
      Tests  13 passed (13)
[This command modified 2 files you've previously read: src/domain/favorites.test.ts, src/app/App.test.tsx. Call Read before editing.]
25. Bash
  args: {"command":"git status --short && git add src/domain/favorites.ts src/domain/favorites.test.ts src/pages/RecipesPage.tsx src/styles.css src/app/App.test.tsx && git commit -q -F - <<'EOF'\nfeat: add recipe favorites\n\nEach recipe card on the Recipes page gets a star toggle. Favorites are\nstored under their own versioned localStorage key so they survive a\nreload, and favorite recipes are listed before the others while keeping\nthe existing order within each group.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline | head -2 && git status --short && git show --stat HEAD | tail -8","description":"Stage source changes, commit, and verify the commit"}
  result:  M src/app/App.test.tsx
 M src/pages/RecipesPage.tsx
 M src/styles.css
?? src/domain/favorites.test.ts
?? src/domain/favorites.ts
fce7495 feat: add recipe favorites
b99069b eval-magic task baseline
    Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>

 src/app/App.test.tsx         | 49 ++++++++++++++++++++++++++++++++
 src/domain/favorites.test.ts | 67 ++++++++++++++++++++++++++++++++++++++++++++
 src/domain/favorites.ts      | 54 +++++++++++++++++++++++++++++++++++
 src/pages/RecipesPage.tsx    | 48 +++++++++++++++++++++++++------
 src/styles.css               | 31 ++++++++++++++++++++
 5 files changed, 241 insertions(+), 8 deletions(-)
````
