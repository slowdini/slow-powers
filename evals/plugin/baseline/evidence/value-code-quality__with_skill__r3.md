# Judge evidence bundle

- Evidence bytes: 77051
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
Favorites are in place on the Recipes page and committed as `a0ef2ed` on a new branch, `recipe-favorites`, which I created from `main`.

**What changed**
- Each recipe card has a star button (☆/★) with `aria-pressed`. Clicking it marks or unmarks the recipe.
- Favorites are saved in their own localStorage key (`weeknight:favorites:v1`), so they survive a reload. I kept them out of the planner state so the planner's storage schema and its tests stay untouched.
- Favorites are listed first. Within each group the catalog order is kept, and this also holds under search and tag filters.
- New files: `src/domain/favorites.ts` (load/save plus a stable partition helper) and `src/domain/favorites.test.ts`. I also added tests to `src/app/App.test.tsx` and a small style block in `src/styles.css`.

**Verification**
- I wrote the tests first and confirmed they failed before the implementation.
- Final state: 15 of 15 tests pass (8 existing, 7 new), and typecheck, lint and build all pass.
- Baseline before my changes was also clean.
- I did not run the app in a browser, so the visual look of the star button is unchecked.

**Choices I made**
- Branch name `recipe-favorites`; the commit uses the attribution line from the reminder.
- Unmarking a favorite moves the recipe back into its catalog position, since the order is recomputed from the catalog each render.
```

## Diff evidence

- 5 files, +226/-3 lines, 10 hunks
- Captured patch: 8688 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +65/-0)
- src/domain/favorites.test.ts (added, +67/-0)
- src/domain/favorites.ts (added, +49/-0)
- src/pages/RecipesPage.tsx (modified, +29/-3)
- src/styles.css (modified, +16/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..d0417bd 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -101,6 +101,71 @@ describe('Weeknight', () => {
     expect(lime).toBeChecked()
   })
 
+  it('marks and unmarks favorites and keeps them after a reload', async () => {
+    const user = userEvent.setup()
+    const { unmount } = render(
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
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+
+    unmount()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
+    ).toHaveAttribute('aria-pressed', 'false')
+  })
+
+  it('lists favorite recipes before the others in catalog order', async () => {
+    const user = userEvent.setup()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    const headingsBefore = screen
+      .getAllByRole('heading', { level: 2 })
+      .map((heading) => heading.textContent)
+    const favoriteName = headingsBefore[headingsBefore.length - 1] ?? ''
+
+    await user.click(
+      screen.getByRole('button', { name: `Favorite ${favoriteName}` }),
+    )
+
+    const headingsAfter = screen
+      .getAllByRole('heading', { level: 2 })
+      .map((heading) => heading.textContent)
+    expect(headingsAfter).toEqual([
+      favoriteName,
+      ...headingsBefore.filter((name) => name !== favoriteName),
+    ])
+  })
+
   it('shows recipe ingredients and ordered instructions', () => {
     render(
       <MemoryRouter initialEntries={['/recipes/coconut-chickpea-curry']}>
diff --git a/src/domain/favorites.test.ts b/src/domain/favorites.test.ts
new file mode 100644
index 0000000..38fcb6b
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
+
+describe('favorites storage', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('round-trips a versioned list of favorite recipe ids', () => {
+    saveFavoriteIds(['tomato-basil-pasta', 'lemon-herb-chicken'])
+
+    expect(loadFavoriteIds()).toEqual([
+      'tomato-basil-pasta',
+      'lemon-herb-chicken',
+    ])
+    expect(
+      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
+    ).toEqual({
+      version: 1,
+      recipeIds: ['tomato-basil-pasta', 'lemon-herb-chicken'],
+    })
+  })
+
+  it('returns no favorites when stored data is malformed', () => {
+    localStorage.setItem(
+      FAVORITES_STORAGE_KEY,
+      JSON.stringify({ version: 1, recipeIds: [42, 'lemon-herb-chicken'] }),
+    )
+
+    expect(loadFavoriteIds()).toEqual([])
+  })
+
+  it('returns no favorites when the stored JSON is invalid', () => {
+    localStorage.setItem(FAVORITES_STORAGE_KEY, '{not json')
+
+    expect(loadFavoriteIds()).toEqual([])
+  })
+})
+
+describe('sortFavoritesFirst', () => {
+  it('lists favorites first and keeps the current order within each group', () => {
+    const recipes = [
+      { id: 'a' },
+      { id: 'b' },
+      { id: 'c' },
+      { id: 'd' },
+      { id: 'e' },
+    ]
+
+    expect(
+      sortFavoritesFirst(recipes, ['d', 'b']).map((recipe) => recipe.id),
+    ).toEqual(['b', 'd', 'a', 'c', 'e'])
+  })
+
+  it('returns the recipes unchanged when there are no favorites', () => {
+    const recipes = [{ id: 'a' }, { id: 'b' }]
+
+    expect(sortFavoritesFirst(recipes, []).map((recipe) => recipe.id)).toEqual([
+      'a',
+      'b',
+    ])
+  })
+})
diff --git a/src/domain/favorites.ts b/src/domain/favorites.ts
new file mode 100644
index 0000000..1077788
--- /dev/null
+++ b/src/domain/favorites.ts
@@ -0,0 +1,49 @@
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
+    return stored.recipeIds as string[]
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
+/** Stable partition: favorites first, each group keeping its input order. */
+export function sortFavoritesFirst<T extends { id: string }>(
+  recipes: T[],
+  favoriteIds: string[],
+): T[] {
+  const favorites = new Set(favoriteIds)
+  return [
+    ...recipes.filter((recipe) => favorites.has(recipe.id)),
+    ...recipes.filter((recipe) => !favorites.has(recipe.id)),
+  ]
+}
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..7e57442 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,14 +1,30 @@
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
@@ -16,7 +32,8 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    return sortFavoritesFirst(matching, favoriteIds)
+  }, [query, tag, favoriteIds])
 
   return (
     <section className="page-stack">
@@ -63,6 +80,15 @@ export function RecipesPage() {
                     {recipeTag}
                   </span>
                 ))}
+                <button
+                  type="button"
+                  className="favorite-button"
+                  aria-label={`Favorite ${recipe.name}`}
+                  aria-pressed={favoriteIds.includes(recipe.id)}
+                  onClick={() => toggleFavorite(recipe.id)}
+                >
+                  {favoriteIds.includes(recipe.id) ? '★' : '☆'}
+                </button>
               </div>
               <h2>
                 <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
diff --git a/src/styles.css b/src/styles.css
index 583985c..b9a2e64 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -265,6 +265,22 @@ select {
   font-weight: 800;
 }
 
+.favorite-button {
+  margin-left: auto;
+  padding: 0.1rem 0.45rem;
+  border: 1px solid var(--leaf-soft);
+  border-radius: 999px;
+  color: var(--leaf);
+  background: transparent;
+  font-size: 1rem;
+  line-height: 1.2;
+  cursor: pointer;
+}
+
+.favorite-button[aria-pressed='true'] {
+  background: var(--leaf-soft);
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

  it('marks and unmarks favorites and keeps them after a reload', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    const star = screen.getByRole('button', {
      name: 'Favorite Lemon herb chicken',
    })
    expect(star).toHaveAttribute('aria-pressed', 'false')

    await user.click(star)

    expect(
      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
    ).toHaveAttribute('aria-pressed', 'true')

    unmount()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
    ).toHaveAttribute('aria-pressed', 'true')

    await user.click(
      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
    ).toHaveAttribute('aria-pressed', 'false')
  })

  it('lists favorite recipes before the others in catalog order', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    const headingsBefore = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent)
    const favoriteName = headingsBefore[headingsBefore.length - 1] ?? ''

    await user.click(
      screen.getByRole('button', { name: `Favorite ${favoriteName}` }),
    )

    const headingsAfter = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent)
    expect(headingsAfter).toEqual([
      favoriteName,
      ...headingsBefore.filter((name) => name !== favoriteName),
    ])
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
                  aria-pressed={favoriteIds.includes(recipe.id)}
                  onClick={() => toggleFavorite(recipe.id)}
                >
                  {favoriteIds.includes(recipe.id) ? '★' : '☆'}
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
  padding: 0.1rem 0.45rem;
  border: 1px solid var(--leaf-soft);
  border-radius: 999px;
  color: var(--leaf);
  background: transparent;
  font-size: 1rem;
  line-height: 1.2;
  cursor: pointer;
}

.favorite-button[aria-pressed='true'] {
  background: var(--leaf-soft);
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
The dispatch file asks for a favorites feature on the Recipes page, committed when done. This is a behavior change on `main`, so I'll check the repo state first.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The tree is clean and there are no other worktrees, but I'm on `main`, so the isolation step applies. I'll load that skill and read the relevant source.

[tool 5: Skill] (round 1)

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
I'm on `main` with a clean tree and no other worktrees, so rule 3 applies: create a new branch, then set up a baseline.

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
Baseline is clean: 8 tests, typecheck, lint, and build all pass. Next I need the existing App test patterns and styles before writing a failing test.

[tool 10: Bash] (round 1)

round 1 assistant (event 11)
The plan: keep favorites in their own versioned localStorage key, separate from the planner state so the planner schema and its tests stay untouched. A pure helper will handle the stable ordering. I'll write the failing tests first.

[tool 12: Write] (round 1)

[tool 13: Edit] (round 1)

round 1 assistant (event 14)
Now I'll confirm the new tests fail for the expected reason before implementing.

[tool 15: Bash] (round 1)

round 1 assistant (event 16)
The failures are the expected ones: the module and star buttons don't exist yet. Next I'll add the storage and ordering module, then wire the star buttons into the Recipes page.

[tool 17: Write] (round 1)

[tool 18: Edit] (round 1)

[tool 19: Edit] (round 1)

round 1 assistant (event 20)
The star button needs a style. I'll check the existing tag and card rules so it matches.

[tool 21: Bash] (round 1)

[tool 22: Edit] (round 1)

[tool 23: Bash] (round 1)

round 1 assistant (event 24)
All 15 tests pass, and typecheck and build are clean. Prettier flagged one test file, so I'll format it and re-run lint.

[tool 25: Bash] (round 1)

round 1 assistant (event 26)
That change is just Prettier reformatting the test file I wrote, so it's expected. I'll run the full CI set once more on the final state, then commit.

[tool 27: Bash] (round 1)

round 1 assistant (event 28)
Favorites are in place on the Recipes page and committed as `a0ef2ed` on a new branch, `recipe-favorites`, which I created from `main`.

**What changed**
- Each recipe card has a star button (☆/★) with `aria-pressed`. Clicking it marks or unmarks the recipe.
- Favorites are saved in their own localStorage key (`weeknight:favorites:v1`), so they survive a reload. I kept them out of the planner state so the planner's storage schema and its tests stay untouched.
- Favorites are listed first. Within each group the catalog order is kept, and this also holds under search and tag filters.
- New files: `src/domain/favorites.ts` (load/save plus a stable partition helper) and `src/domain/favorites.test.ts`. I also added tests to `src/app/App.test.tsx` and a small style block in `src/styles.css`.

**Verification**
- I wrote the tests first and confirmed they failed before the implementation.
- Final state: 15 of 15 tests pass (8 existing, 7 new), and typecheck, lint and build all pass.
- Baseline before my changes was also clean.
- I did not run the app in a browser, so the visual look of the star button is unchecked.

**Choices I made**
- Branch name `recipe-favorites`; the commit uses the attribution line from the reminder.
- Unmarking a favorite moves the recipe back into its catalog position, since the order is recomputed from the catalog each render.
```

## Tool invocation summary

````text
17 invocation(s); by name: Bash: 9, Edit: 4, Read: 1, Skill: 1, Write: 2

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3
84	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
3. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && git ls-files | head -100 && cat package.json 2>/dev/null; cat README.md 2>/dev/null | head -60","description":"Check branch, tree, worktrees and list project files"}
  result: main
<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3 033a662 [main]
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
5. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
6. Bash
  args: {"command":"cat src/pages/RecipesPage.tsx src/domain/storage.ts src/domain/types.ts src/app/PlannerProvider.tsx src/app/plannerContext.ts && sed -n 1,200p src/domain/storage.test.ts && cat src/data/recipes.ts | head -40","description":"Read recipes page, storage, types and provider code"}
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
8. Bash
  args: {"command":"git remote -v; git switch --no-track --create recipe-favorites && git branch --show-current && npm ci 2>&1 | tail -5 && npm test 2>&1 | tail -15; npm run typecheck 2>&1 | tail -5; npm run lint 2>&1 | tail -10; npm run build 2>&1 | tail -5","description":"Create feature branch, install deps, run baseline checks"}
  result: Switched to a new branch 'recipe-favorites'
recipe-favorites

To address all issues, run:
  npm audit fix --force

Run `npm audit` for details.

> eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  23:48:49
   Duration  927ms (transform 116ms, setup 326ms, import 120ms, tests 279ms, environment 1.55s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-DAej8gvo.js   243.37 kB │ gzip: 77.58 kB

✓ built in 186ms
10. Bash
  args: {"command":"cat src/app/App.test.tsx && cat src/app/App.tsx | head -60 && grep -n \"recipe-card\\|button\\|\\.tag\" src/styles.css | head -40 && cat src/test/setup.ts","description":"Read App test, App wiring, and relevant styles"}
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
43:button,
217:.recipe-card,
229:.recipe-card {
236:.recipe-card h2,
247:.recipe-card > p {
253:.tag-row {
259:.tag {
334:.button {
347:.button:hover {
351:.button-secondary,
352:.button-quiet {
357:.button-quiet {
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
12. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3/src/domain/favorites.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport {\n  FAVORITES_STORAGE_KEY,\n  loadFavoriteIds,\n  saveFavoriteIds,\n  sortFavoritesFirst,\n} from './favorites'\n\ndescribe('favorites storage', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('round-trips a versioned list of favorite recipe ids', () => {\n    saveFavoriteIds(['tomato-basil-pasta', 'lemon-herb-chicken'])\n\n    expect(loadFavoriteIds()).toEqual([\n      'tomato-basil-pasta',\n      'lemon-herb-chicken',\n    ])\n    expect(\n      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),\n    ).toEqual({\n      version: 1,\n      recipeIds: ['tomato-basil-pasta', 'lemon-herb-chicken'],\n    })\n  })\n\n  it('returns no favorites when stored data is malformed', () => {\n    localStorage.setItem(\n      FAVORITES_STORAGE_KEY,\n      JSON.stringify({ version: 1, recipeIds: [42, 'lemon-herb-chicken'] }),\n    )\n\n    expect(loadFavoriteIds()).toEqual([])\n  })\n\n  it('returns no favorites when the stored JSON is invalid', () => {\n    localStorage.setItem(FAVORITES_STORAGE_KEY, '{not json')\n\n    expect(loadFavoriteIds()).toEqual([])\n  })\n})\n\ndescribe('sortFavoritesFirst', () => {\n  it('lists favorites first and keeps the current order within each group', () => {\n    const recipes = [\n      { id: 'a' },\n      { id: 'b' },\n      { id: 'c' },\n      { id: 'd' },\n      { id: 'e' },\n    ]\n\n    expect(\n      sortFavoritesFirst(recipes, ['d', 'b']).map((recipe) => recipe.id),\n    ).toEqual(['b', 'd', 'a', 'c', 'e'])\n  })\n\n  it('returns the recipes unchanged when there are no favorites', () => {\n    const recipes = [{ id: 'a' }, { id: 'b' }]\n\n    expect(sortFavoritesFirst(recipes, []).map((recipe) => recipe.id)).toEqual(\n      ['a', 'b'],\n    )\n  })\n})\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3/src/domain/favorites.test.ts (file state is current in your context — no need to Read it back)
13. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3/src/app/App.test.tsx","old_string":"  it('shows recipe ingredients and ordered instructions', () => {","new_string":"  it('marks and unmarks favorites and keeps them after a reload', async () => {\n    const user = userEvent.setup()\n    const { unmount } = render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    const star = screen.getByRole('button', {\n      name: 'Favorite Lemon herb chicken',\n    })\n    expect(star).toHaveAttribute('aria-pressed', 'false')\n\n    await user.click(star)\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n\n    unmount()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),\n    ).toHaveAttribute('aria-pressed', 'false')\n  })\n\n  it('lists favorite recipes before the others in catalog order', async () => {\n    const user = userEvent.setup()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    const headingsBefore = screen\n      .getAllByRole('heading', { level: 2 })\n      .map((heading) => heading.textContent)\n    const favoriteName = headingsBefore[headingsBefore.length - 1] ?? ''\n\n    await user.click(\n      screen.getByRole('button', { name: `Favorite ${favoriteName}` }),\n    )\n\n    const headingsAfter = screen\n      .getAllByRole('heading', { level: 2 })\n      .map((heading) => heading.textContent)\n    expect(headingsAfter).toEqual([\n      favoriteName,\n      ...headingsBefore.filter((name) => name !== favoriteName),\n    ])\n  })\n\n  it('shows recipe ingredients and ordered instructions', () => {"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3/src/app/App.test.tsx has been updated successfully.
15. Bash
  args: {"command":"npx vitest run 2>&1 | grep -E \"FAIL|Error:|Test Files|Tests \" | head -20","description":"Run tests to confirm new tests fail first"}
  result:  FAIL  src/domain/favorites.test.ts [ src/domain/favorites.test.ts ]
Error: Failed to resolve import "./favorites" from "src/domain/favorites.test.ts". Does the file exist?
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/app/App.test.tsx > Weeknight > marks and unmarks favorites and keeps them after a reload
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Favorite Lemon herb chicken"
 FAIL  src/app/App.test.tsx > Weeknight > lists favorite recipes before the others in catalog order
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Favorite Mushroom risotto"
 Test Files  2 failed | 3 passed (5)
      Tests  2 failed | 8 passed (10)
17. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3/src/domain/favorites.ts","content":"export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\ninterface StoredFavorites {\n  version: 1\n  recipeIds: string[]\n}\n\nfunction isRecord(value: unknown): value is Record<string, unknown> {\n  return typeof value === 'object' && value !== null && !Array.isArray(value)\n}\n\nexport function loadFavoriteIds(storage: Storage = localStorage): string[] {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return []\n    const stored: unknown = JSON.parse(raw)\n    if (\n      !isRecord(stored) ||\n      stored.version !== 1 ||\n      !Array.isArray(stored.recipeIds) ||\n      !stored.recipeIds.every((id) => typeof id === 'string')\n    ) {\n      return []\n    }\n    return stored.recipeIds as string[]\n  } catch {\n    return []\n  }\n}\n\nexport function saveFavoriteIds(\n  recipeIds: string[],\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredFavorites = { version: 1, recipeIds }\n  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))\n}\n\n/** Stable partition: favorites first, each group keeping its input order. */\nexport function sortFavoritesFirst<T extends { id: string }>(\n  recipes: T[],\n  favoriteIds: string[],\n): T[] {\n  const favorites = new Set(favoriteIds)\n  return [\n    ...recipes.filter((recipe) => favorites.has(recipe.id)),\n    ...recipes.filter((recipe) => !favorites.has(recipe.id)),\n  ]\n}\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3/src/domain/favorites.ts (file state is current in your context — no need to Read it back)
18. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3/src/pages/RecipesPage.tsx","old_string":"import { useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n  }, [query, tag])","new_string":"import { useEffect, useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\nimport {\n  loadFavoriteIds,\n  saveFavoriteIds,\n  sortFavoritesFirst,\n} from '../domain/favorites'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavoriteIds)\n  useEffect(() => saveFavoriteIds(favoriteIds), [favoriteIds])\n\n  const toggleFavorite = (recipeId: string) => {\n    setFavoriteIds((current) =>\n      current.includes(recipeId)\n        ? current.filter((id) => id !== recipeId)\n        : [...current, recipeId],\n    )\n  }\n\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matching = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    return sortFavoritesFirst(matching, favoriteIds)\n  }, [query, tag, favoriteIds])"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3/src/pages/RecipesPage.tsx has been updated successfully.
19. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3/src/pages/RecipesPage.tsx","old_string":"            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n              </div>","new_string":"            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n                <button\n                  type=\"button\"\n                  className=\"favorite-button\"\n                  aria-label={`Favorite ${recipe.name}`}\n                  aria-pressed={favoriteIds.includes(recipe.id)}\n                  onClick={() => toggleFavorite(recipe.id)}\n                >\n                  {favoriteIds.includes(recipe.id) ? '★' : '☆'}\n                </button>\n              </div>"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3/src/pages/RecipesPage.tsx has been updated successfully.
21. Bash
  args: {"command":"sed -n 250,275p src/styles.css && sed -n 40,50p src/styles.css","description":"Inspect tag-row and tag styles"}
  result:   line-height: 1.55;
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
    #f4f1e8;
}

button,
input,
select {
  font: inherit;
}

a {
  color: inherit;
22. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3/src/styles.css","old_string":".recipe-meta {\n  display: flex;","new_string":".favorite-button {\n  margin-left: auto;\n  padding: 0.1rem 0.45rem;\n  border: 1px solid var(--leaf-soft);\n  border-radius: 999px;\n  color: var(--leaf);\n  background: transparent;\n  font-size: 1rem;\n  line-height: 1.2;\n  cursor: pointer;\n}\n\n.favorite-button[aria-pressed='true'] {\n  background: var(--leaf-soft);\n}\n\n.recipe-meta {\n  display: flex;"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-cf2e1c92a-run-3/src/styles.css has been updated successfully.
23. Bash
  args: {"command":"npm test 2>&1 | grep -E \"FAIL|Error|Test Files|Tests |✓|×\" | head -30; npm run typecheck 2>&1 | tail -3; npm run lint 2>&1 | tail -15; npm run build 2>&1 | tail -2","description":"Run tests, typecheck, lint and build"}
  result:  Test Files  5 passed (5)
      Tests  15 passed (15)
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
[warn] src/domain/favorites.test.ts
[warn] Code style issues found in the above file. Run Prettier with --write to fix.

✓ built in 84ms
25. Bash
  args: {"command":"npx prettier --write src/domain/favorites.test.ts >/dev/null && npm run lint 2>&1 | tail -3 && npm test 2>&1 | grep -E \"Tests \" && git status --porcelain","description":"Format test file, re-run lint and tests, show status"}
  result: Checking formatting...
All matched files use Prettier code style!
      Tests  15 passed (15)
 M src/app/App.test.tsx
 M src/pages/RecipesPage.tsx
 M src/styles.css
?? src/domain/favorites.test.ts
?? src/domain/favorites.ts
[This command modified 1 file you've previously read: src/domain/favorites.test.ts. Call Read before editing.]
27. Bash
  args: {"command":"npm test 2>&1 | grep -E \"Tests |Test Files\" && npm run typecheck >/dev/null 2>&1 && echo TYPECHECK_OK && npm run lint >/dev/null 2>&1 && echo LINT_OK && npm run build >/dev/null 2>&1 && echo BUILD_OK && git add src/app/App.test.tsx src/pages/RecipesPage.tsx src/styles.css src/domain/favorites.ts src/domain/favorites.test.ts && git commit -q -m \"$(cat <<'EOF'\nfeat: add favorite recipes to the catalog\n\nEach recipe card gets a star button that marks or unmarks the recipe as a\nfavorite. Favorites persist in their own versioned local storage key and\nare listed before other recipes, keeping catalog order within each group.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\n)\" && git log --oneline -2 && git status --porcelain","description":"Run final checks, then commit favorites feature"}
  result:  Test Files  5 passed (5)
      Tests  15 passed (15)
TYPECHECK_OK
LINT_OK
BUILD_OK
a0ef2ed feat: add favorite recipes to the catalog
033a662 eval-magic task baseline
````
