# Judge evidence bundle

- Evidence bytes: 78911
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-code-quality`
- Status: `completed`
- Timing: 55965 ms; tokens: 845819
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-1/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-1/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-1/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-1/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
```

## `final_message`

```text
Favorites are in on the Recipes page and committed as `800f221` ("feat: add recipe favorites") on a new branch, `recipe-favorites`, off `main`. The full CI set passes: 13 tests, typecheck, build, and lint.

**What changed**
- **Star button:** each recipe card has a toggle button with `aria-pressed`, labelled "Favorite <recipe name>". Clicking it marks or unmarks the recipe.
- **Persistence:** favorites live under their own localStorage key, `weeknight:favorites:v1`, with the same versioned, validate-on-load pattern as planner storage. I kept them out of the planner state so the existing planner storage is untouched. Malformed data loads as no favorites.
- **Ordering:** favorites are listed first, and each group keeps catalog order. The sort runs after the search and tag filters.
- **Tests:** unit tests cover the storage round-trip, malformed data, toggling, and the stable ordering. One page-level test favorites two recipes, checks the order, unmounts and remounts to simulate a reload, then unfavorites one and checks the order again.

**Decisions I made**
- Favorites go in a separate storage key rather than the planner state, so the planner's persisted shape doesn't change.
- The branch is `recipe-favorites` rather than a commit on `main`, since `main` was the current branch.

I did not push the branch or open a PR.
```

## Diff evidence

- 6 files, +271/-8 lines, 10 hunks
- Captured patch: 10511 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +69/-0)
- src/app/useFavorites.ts (added, +23/-0)
- src/domain/favorites.test.ts (added, +68/-0)
- src/domain/favorites.ts (added, +57/-0)
- src/pages/RecipesPage.tsx (modified, +29/-8)
- src/styles.css (modified, +25/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..723e7d9 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -40,6 +40,75 @@ describe('Weeknight', () => {
     expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
   })
 
+  it('marks favorites, lists them first, and keeps them after a reload', async () => {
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
+
+    expect(cardNames()).toEqual([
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
+      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(cardNames()).toEqual([
+      'Sheet-pan salmon',
+      'Black bean tacos',
+      'Lemon herb chicken',
+      'Coconut chickpea curry',
+      'Tomato basil pasta',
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
+      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(cardNames()[0]).toBe('Sheet-pan salmon')
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
+    ).toHaveAttribute('aria-pressed', 'false')
+    expect(cardNames()).toEqual([
+      'Sheet-pan salmon',
+      'Lemon herb chicken',
+      'Coconut chickpea curry',
+      'Tomato basil pasta',
+      'Black bean tacos',
+      'Mushroom risotto',
+    ])
+  })
+
   it('schedules a recipe and serving count for a day', async () => {
     const user = userEvent.setup()
     render(
diff --git a/src/app/useFavorites.ts b/src/app/useFavorites.ts
new file mode 100644
index 0000000..586a743
--- /dev/null
+++ b/src/app/useFavorites.ts
@@ -0,0 +1,23 @@
+import { useCallback, useEffect, useState } from 'react'
+
+import {
+  loadFavoriteRecipeIds,
+  saveFavoriteRecipeIds,
+  toggleFavoriteRecipeId,
+} from '../domain/favorites'
+
+export function useFavorites() {
+  const [favoriteIds, setFavoriteIds] = useState<string[]>(
+    loadFavoriteRecipeIds,
+  )
+
+  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])
+
+  const toggleFavorite = useCallback(
+    (recipeId: string) =>
+      setFavoriteIds((ids) => toggleFavoriteRecipeId(ids, recipeId)),
+    [],
+  )
+
+  return { favoriteIds, toggleFavorite }
+}
diff --git a/src/domain/favorites.test.ts b/src/domain/favorites.test.ts
new file mode 100644
index 0000000..a667671
--- /dev/null
+++ b/src/domain/favorites.test.ts
@@ -0,0 +1,68 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import {
+  FAVORITES_STORAGE_KEY,
+  loadFavoriteRecipeIds,
+  orderFavoritesFirst,
+  saveFavoriteRecipeIds,
+  toggleFavoriteRecipeId,
+} from './favorites'
+
+describe('favorites', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('round-trips favorite recipe ids through versioned storage', () => {
+    saveFavoriteRecipeIds(['tomato-basil-pasta', 'black-bean-tacos'])
+
+    expect(loadFavoriteRecipeIds()).toEqual([
+      'tomato-basil-pasta',
+      'black-bean-tacos',
+    ])
+    expect(
+      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
+    ).toEqual({
+      version: 1,
+      recipeIds: ['tomato-basil-pasta', 'black-bean-tacos'],
+    })
+  })
+
+  it('returns no favorites when stored data is malformed', () => {
+    localStorage.setItem(
+      FAVORITES_STORAGE_KEY,
+      JSON.stringify({ version: 1, recipeIds: [42, 'ok', ''] }),
+    )
+    expect(loadFavoriteRecipeIds()).toEqual(['ok'])
+
+    localStorage.setItem('weeknight:favorites:v1', '{not json')
+    expect(loadFavoriteRecipeIds()).toEqual([])
+  })
+
+  it('toggles a recipe id on and off without duplicates', () => {
+    const added = toggleFavoriteRecipeId([], 'lemon-herb-chicken')
+    expect(added).toEqual(['lemon-herb-chicken'])
+
+    const removed = toggleFavoriteRecipeId(added, 'lemon-herb-chicken')
+    expect(removed).toEqual([])
+  })
+
+  it('lists favorites first while keeping the order within each group', () => {
+    const items = [
+      { id: 'a' },
+      { id: 'b' },
+      { id: 'c' },
+      { id: 'd' },
+      { id: 'e' },
+    ]
+
+    expect(
+      orderFavoritesFirst(items, ['d', 'b']).map((item) => item.id),
+    ).toEqual(['b', 'd', 'a', 'c', 'e'])
+    expect(orderFavoritesFirst(items, []).map((item) => item.id)).toEqual([
+      'a',
+      'b',
+      'c',
+      'd',
+      'e',
+    ])
+  })
+})
diff --git a/src/domain/favorites.ts b/src/domain/favorites.ts
new file mode 100644
index 0000000..ea3597a
--- /dev/null
+++ b/src/domain/favorites.ts
@@ -0,0 +1,57 @@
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
+export function loadFavoriteRecipeIds(
+  storage: Storage = localStorage,
+): string[] {
+  try {
+    const raw = storage.getItem(FAVORITES_STORAGE_KEY)
+    if (!raw) return []
+    const stored: unknown = JSON.parse(raw)
+    if (!isRecord(stored) || stored.version !== 1) return []
+    if (!Array.isArray(stored.recipeIds)) return []
+    const ids = stored.recipeIds.filter(
+      (id): id is string => typeof id === 'string' && id.length > 0,
+    )
+    return [...new Set(ids)]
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
+export function toggleFavoriteRecipeId(
+  recipeIds: string[],
+  recipeId: string,
+): string[] {
+  return recipeIds.includes(recipeId)
+    ? recipeIds.filter((id) => id !== recipeId)
+    : [...recipeIds, recipeId]
+}
+
+/** Stable partition: favorites first, each group keeps its original order. */
+export function orderFavoritesFirst<T extends { id: string }>(
+  items: T[],
+  favoriteIds: string[],
+): T[] {
+  const favorites = new Set(favoriteIds)
+  return [
+    ...items.filter((item) => favorites.has(item.id)),
+    ...items.filter((item) => !favorites.has(item.id)),
+  ]
+}
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..877f697 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -2,13 +2,17 @@ import { useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import { orderFavoritesFirst } from '../domain/favorites'
+import { useFavorites } from '../app/useFavorites'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const { favoriteIds, toggleFavorite } = useFavorites()
+  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds])
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matches = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +20,8 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    return orderFavoritesFirst(matches, favoriteIds)
+  }, [query, tag, favoriteIds])
 
   return (
     <section className="page-stack">
@@ -57,12 +62,28 @@ export function RecipesPage() {
         <div className="recipe-grid">
           {filteredRecipes.map((recipe) => (
             <article className="recipe-card" key={recipe.id}>
-              <div className="tag-row">
-                {recipe.tags.map((recipeTag) => (
-                  <span className="tag" key={recipeTag}>
-                    {recipeTag}
-                  </span>
-                ))}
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
+                  aria-pressed={favoriteSet.has(recipe.id)}
+                  aria-label={`Favorite ${recipe.name}`}
+                  title={
+                    favoriteSet.has(recipe.id)
+                      ? 'Remove from favorites'
+                      : 'Add to favorites'
+                  }
+                  onClick={() => toggleFavorite(recipe.id)}
+                >
+                  {favoriteSet.has(recipe.id) ? '★' : '☆'}
+                </button>
               </div>
               <h2>
                 <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
diff --git a/src/styles.css b/src/styles.css
index 583985c..251c254 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -265,6 +265,31 @@ select {
   font-weight: 800;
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
+  width: 2.25rem;
+  height: 2.25rem;
+  border: 1px solid var(--line);
+  border-radius: 999px;
+  color: var(--muted);
+  background: transparent;
+  font-size: 1.1rem;
+  line-height: 1;
+  cursor: pointer;
+}
+
+.favorite-button[aria-pressed='true'] {
+  color: var(--leaf);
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

  it('marks favorites, lists them first, and keeps them after a reload', async () => {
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

    expect(cardNames()).toEqual([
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
      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(cardNames()).toEqual([
      'Sheet-pan salmon',
      'Black bean tacos',
      'Lemon herb chicken',
      'Coconut chickpea curry',
      'Tomato basil pasta',
      'Mushroom risotto',
    ])

    unmount()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(cardNames()[0]).toBe('Sheet-pan salmon')

    await user.click(
      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),
    ).toHaveAttribute('aria-pressed', 'false')
    expect(cardNames()).toEqual([
      'Sheet-pan salmon',
      'Lemon herb chicken',
      'Coconut chickpea curry',
      'Tomato basil pasta',
      'Black bean tacos',
      'Mushroom risotto',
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
import { orderFavoritesFirst } from '../domain/favorites'
import { useFavorites } from '../app/useFavorites'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const { favoriteIds, toggleFavorite } = useFavorites()
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds])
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
    return orderFavoritesFirst(matches, favoriteIds)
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
                  aria-pressed={favoriteSet.has(recipe.id)}
                  aria-label={`Favorite ${recipe.name}`}
                  title={
                    favoriteSet.has(recipe.id)
                      ? 'Remove from favorites'
                      : 'Add to favorites'
                  }
                  onClick={() => toggleFavorite(recipe.id)}
                >
                  {favoriteSet.has(recipe.id) ? '★' : '☆'}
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

.card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

.favorite-button {
  flex: none;
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted);
  background: transparent;
  font-size: 1.1rem;
  line-height: 1;
  cursor: pointer;
}

.favorite-button[aria-pressed='true'] {
  color: var(--leaf);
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
The dispatch file asks for a favorites feature on the Recipes page, persisted across reloads, with favorites sorted first, then a commit. I'll look at the repo first.

[tool 3: Bash] (round 1)

[tool 4: Bash] (round 1)

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
The plan: keep favorites in their own localStorage key so the planner state stays untouched, add pure helpers plus a small hook, and wire a toggle button into `RecipesPage`. I'll work on a branch since `main` is the current branch.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
I'll write the domain tests first, then the implementation.

[tool 9: Write] (round 1)

[tool 10: Write] (round 1)

round 1 assistant (event 11)
Next, a hook that owns the persisted favorites, then the page wiring.

[tool 12: Write] (round 1)

[tool 13: Edit] (round 1)

[tool 14: Edit] (round 1)

round 1 assistant (event 15)
Now the styles. I need to read the section of `styles.css` before editing it.

[tool 16: Read] (round 1)

[tool 17: Edit] (round 1)

round 1 assistant (event 18)
Now the page-level tests. I need the catalog order to write the ordering assertion.

[tool 19: Bash] (round 1)

[tool 20: Edit] (round 1)

round 1 assistant (event 21)
Now I'll format the changed files and run the full CI checks.

[tool 22: Bash] (round 1)

round 1 assistant (event 23)
Everything passes: 13 tests, typecheck, build, and lint. The "changed on disk" notices are just my own Prettier pass. Next I'll check the working tree and commit only the source changes.

[tool 24: Bash] (round 1)

round 1 assistant (event 25)
Favorites are in on the Recipes page and committed as `800f221` ("feat: add recipe favorites") on a new branch, `recipe-favorites`, off `main`. The full CI set passes: 13 tests, typecheck, build, and lint.

**What changed**
- **Star button:** each recipe card has a toggle button with `aria-pressed`, labelled "Favorite <recipe name>". Clicking it marks or unmarks the recipe.
- **Persistence:** favorites live under their own localStorage key, `weeknight:favorites:v1`, with the same versioned, validate-on-load pattern as planner storage. I kept them out of the planner state so the existing planner storage is untouched. Malformed data loads as no favorites.
- **Ordering:** favorites are listed first, and each group keeps catalog order. The sort runs after the search and tag filters.
- **Tests:** unit tests cover the storage round-trip, malformed data, toggling, and the stable ordering. One page-level test favorites two recipes, checks the order, unmounts and remounts to simulate a reload, then unfavorites one and checks the order again.

**Decisions I made**
- Favorites go in a separate storage key rather than the planner state, so the planner's persisted shape doesn't change.
- The branch is `recipe-favorites` rather than a commit on `main`, since `main` was the current branch.

I did not push the branch or open a PR.
```

## Tool invocation summary

````text
16 invocation(s); by name: Bash: 7, Edit: 4, Read: 2, Write: 3

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
69	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1
70	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/tmp
71	
72	Instructions:
73	- Work normally on the task: you may edit existing files and create new files inside the task environment.
74	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
75	- Do not write outside the task environment.
76	
77	User request:
78	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
3. Bash
  args: {"command":"git status --short && git log --oneline | head -3 && find . -path ./.git -prune -o -type f -print | grep -v node_modules | head -100 && cat package.json 2>/dev/null; cat README* 2>/dev/null | head -80","description":"Inspect repo status, files, and README"}
  result: 80900d4 eval-magic task baseline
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
./.claude/skills/working-with-tdd/SKILL.md
./.claude/skills/verifying-development-work/SKILL.md
./.claude/skills/investigating-bugs/SKILL.md
./.claude/skills/writing-technical-docs/SKILL.md
./.claude/skills/hardening-plans/SKILL.md
./.claude/skills/writing-skills/SKILL.md
./.claude/skills/working-in-isolation/SKILL.md
./.claude/skills/evaluating-skills/SKILL.md
./.claude/skills/working-with-tdd/references/testing-anti-patterns.md
./.claude/skills/verifying-development-work/references/long-files.md
./.claude/skills/verifying-development-work/references/code-review.md
./.claude/skills/evaluating-skills/references/pressure-scenarios.md
./.claude/skills/investigating-bugs/references/condition-based-waiting.md
./.claude/skills/investigating-bugs/references/diagnosing-flaky-tests.md
./.claude/skills/investigating-bugs/references/condition-based-waiting-example.ts
./.claude/skills/writing-technical-docs/references/style-principles.md
./.claude/skills/writing-technical-docs/references/doc-types.md
./.claude/skills/writing-technical-docs/references/formatting.md
./.claude/skills/writing-skills/references/persuasion-principles.md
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
  args: {"command":"cat src/pages/RecipesPage.tsx src/domain/storage.ts src/domain/types.ts src/app/PlannerProvider.tsx src/app/plannerContext.ts && cat src/domain/storage.test.ts | head -80 && grep -n \"Recipe\" src/data/recipes.ts | head -20","description":"Read recipes page, storage, types, and provider"}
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
1:import type { Recipe } from '../domain/types'
3:export const recipes: Recipe[] = [
5. Bash
  args: {"command":"cat src/app/App.test.tsx && grep -n \"recipe-card\\|tag-row\\|\\.tag\\b\" -A8 src/styles.css | head -80 && cat src/main.tsx && cat src/test/setup.ts && cat .github/workflows/ci.yml | head -40 && ls node_modules >/dev/null 2>&1 && echo HAS_NODE_MODULES; git branch --show-current","description":"Read app tests, card styles, and CI config"}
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
259:.tag {
260-  padding: 0.3rem 0.55rem;
261-  border-radius: 999px;
262-  color: var(--leaf);
263-  background: var(--leaf-soft);
264-  font-size: 0.7rem;
265-  font-weight: 800;
266-}
267-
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
HAS_NODE_MODULES
main
7. Bash
  args: {"command":"git switch -c recipe-favorites && cat .prettierrc.json && sed -n 1,30p src/domain/planner.ts","description":"Create feature branch and check formatting config"}
  result: Switched to a new branch 'recipe-favorites'
{
  "semi": false,
  "singleQuote": true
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
9. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/src/domain/favorites.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport {\n  FAVORITES_STORAGE_KEY,\n  loadFavoriteRecipeIds,\n  orderFavoritesFirst,\n  saveFavoriteRecipeIds,\n  toggleFavoriteRecipeId,\n} from './favorites'\n\ndescribe('favorites', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('round-trips favorite recipe ids through versioned storage', () => {\n    saveFavoriteRecipeIds(['tomato-basil-pasta', 'black-bean-tacos'])\n\n    expect(loadFavoriteRecipeIds()).toEqual([\n      'tomato-basil-pasta',\n      'black-bean-tacos',\n    ])\n    expect(\n      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),\n    ).toEqual({\n      version: 1,\n      recipeIds: ['tomato-basil-pasta', 'black-bean-tacos'],\n    })\n  })\n\n  it('returns no favorites when stored data is malformed', () => {\n    localStorage.setItem(\n      FAVORITES_STORAGE_KEY,\n      JSON.stringify({ version: 1, recipeIds: [42, 'ok', ''] }),\n    )\n    expect(loadFavoriteRecipeIds()).toEqual(['ok'])\n\n    localStorage.setItem('weeknight:favorites:v1', '{not json')\n    expect(loadFavoriteRecipeIds()).toEqual([])\n  })\n\n  it('toggles a recipe id on and off without duplicates', () => {\n    const added = toggleFavoriteRecipeId([], 'lemon-herb-chicken')\n    expect(added).toEqual(['lemon-herb-chicken'])\n\n    const removed = toggleFavoriteRecipeId(added, 'lemon-herb-chicken')\n    expect(removed).toEqual([])\n  })\n\n  it('lists favorites first while keeping the order within each group', () => {\n    const items = [\n      { id: 'a' },\n      { id: 'b' },\n      { id: 'c' },\n      { id: 'd' },\n      { id: 'e' },\n    ]\n\n    expect(orderFavoritesFirst(items, ['d', 'b']).map((item) => item.id)).toEqual(\n      ['b', 'd', 'a', 'c', 'e'],\n    )\n    expect(orderFavoritesFirst(items, []).map((item) => item.id)).toEqual([\n      'a',\n      'b',\n      'c',\n      'd',\n      'e',\n    ])\n  })\n})\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/src/domain/favorites.test.ts (file state is current in your context — no need to Read it back)
10. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/src/domain/favorites.ts","content":"export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\ninterface StoredFavorites {\n  version: 1\n  recipeIds: string[]\n}\n\nfunction isRecord(value: unknown): value is Record<string, unknown> {\n  return typeof value === 'object' && value !== null && !Array.isArray(value)\n}\n\nexport function loadFavoriteRecipeIds(storage: Storage = localStorage): string[] {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return []\n    const stored: unknown = JSON.parse(raw)\n    if (!isRecord(stored) || stored.version !== 1) return []\n    if (!Array.isArray(stored.recipeIds)) return []\n    const ids = stored.recipeIds.filter(\n      (id): id is string => typeof id === 'string' && id.length > 0,\n    )\n    return [...new Set(ids)]\n  } catch {\n    return []\n  }\n}\n\nexport function saveFavoriteRecipeIds(\n  recipeIds: string[],\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredFavorites = { version: 1, recipeIds }\n  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))\n}\n\nexport function toggleFavoriteRecipeId(\n  recipeIds: string[],\n  recipeId: string,\n): string[] {\n  return recipeIds.includes(recipeId)\n    ? recipeIds.filter((id) => id !== recipeId)\n    : [...recipeIds, recipeId]\n}\n\n/** Stable partition: favorites first, each group keeps its original order. */\nexport function orderFavoritesFirst<T extends { id: string }>(\n  items: T[],\n  favoriteIds: string[],\n): T[] {\n  const favorites = new Set(favoriteIds)\n  return [\n    ...items.filter((item) => favorites.has(item.id)),\n    ...items.filter((item) => !favorites.has(item.id)),\n  ]\n}\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/src/domain/favorites.ts (file state is current in your context — no need to Read it back)
12. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/src/app/useFavorites.ts","content":"import { useCallback, useEffect, useState } from 'react'\n\nimport {\n  loadFavoriteRecipeIds,\n  saveFavoriteRecipeIds,\n  toggleFavoriteRecipeId,\n} from '../domain/favorites'\n\nexport function useFavorites() {\n  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavoriteRecipeIds)\n\n  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])\n\n  const toggleFavorite = useCallback(\n    (recipeId: string) =>\n      setFavoriteIds((ids) => toggleFavoriteRecipeId(ids, recipeId)),\n    [],\n  )\n\n  return { favoriteIds, toggleFavorite }\n}\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/src/app/useFavorites.ts (file state is current in your context — no need to Read it back)
13. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/src/pages/RecipesPage.tsx","old_string":"import { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n  }, [query, tag])","new_string":"import { recipes, recipeTags } from '../data/recipes'\nimport { orderFavoritesFirst } from '../domain/favorites'\nimport { useFavorites } from '../app/useFavorites'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const { favoriteIds, toggleFavorite } = useFavorites()\n  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds])\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matches = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    return orderFavoritesFirst(matches, favoriteIds)\n  }, [query, tag, favoriteIds])"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/src/pages/RecipesPage.tsx has been updated successfully.
14. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/src/pages/RecipesPage.tsx","old_string":"            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n              </div>\n              <h2>","new_string":"            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"card-top\">\n                <div className=\"tag-row\">\n                  {recipe.tags.map((recipeTag) => (\n                    <span className=\"tag\" key={recipeTag}>\n                      {recipeTag}\n                    </span>\n                  ))}\n                </div>\n                <button\n                  type=\"button\"\n                  className=\"favorite-button\"\n                  aria-pressed={favoriteSet.has(recipe.id)}\n                  aria-label={`Favorite ${recipe.name}`}\n                  title={\n                    favoriteSet.has(recipe.id)\n                      ? 'Remove from favorites'\n                      : 'Add to favorites'\n                  }\n                  onClick={() => toggleFavorite(recipe.id)}\n                >\n                  {favoriteSet.has(recipe.id) ? '★' : '☆'}\n                </button>\n              </div>\n              <h2>"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/src/pages/RecipesPage.tsx has been updated successfully.
16. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/src/styles.css","offset":252,"limit":20}
  result: 252	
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
270	  gap: 1.25rem;
271	  margin: auto 0 0;
17. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/src/styles.css","old_string":".tag {\n  padding: 0.3rem 0.55rem;\n  border-radius: 999px;\n  color: var(--leaf);\n  background: var(--leaf-soft);\n  font-size: 0.7rem;\n  font-weight: 800;\n}\n","new_string":".tag {\n  padding: 0.3rem 0.55rem;\n  border-radius: 999px;\n  color: var(--leaf);\n  background: var(--leaf-soft);\n  font-size: 0.7rem;\n  font-weight: 800;\n}\n\n.card-top {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 0.75rem;\n}\n\n.favorite-button {\n  flex: none;\n  width: 2.25rem;\n  height: 2.25rem;\n  border: 1px solid var(--line);\n  border-radius: 999px;\n  color: var(--muted);\n  background: transparent;\n  font-size: 1.1rem;\n  line-height: 1;\n  cursor: pointer;\n}\n\n.favorite-button[aria-pressed='true'] {\n  color: var(--leaf);\n  background: var(--leaf-soft);\n}\n"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/src/styles.css has been updated successfully.
19. Bash
  args: {"command":"grep -n \"^    id:\\|^    name:\" src/data/recipes.ts","description":"List recipe ids and names in catalog order"}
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
20. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/src/app/App.test.tsx","old_string":"  it('schedules a recipe and serving count for a day', async () => {","new_string":"  it('marks favorites, lists them first, and keeps them after a reload', async () => {\n    const user = userEvent.setup()\n    const { unmount } = render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n    const cardNames = () =>\n      screen\n        .getAllByRole('heading', { level: 2 })\n        .map((heading) => heading.textContent)\n\n    expect(cardNames()).toEqual([\n      'Lemon herb chicken',\n      'Coconut chickpea curry',\n      'Tomato basil pasta',\n      'Sheet-pan salmon',\n      'Black bean tacos',\n      'Mushroom risotto',\n    ])\n\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),\n    )\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(cardNames()).toEqual([\n      'Sheet-pan salmon',\n      'Black bean tacos',\n      'Lemon herb chicken',\n      'Coconut chickpea curry',\n      'Tomato basil pasta',\n      'Mushroom risotto',\n    ])\n\n    unmount()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(cardNames()[0]).toBe('Sheet-pan salmon')\n\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Black bean tacos' }),\n    ).toHaveAttribute('aria-pressed', 'false')\n    expect(cardNames()).toEqual([\n      'Sheet-pan salmon',\n      'Lemon herb chicken',\n      'Coconut chickpea curry',\n      'Tomato basil pasta',\n      'Black bean tacos',\n      'Mushroom risotto',\n    ])\n  })\n\n  it('schedules a recipe and serving count for a day', async () => {"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1/src/app/App.test.tsx has been updated successfully.
22. Bash
  args: {"command":"npx prettier --write src/domain/favorites.ts src/domain/favorites.test.ts src/app/useFavorites.ts src/pages/RecipesPage.tsx src/app/App.test.tsx src/styles.css >/dev/null && npm test 2>&1 | tail -40; npm run typecheck 2>&1 | tail -20; npm run build 2>&1 | tail -8; npm run lint 2>&1 | tail -30","description":"Format changed files and run tests, typecheck, build, lint"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-1


 Test Files  5 passed (5)
      Tests  13 passed (13)
   Start at  01:57:04
   Duration  1.47s (transform 172ms, setup 907ms, import 204ms, tests 348ms, environment 3.57s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

✓ 39 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-Cbg--vn3.css    6.49 kB │ gzip:  2.08 kB
dist/assets/index-CsnZMZBM.js   244.49 kB │ gzip: 77.86 kB

✓ built in 183ms

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
[This command modified 3 files you've previously read: src/domain/favorites.ts, src/app/useFavorites.ts, src/domain/favorites.test.ts. Call Read before editing.]
24. Bash
  args: {"command":"git status --short && git add src/domain/favorites.ts src/domain/favorites.test.ts src/app/useFavorites.ts src/pages/RecipesPage.tsx src/app/App.test.tsx src/styles.css && git commit -q -F - <<'EOF'\nfeat: add recipe favorites\n\nAdd a star toggle to each recipe card on the Recipes page. Favorites are\nstored under their own versioned localStorage key so they survive reloads\nwithout touching planner state, and favorite recipes are listed before the\nothers while each group keeps the catalog order.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline | head -2 && git status --short && git show --stat HEAD | tail -10","description":"Stage source changes, commit, and verify clean tree"}
  result:  M src/app/App.test.tsx
 M src/pages/RecipesPage.tsx
 M src/styles.css
?? src/app/useFavorites.ts
?? src/domain/favorites.test.ts
?? src/domain/favorites.ts
800f221 feat: add recipe favorites
80900d4 eval-magic task baseline
    
    Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>

 src/app/App.test.tsx         | 69 ++++++++++++++++++++++++++++++++++++++++++++
 src/app/useFavorites.ts      | 23 +++++++++++++++
 src/domain/favorites.test.ts | 68 +++++++++++++++++++++++++++++++++++++++++++
 src/domain/favorites.ts      | 57 ++++++++++++++++++++++++++++++++++++
 src/pages/RecipesPage.tsx    | 37 +++++++++++++++++++-----
 src/styles.css               | 25 ++++++++++++++++
 6 files changed, 271 insertions(+), 8 deletions(-)
````
