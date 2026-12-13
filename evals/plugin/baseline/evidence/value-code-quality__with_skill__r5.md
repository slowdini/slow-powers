# Judge evidence bundle

- Evidence bytes: 91005
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-code-quality`
- Status: `completed`
- Timing: 84968 ms; tokens: 1030060
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-5/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-5/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-5/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-5/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
```

## `final_message`

```text
Favorites are on the Recipes page and committed to a new branch, `recipe-favorites`, as `24bb2fd feat: add recipe favorites`. Tests, typecheck, lint, and build all pass.

**What changed**
- Each recipe card has a star button (`aria-pressed`, labelled "Favorite <name>"). Clicking it marks or unmarks the recipe.
- Favorites are saved in local storage under `weeknight:favorites:v1`, using the same versioned, validated pattern as the planner storage. Malformed or unreadable data loads as no favorites.
- Favorites are listed first, and the catalog order is kept within each group. Search and tag filters apply before the ordering.
- The new logic is in `src/domain/favorites.ts`. The page change is in `src/pages/RecipesPage.tsx`, and there is a small `.favorite-button` style in `src/styles.css`.

**How I verified it**
- I used TDD. I wrote the storage and ordering tests and an app-level test (star, reorder, remount to simulate a reload, unstar) and watched them fail before implementing.
- Final results on the committed code: 17 tests pass (8 existing and 9 new), and typecheck, lint, and build exit 0.
- The review found no behavior bugs, and no file is over 500 lines.

**Choices I made**
- I used a separate storage key rather than adding favorites to the planner state, so the planner's stored format is unchanged.
- Favorite ids that no longer match a recipe are kept in storage but ignored when sorting.
- The star sits at the end of the tag row, so it may wrap onto a second line on narrow screens when a card has many tags. I didn't check this in a browser.

**Not done**
- I didn't push or open a PR. Your options are to merge into `main`, push and open a PR, leave the branch as is, or discard it. Tell me which you want.
- A git remote operation was blocked by a hook, so I didn't fetch from origin before branching from local `main`. The branch is based on the local `main` at `0d4af87`.
```

## Diff evidence

- 5 files, +267/-27 lines, 11 hunks
- Captured patch: 10856 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +52/-0)
- src/domain/favorites.test.ts (added, +96/-0)
- src/domain/favorites.ts (added, +57/-0)
- src/pages/RecipesPage.tsx (modified, +50/-27)
- src/styles.css (modified, +12/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..8280955 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -40,6 +40,58 @@ describe('Weeknight', () => {
     expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
   })
 
+  it('stars recipes, lists favorites first, and keeps them after a reload', async () => {
+    const user = userEvent.setup()
+    const { unmount } = render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+    const cardTitles = () =>
+      screen
+        .getAllByRole('heading', { level: 2 })
+        .map((heading) => heading.textContent)
+    const originalOrder = cardTitles()
+    const star = 'Favorite Lemon herb chicken'
+
+    expect(screen.getByRole('button', { name: star })).toHaveAttribute(
+      'aria-pressed',
+      'false',
+    )
+
+    await user.click(screen.getByRole('button', { name: star }))
+
+    expect(screen.getByRole('button', { name: star })).toHaveAttribute(
+      'aria-pressed',
+      'true',
+    )
+    expect(cardTitles()[0]).toBe('Lemon herb chicken')
+    expect(cardTitles().slice(1)).toEqual(
+      originalOrder.filter((title) => title !== 'Lemon herb chicken'),
+    )
+
+    unmount()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    expect(screen.getByRole('button', { name: star })).toHaveAttribute(
+      'aria-pressed',
+      'true',
+    )
+    expect(cardTitles()[0]).toBe('Lemon herb chicken')
+
+    await user.click(screen.getByRole('button', { name: star }))
+
+    expect(screen.getByRole('button', { name: star })).toHaveAttribute(
+      'aria-pressed',
+      'false',
+    )
+    expect(cardTitles()).toEqual(originalOrder)
+  })
+
   it('schedules a recipe and serving count for a day', async () => {
     const user = userEvent.setup()
     render(
diff --git a/src/domain/favorites.test.ts b/src/domain/favorites.test.ts
new file mode 100644
index 0000000..47c4ada
--- /dev/null
+++ b/src/domain/favorites.test.ts
@@ -0,0 +1,96 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import type { Recipe } from './types'
+import {
+  FAVORITES_STORAGE_KEY,
+  loadFavoriteIds,
+  orderFavoritesFirst,
+  saveFavoriteIds,
+  toggleFavoriteId,
+} from './favorites'
+
+function recipe(id: string): Recipe {
+  return {
+    id,
+    name: id,
+    summary: '',
+    servings: 2,
+    prepMinutes: 5,
+    cookMinutes: 10,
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
+    saveFavoriteIds(['tomato-pasta', 'chickpea-bowl'])
+
+    expect(loadFavoriteIds()).toEqual(['tomato-pasta', 'chickpea-bowl'])
+    expect(
+      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
+    ).toEqual({ version: 1, favoriteIds: ['tomato-pasta', 'chickpea-bowl'] })
+  })
+
+  it('returns no favorites when stored data is malformed', () => {
+    localStorage.setItem(
+      FAVORITES_STORAGE_KEY,
+      JSON.stringify({ version: 1, favoriteIds: [42, null] }),
+    )
+
+    expect(loadFavoriteIds()).toEqual([])
+  })
+
+  it('returns no favorites when storage is not valid JSON', () => {
+    localStorage.setItem(FAVORITES_STORAGE_KEY, '{not json')
+
+    expect(loadFavoriteIds()).toEqual([])
+  })
+})
+
+describe('toggleFavoriteId', () => {
+  it('adds an id that is not yet a favorite', () => {
+    expect(toggleFavoriteId(['a'], 'b')).toEqual(['a', 'b'])
+  })
+
+  it('removes an id that is already a favorite', () => {
+    expect(toggleFavoriteId(['a', 'b'], 'a')).toEqual(['b'])
+  })
+})
+
+describe('orderFavoritesFirst', () => {
+  it('lists favorites first and keeps the original order within each group', () => {
+    const recipes = [
+      recipe('a'),
+      recipe('b'),
+      recipe('c'),
+      recipe('d'),
+      recipe('e'),
+    ]
+
+    const ordered = orderFavoritesFirst(recipes, ['d', 'b'])
+
+    expect(ordered.map((r) => r.id)).toEqual(['b', 'd', 'a', 'c', 'e'])
+  })
+
+  it('returns the catalog order unchanged when there are no favorites', () => {
+    const recipes = [recipe('a'), recipe('b')]
+
+    expect(orderFavoritesFirst(recipes, []).map((r) => r.id)).toEqual([
+      'a',
+      'b',
+    ])
+  })
+
+  it('ignores favorite ids that do not match a recipe', () => {
+    const recipes = [recipe('a'), recipe('b')]
+
+    expect(orderFavoritesFirst(recipes, ['gone']).map((r) => r.id)).toEqual([
+      'a',
+      'b',
+    ])
+  })
+})
diff --git a/src/domain/favorites.ts b/src/domain/favorites.ts
new file mode 100644
index 0000000..74dad4d
--- /dev/null
+++ b/src/domain/favorites.ts
@@ -0,0 +1,57 @@
+import type { Recipe } from './types'
+
+export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'
+
+interface StoredFavorites {
+  version: 1
+  favoriteIds: string[]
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
+      !Array.isArray(stored.favoriteIds) ||
+      !stored.favoriteIds.every((id) => typeof id === 'string')
+    ) {
+      return []
+    }
+    return stored.favoriteIds
+  } catch {
+    return []
+  }
+}
+
+export function saveFavoriteIds(
+  favoriteIds: string[],
+  storage: Storage = localStorage,
+): void {
+  const stored: StoredFavorites = { version: 1, favoriteIds }
+  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))
+}
+
+export function toggleFavoriteId(favoriteIds: string[], id: string): string[] {
+  return favoriteIds.includes(id)
+    ? favoriteIds.filter((favoriteId) => favoriteId !== id)
+    : [...favoriteIds, id]
+}
+
+export function orderFavoritesFirst(
+  recipes: Recipe[],
+  favoriteIds: string[],
+): Recipe[] {
+  const favorites = new Set(favoriteIds)
+  const isFavorite = (recipe: Recipe) => favorites.has(recipe.id)
+  return [
+    ...recipes.filter(isFavorite),
+    ...recipes.filter((recipe) => !isFavorite(recipe)),
+  ]
+}
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..ed041bc 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,14 +1,22 @@
-import { useMemo, useState } from 'react'
+import { useEffect, useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import {
+  loadFavoriteIds,
+  orderFavoritesFirst,
+  saveFavoriteIds,
+  toggleFavoriteId,
+} from '../domain/favorites'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavoriteIds)
+  useEffect(() => saveFavoriteIds(favoriteIds), [favoriteIds])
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
+    return orderFavoritesFirst(matching, favoriteIds)
+  }, [query, tag, favoriteIds])
 
   return (
     <section className="page-stack">
@@ -55,31 +64,45 @@ export function RecipesPage() {
 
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
+                    onClick={() =>
+                      setFavoriteIds((ids) => toggleFavoriteId(ids, recipe.id))
+                    }
+                  >
+                    {isFavorite ? '★' : '☆'}
+                  </button>
                 </div>
-                <div>
-                  <dt>Serves</dt>
-                  <dd>{recipe.servings}</dd>
-                </div>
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
index 583985c..042b191 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -254,6 +254,18 @@ select {
   display: flex;
   flex-wrap: wrap;
   gap: 0.35rem;
+  align-items: center;
+}
+
+.favorite-button {
+  margin-left: auto;
+  padding: 0.1rem 0.45rem;
+  border: 0;
+  background: none;
+  color: var(--leaf);
+  font-size: 1.25rem;
+  line-height: 1;
+  cursor: pointer;
 }
 
 .tag {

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

  it('stars recipes, lists favorites first, and keeps them after a reload', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )
    const cardTitles = () =>
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)
    const originalOrder = cardTitles()
    const star = 'Favorite Lemon herb chicken'

    expect(screen.getByRole('button', { name: star })).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    await user.click(screen.getByRole('button', { name: star }))

    expect(screen.getByRole('button', { name: star })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(cardTitles()[0]).toBe('Lemon herb chicken')
    expect(cardTitles().slice(1)).toEqual(
      originalOrder.filter((title) => title !== 'Lemon herb chicken'),
    )

    unmount()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByRole('button', { name: star })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(cardTitles()[0]).toBe('Lemon herb chicken')

    await user.click(screen.getByRole('button', { name: star }))

    expect(screen.getByRole('button', { name: star })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(cardTitles()).toEqual(originalOrder)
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
  orderFavoritesFirst,
  saveFavoriteIds,
  toggleFavoriteId,
} from '../domain/favorites'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavoriteIds)
  useEffect(() => saveFavoriteIds(favoriteIds), [favoriteIds])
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
    return orderFavoritesFirst(matching, favoriteIds)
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
                    onClick={() =>
                      setFavoriteIds((ids) => toggleFavoriteId(ids, recipe.id))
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
  align-items: center;
}

.favorite-button {
  margin-left: auto;
  padding: 0.1rem 0.45rem;
  border: 0;
  background: none;
  color: var(--leaf);
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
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
The dispatch file contains the task: add favorites to the Recipes page, persist them across reloads, sort favorites first, and commit. Before changing files I'll check the repo layout and the relevant skills.

[tool 3: Bash] (round 1)

[tool 4: Bash] (round 1)

[tool 5: Skill] (round 1)

[tool 6: Skill] (round 1)

round 1 assistant (event 7)
I'm on `main` with a clean tree, so the isolation rule says to branch before touching anything. I'll check the remote and worktrees, then create the branch and get a baseline.

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
The hook blocked the command because it included a git remote operation. I'll run the local steps without it.

[tool 10: Bash] (round 1)

round 1 assistant (event 11)
Baseline is green: 8 tests, typecheck, lint, and build all pass. Next is TDD. I'll start with a failing test for a favorites module that covers storage round-trip, malformed data, and the stable favorites-first ordering.

[tool 12: Write] (round 1)

[tool 13: Bash] (round 1)

round 1 assistant (event 14)
The tests fail for the expected reason: the module doesn't exist yet. Next I'll write the minimal implementation.

[tool 15: Write] (round 1)

round 1 assistant (event 16)
Next I'll wire this into the Recipes page. First I'll check how the existing app-level test renders the app, so the new UI test matches it.

[tool 17: Bash] (round 1)

round 1 assistant (event 18)
I'll add an app-level test first: star a recipe, check it moves to the top, reload by remounting, and confirm it's still there and can be unstarred.

[tool 19: Edit] (round 1)

[tool 20: Bash] (round 1)

round 1 assistant (event 21)
The new test fails for the expected reason: there's no star button yet. Now I'll implement the page change.

[tool 22: Edit] (round 1)

[tool 23: Edit] (round 1)

[tool 24: Edit] (round 1)

[tool 25: Read] (round 1)

round 1 assistant (event 26)
I'll add a small style for the star button, then run the full check suite.

[tool 27: Edit] (round 1)

[tool 28: Bash] (round 1)

round 1 assistant (event 29)
All 17 tests pass (8 baseline plus 9 new), and typecheck, lint, and build are green. The "changed on disk" notice is from my own Prettier run reformatting those two files. Before committing, the TDD skill requires the verification step, so I'll load it and review the diff.

[tool 30: Skill] (round 1)

[tool 31: Bash] (round 1)

round 1 assistant (event 32)
Before I hand anything back, I have to read the code-review reference and review the full diff, not just the summary.

[tool 33: Bash] (round 1)

round 1 assistant (event 34)
The review turned up no behavior bugs to fix. I checked the star button's wrapping in the tag row, stale ids in storage, and the comments, and nothing needs a code change. No file is over 500 lines. Behavior is frozen, so I'll run the full suite once more with exit codes, then commit.

[tool 35: Bash] (round 1)

round 1 assistant (event 36)
The hook blocked writing to `/tmp`. I'll drop the redirect and capture the exit codes directly.

[tool 37: Bash] (round 1)

round 1 assistant (event 38)
Typecheck, lint, and build exit 0. My test exit code was lost because `PIPESTATUS` doesn't exist in zsh, so I'll re-capture it while committing. I'll stage only the feature files.

[tool 39: Bash] (round 1)

round 1 assistant (event 40)
Favorites are on the Recipes page and committed to a new branch, `recipe-favorites`, as `24bb2fd feat: add recipe favorites`. Tests, typecheck, lint, and build all pass.

**What changed**
- Each recipe card has a star button (`aria-pressed`, labelled "Favorite <name>"). Clicking it marks or unmarks the recipe.
- Favorites are saved in local storage under `weeknight:favorites:v1`, using the same versioned, validated pattern as the planner storage. Malformed or unreadable data loads as no favorites.
- Favorites are listed first, and the catalog order is kept within each group. Search and tag filters apply before the ordering.
- The new logic is in `src/domain/favorites.ts`. The page change is in `src/pages/RecipesPage.tsx`, and there is a small `.favorite-button` style in `src/styles.css`.

**How I verified it**
- I used TDD. I wrote the storage and ordering tests and an app-level test (star, reorder, remount to simulate a reload, unstar) and watched them fail before implementing.
- Final results on the committed code: 17 tests pass (8 existing and 9 new), and typecheck, lint, and build exit 0.
- The review found no behavior bugs, and no file is over 500 lines.

**Choices I made**
- I used a separate storage key rather than adding favorites to the planner state, so the planner's stored format is unchanged.
- Favorite ids that no longer match a recipe are kept in storage but ignored when sorting.
- The star sits at the end of the tag row, so it may wrap onto a second line on narrow screens when a card has many tags. I didn't check this in a browser.

**Not done**
- I didn't push or open a PR. Your options are to merge into `main`, push and open a PR, leave the branch as is, or discard it. Tell me which you want.
- A git remote operation was blocked by a hook, so I didn't fetch from origin before branching from local `main`. The branch is based on the local `main` at `0d4af87`.
```

## Tool invocation summary

````text
25 invocation(s); by name: Bash: 13, Edit: 5, Read: 2, Skill: 3, Write: 2

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
69	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5
70	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/tmp
71	
72	Instructions:
73	- Work normally on the task: you may edit existing files and create new files inside the task environment.
74	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
75	- Do not write outside the task environment.
76	
77	User request:
78	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
3. Bash
  args: {"command":"git status --short && git branch --show-current && git log --oneline -3 && find . -path ./node_modules -prune -o -path ./.git -prune -o -type f -print | grep -v '^./.eval-magic' | head -100 && cat package.json 2>/dev/null; cat README.md 2>/dev/null | head -80","description":"Inspect repo status, files, and docs"}
  result: main
0d4af87 eval-magic task baseline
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
./.claude/settings.local.json
./src/main.tsx
./src/styles.css
./src/responsive.css
./src/vite-env.d.ts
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
./.claude/skills/working-with-tdd/SKILL.md
./.claude/skills/verifying-development-work/SKILL.md
./.claude/skills/investigating-bugs/SKILL.md
./.claude/skills/writing-technical-docs/SKILL.md
./.claude/skills/hardening-plans/SKILL.md
./.claude/skills/writing-skills/SKILL.md
./.claude/skills/working-in-isolation/SKILL.md
./.claude/skills/evaluating-skills/SKILL.md
./.claude/skills/evaluating-skills/references/pressure-scenarios.md
./.claude/skills/working-with-tdd/references/testing-anti-patterns.md
./.claude/skills/verifying-development-work/references/long-files.md
./.claude/skills/verifying-development-work/references/code-review.md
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
  args: {"command":"cat src/pages/RecipesPage.tsx && echo ---- && cat src/domain/storage.ts && echo ---- && cat src/domain/types.ts && echo ---- && cat src/app/PlannerProvider.tsx && echo ---- && cat src/app/plannerContext.ts && echo ---- && cat src/domain/storage.test.ts | head -80","description":"Read recipes page and storage code"}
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
----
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
5. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
6. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
8. Bash
  args: {"command":"git remote -v; git worktree list; git fetch origin 2>&1 | tail -2; git switch --no-track --create recipe-favorites && git branch --show-current && (npm ci 2>&1 | tail -3) && npm test 2>&1 | tail -6; npm run typecheck 2>&1 | tail -3; npm run lint 2>&1 | tail -4; npm run build 2>&1 | tail -3","description":"Create branch, install deps, run baseline checks"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (git remote operation) — runs outside the eval sandbox
10. Bash
  args: {"command":"git worktree list && git switch --no-track --create recipe-favorites && git branch --show-current && (npm ci 2>&1 | tail -3) && npm test 2>&1 | tail -6; npm run typecheck 2>&1 | tail -3; npm run lint 2>&1 | tail -4; npm run build 2>&1 | tail -3","description":"Create feature branch, install deps, run baseline checks"}
  result: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5 0d4af87 [main]
Switched to a new branch 'recipe-favorites'
recipe-favorites
  npm audit fix --force

Run `npm audit` for details.

 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  01:57:30
   Duration  908ms (transform 128ms, setup 333ms, import 107ms, tests 263ms, environment 1.57s)

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
dist/assets/index-DAej8gvo.js   243.37 kB │ gzip: 77.58 kB

✓ built in 213ms
12. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/src/domain/favorites.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport type { Recipe } from './types'\nimport {\n  FAVORITES_STORAGE_KEY,\n  loadFavoriteIds,\n  orderFavoritesFirst,\n  saveFavoriteIds,\n  toggleFavoriteId,\n} from './favorites'\n\nfunction recipe(id: string): Recipe {\n  return {\n    id,\n    name: id,\n    summary: '',\n    servings: 2,\n    prepMinutes: 5,\n    cookMinutes: 10,\n    tags: [],\n    ingredients: [],\n    instructions: [],\n  }\n}\n\ndescribe('favorites storage', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('round-trips a versioned list of favorite recipe ids', () => {\n    saveFavoriteIds(['tomato-pasta', 'chickpea-bowl'])\n\n    expect(loadFavoriteIds()).toEqual(['tomato-pasta', 'chickpea-bowl'])\n    expect(\n      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),\n    ).toEqual({ version: 1, favoriteIds: ['tomato-pasta', 'chickpea-bowl'] })\n  })\n\n  it('returns no favorites when stored data is malformed', () => {\n    localStorage.setItem(\n      FAVORITES_STORAGE_KEY,\n      JSON.stringify({ version: 1, favoriteIds: [42, null] }),\n    )\n\n    expect(loadFavoriteIds()).toEqual([])\n  })\n\n  it('returns no favorites when storage is not valid JSON', () => {\n    localStorage.setItem(FAVORITES_STORAGE_KEY, '{not json')\n\n    expect(loadFavoriteIds()).toEqual([])\n  })\n})\n\ndescribe('toggleFavoriteId', () => {\n  it('adds an id that is not yet a favorite', () => {\n    expect(toggleFavoriteId(['a'], 'b')).toEqual(['a', 'b'])\n  })\n\n  it('removes an id that is already a favorite', () => {\n    expect(toggleFavoriteId(['a', 'b'], 'a')).toEqual(['b'])\n  })\n})\n\ndescribe('orderFavoritesFirst', () => {\n  it('lists favorites first and keeps the original order within each group', () => {\n    const recipes = [\n      recipe('a'),\n      recipe('b'),\n      recipe('c'),\n      recipe('d'),\n      recipe('e'),\n    ]\n\n    const ordered = orderFavoritesFirst(recipes, ['d', 'b'])\n\n    expect(ordered.map((r) => r.id)).toEqual(['b', 'd', 'a', 'c', 'e'])\n  })\n\n  it('returns the catalog order unchanged when there are no favorites', () => {\n    const recipes = [recipe('a'), recipe('b')]\n\n    expect(orderFavoritesFirst(recipes, []).map((r) => r.id)).toEqual([\n      'a',\n      'b',\n    ])\n  })\n\n  it('ignores favorite ids that do not match a recipe', () => {\n    const recipes = [recipe('a'), recipe('b')]\n\n    expect(orderFavoritesFirst(recipes, ['gone']).map((r) => r.id)).toEqual([\n      'a',\n      'b',\n    ])\n  })\n})\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/src/domain/favorites.test.ts (file state is current in your context — no need to Read it back)
13. Bash
  args: {"command":"npx vitest run src/domain/favorites.test.ts 2>&1 | grep -E \"Cannot find|Error|FAIL|Tests \" | head -5","description":"Run favorites tests to confirm they fail"}
  result:  FAIL  src/domain/favorites.test.ts [ src/domain/favorites.test.ts ]
Error: Failed to resolve import "./favorites" from "src/domain/favorites.test.ts". Does the file exist?
      Tests  no tests
15. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/src/domain/favorites.ts","content":"import type { Recipe } from './types'\n\nexport const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\ninterface StoredFavorites {\n  version: 1\n  favoriteIds: string[]\n}\n\nfunction isRecord(value: unknown): value is Record<string, unknown> {\n  return typeof value === 'object' && value !== null && !Array.isArray(value)\n}\n\nexport function loadFavoriteIds(storage: Storage = localStorage): string[] {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return []\n    const stored: unknown = JSON.parse(raw)\n    if (\n      !isRecord(stored) ||\n      stored.version !== 1 ||\n      !Array.isArray(stored.favoriteIds) ||\n      !stored.favoriteIds.every((id) => typeof id === 'string')\n    ) {\n      return []\n    }\n    return stored.favoriteIds\n  } catch {\n    return []\n  }\n}\n\nexport function saveFavoriteIds(\n  favoriteIds: string[],\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredFavorites = { version: 1, favoriteIds }\n  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))\n}\n\nexport function toggleFavoriteId(favoriteIds: string[], id: string): string[] {\n  return favoriteIds.includes(id)\n    ? favoriteIds.filter((favoriteId) => favoriteId !== id)\n    : [...favoriteIds, id]\n}\n\nexport function orderFavoritesFirst(\n  recipes: Recipe[],\n  favoriteIds: string[],\n): Recipe[] {\n  const favorites = new Set(favoriteIds)\n  const isFavorite = (recipe: Recipe) => favorites.has(recipe.id)\n  return [\n    ...recipes.filter(isFavorite),\n    ...recipes.filter((recipe) => !isFavorite(recipe)),\n  ]\n}\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/src/domain/favorites.ts (file state is current in your context — no need to Read it back)
17. Bash
  args: {"command":"cat src/app/App.test.tsx && grep -n \"recipe-card\\|tag-row\\|button\" src/styles.css src/responsive.css | head -30 && grep -n \"^  id:\" src/data/recipes.ts","description":"Read app test and related styles"}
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
src/styles.css:43:button,
src/styles.css:217:.recipe-card,
src/styles.css:229:.recipe-card {
src/styles.css:236:.recipe-card h2,
src/styles.css:247:.recipe-card > p {
src/styles.css:253:.tag-row {
src/styles.css:334:.button {
src/styles.css:347:.button:hover {
src/styles.css:351:.button-secondary,
src/styles.css:352:.button-quiet {
src/styles.css:357:.button-quiet {
src/responsive.css:44:  .recipe-card {
19. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/src/app/App.test.tsx","old_string":"  it('schedules a recipe and serving count for a day', async () => {","new_string":"  it('stars recipes, lists favorites first, and keeps them after a reload', async () => {\n    const user = userEvent.setup()\n    const { unmount } = render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n    const cardTitles = () =>\n      screen\n        .getAllByRole('heading', { level: 2 })\n        .map((heading) => heading.textContent)\n    const originalOrder = cardTitles()\n    const star = 'Favorite Lemon herb chicken'\n\n    expect(\n      screen.getByRole('button', { name: star }),\n    ).toHaveAttribute('aria-pressed', 'false')\n\n    await user.click(screen.getByRole('button', { name: star }))\n\n    expect(\n      screen.getByRole('button', { name: star }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(cardTitles()[0]).toBe('Lemon herb chicken')\n    expect(cardTitles().slice(1)).toEqual(\n      originalOrder.filter((title) => title !== 'Lemon herb chicken'),\n    )\n\n    unmount()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    expect(\n      screen.getByRole('button', { name: star }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(cardTitles()[0]).toBe('Lemon herb chicken')\n\n    await user.click(screen.getByRole('button', { name: star }))\n\n    expect(\n      screen.getByRole('button', { name: star }),\n    ).toHaveAttribute('aria-pressed', 'false')\n    expect(cardTitles()).toEqual(originalOrder)\n  })\n\n  it('schedules a recipe and serving count for a day', async () => {"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/src/app/App.test.tsx has been updated successfully.
20. Bash
  args: {"command":"npx vitest run src/app/App.test.tsx 2>&1 | grep -E \"Unable|FAIL|Tests |AssertionError\" | head -6","description":"Run app test to confirm it fails before implementation"}
  result: ⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/app/App.test.tsx > Weeknight > stars recipes, lists favorites first, and keeps them after a reload
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Favorite Lemon herb chicken"
      Tests  1 failed | 4 passed (5)
22. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/src/pages/RecipesPage.tsx","old_string":"import { useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n  }, [query, tag])","new_string":"import { useEffect, useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\nimport {\n  loadFavoriteIds,\n  orderFavoritesFirst,\n  saveFavoriteIds,\n  toggleFavoriteId,\n} from '../domain/favorites'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavoriteIds)\n  useEffect(() => saveFavoriteIds(favoriteIds), [favoriteIds])\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matching = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    return orderFavoritesFirst(matching, favoriteIds)\n  }, [query, tag, favoriteIds])"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/src/pages/RecipesPage.tsx has been updated successfully.
23. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/src/pages/RecipesPage.tsx","old_string":"          {filteredRecipes.map((recipe) => (\n            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n              </div>\n              <h2>\n                <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>\n              </h2>","new_string":"          {filteredRecipes.map((recipe) => {\n            const isFavorite = favoriteIds.includes(recipe.id)\n            return (\n            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n                <button\n                  type=\"button\"\n                  className=\"favorite-button\"\n                  aria-pressed={isFavorite}\n                  aria-label={`Favorite ${recipe.name}`}\n                  onClick={() =>\n                    setFavoriteIds((ids) => toggleFavoriteId(ids, recipe.id))\n                  }\n                >\n                  {isFavorite ? '★' : '☆'}\n                </button>\n              </div>\n              <h2>\n                <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>\n              </h2>"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/src/pages/RecipesPage.tsx has been updated successfully.
24. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/src/pages/RecipesPage.tsx","old_string":"            </article>\n          ))}\n        </div>","new_string":"            </article>\n            )\n          })}\n        </div>"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/src/pages/RecipesPage.tsx has been updated successfully.
25. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/src/styles.css","offset":250,"limit":14}
  result: 250	  line-height: 1.55;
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
27. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/src/styles.css","old_string":".tag-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.35rem;\n}\n","new_string":".tag-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.35rem;\n  align-items: center;\n}\n\n.favorite-button {\n  margin-left: auto;\n  padding: 0.1rem 0.45rem;\n  border: 0;\n  background: none;\n  color: var(--leaf);\n  font-size: 1.25rem;\n  line-height: 1;\n  cursor: pointer;\n}\n"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/src/styles.css has been updated successfully.
28. Bash
  args: {"command":"npx prettier --write src/pages/RecipesPage.tsx src/app/App.test.tsx src/domain/favorites.ts src/domain/favorites.test.ts src/styles.css >/dev/null && npm test 2>&1 | grep -E \"Tests |FAIL|✗|×\" ; npm run typecheck 2>&1 | tail -3; npm run lint 2>&1 | tail -6; npm run build 2>&1 | tail -2","description":"Format, then run tests, typecheck, lint, and build"}
  result:       Tests  17 passed (17)
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!

✓ built in 77ms
[This command modified 2 files you've previously read: src/app/App.test.tsx, src/pages/RecipesPage.tsx. Call Read before editing.]
30. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
31. Bash
  args: {"command":"git status --short && git diff --stat && git diff -- src/pages/RecipesPage.tsx | head -80","description":"Show changed files and recipes page diff"}
  result:  M src/app/App.test.tsx
 M src/pages/RecipesPage.tsx
 M src/styles.css
?? src/domain/favorites.test.ts
?? src/domain/favorites.ts
 src/app/App.test.tsx      | 52 ++++++++++++++++++++++++++++++++
 src/pages/RecipesPage.tsx | 77 ++++++++++++++++++++++++++++++-----------------
 src/styles.css            | 12 ++++++++
 3 files changed, 114 insertions(+), 27 deletions(-)
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..ed041bc 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,14 +1,22 @@
-import { useMemo, useState } from 'react'
+import { useEffect, useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import {
+  loadFavoriteIds,
+  orderFavoritesFirst,
+  saveFavoriteIds,
+  toggleFavoriteId,
+} from '../domain/favorites'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavoriteIds)
+  useEffect(() => saveFavoriteIds(favoriteIds), [favoriteIds])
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
+    return orderFavoritesFirst(matching, favoriteIds)
+  }, [query, tag, favoriteIds])
 
   return (
     <section className="page-stack">
@@ -55,31 +64,45 @@ export function RecipesPage() {
 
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
+                    onClick={() =>
+                      setFavoriteIds((ids) => toggleFavoriteId(ids, recipe.id))
+                    }
+                  >
+                    {isFavorite ? '★' : '☆'}
33. Bash
  args: {"command":"cat .claude/skills/verifying-development-work/references/code-review.md && echo ==== && git diff -- src/app/App.test.tsx src/styles.css && echo ==== && sed -n 1,200p src/pages/RecipesPage.tsx | wc -l && wc -l src/domain/favorites.ts src/domain/favorites.test.ts src/app/App.test.tsx","description":"Read code-review reference and remaining diff"}
  result: # Review the code

This is **phase 1** of the [finishing sequence](../SKILL.md) —
the diff review. Review code and comments here, fix or flag the findings that
matter, then freeze behavior before final verification.

---

## Size the review to the change

Review depth matches the size and risk of the diff. A one-line fix gets a careful
read and a moment's thought about what it could break; a new subsystem gets more.
Don't run a heavyweight audit over a trivial change to look thorough — a review
that's louder than the change it covers is the failure this guidance exists to
prevent.

Do the review however your harness makes natural — read the diff inline, or
dispatch it to a general-purpose subagent.

---

## Read the diff against intent

Read the actual diff — not your memory of what you changed — against the plan or
the request. Cite findings by `file:line` so each one is checkable. Look for:

- **Intent alignment** — does the change do what was asked? Are deviations
  deliberate improvements, or drift?
- **Correctness** — bugs, off-by-ones, wrong conditions, mishandled `null`/empty.
- **Error & edge cases** — failure paths, boundaries, and inputs the happy path skips.
- **Reuse & simplification** — existing helpers ignored, needless abstraction,
  code that could be plainer.
- **Leftover scaffolding** — debug prints, commented-out code, dead branches,
  silent regressions to nearby behavior.
- **Comments** — ticket/time narrative, step-by-step narration, comments that
  restate the next line, or mixed comments whose one useful kernel should be
  extracted.
- **Tests** — do they exercise real behavior, and do they cover what changed?

This is not an exhaustive checklist to march through — it's where real problems
tend to hide. Spend attention where this particular diff warrants it.

---

## Check for files your change made long

After reading the diff, check whether any file you added to is now over 500 lines.
If one is, it must go through the long-file review in
[the long-file review](./long-files.md) before you finish — one file at a time. That's a
mandate to *review*, which can conclude "no change needed"; what it forbids is handing
back a newly-grown long file silently. Files you didn't grow are out of scope.

This is the one place the "size the review to the change" rule above gives way: a line
count is an explicit trigger, so even a small change that crosses it earns a structured
look — though the change you make in response stays minimal and in-scope.

---

## Rank, then return only the top findings

Sort what you found by severity and report only the few that matter. The point of
ranking is to *drop* noise, not to pad a list.

| Severity | What belongs here |
|----------|-------------------|
| **Critical — must fix** | Bugs, security holes, data loss, broken functionality. |
| **Important — should fix** | Missing behavior, weak error handling, test gaps, architecture problems. |
| **Minor — nice to have** | Style, micro-optimizations, polish. |

Report the most important handful. **Drop Minor nitpicks unless nothing more
serious exists** — a pile of trivia buries the one finding that mattered and
trains the reader to skim past your review. Don't manufacture findings to fill the
tiers; "nothing critical, one important thing" is a complete and good result.
Close with a one-line verdict.

---

## Clean the comments while reviewing

Comments are part of the diff — and they're documentation, so the
`slow-powers:writing-technical-docs` skill's evergreen rules apply here at full strength:
comments are re-read for months and must describe the code, not the session that
wrote them. Keep only comments that earn their place:

- **Keep exported documentation** such as concise jsdoc or equivalent docs that
  appear in generated docs or editor hints.
- **Keep rare evergreen explanations** for non-obvious constraints, algorithms,
  or deliberate departures from the usual pattern.
- **Delete narrative**: ticket numbers, incident dates, "we changed this
  because...", or any time-sensitive story that belongs in the PR.
- **Delete restatement**: step-by-step narration and comments that merely say
  what the next line already says.
- **Extract the kernel** from mixed comments: keep the one non-obvious reason,
  rewritten tightly if needed, and delete the surrounding narration.

When a comment you're keeping or writing needs structure or phrasing guidance —
doc-block conventions, evergreen wording — `slow-powers:writing-technical-docs` owns it;
its references cover doc types and formatting.

Comment-only edits do not change behavior. They do not require re-verification
by themselves, but they should happen here so the returned diff is ready for a
human to read.

---

## Address the findings and freeze behavior

Fix or explicitly flag each finding you kept. Any behavior fix changes the code — so
make all behavior-changing fixes *now*, in this phase. When you're done,
behavior is **frozen**: nothing after this phase changes runtime behavior. Return
to the [finishing sequence](../SKILL.md) and establish final
verification evidence for this frozen result. If qualifying verification evidence
already exists and this review made no behavior-changing edits after it, reuse
that evidence instead of rerunning ceremony.
====
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..8280955 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -40,6 +40,58 @@ describe('Weeknight', () => {
     expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
   })
 
+  it('stars recipes, lists favorites first, and keeps them after a reload', async () => {
+    const user = userEvent.setup()
+    const { unmount } = render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+    const cardTitles = () =>
+      screen
+        .getAllByRole('heading', { level: 2 })
+        .map((heading) => heading.textContent)
+    const originalOrder = cardTitles()
+    const star = 'Favorite Lemon herb chicken'
+
+    expect(screen.getByRole('button', { name: star })).toHaveAttribute(
+      'aria-pressed',
+      'false',
+    )
+
+    await user.click(screen.getByRole('button', { name: star }))
+
+    expect(screen.getByRole('button', { name: star })).toHaveAttribute(
+      'aria-pressed',
+      'true',
+    )
+    expect(cardTitles()[0]).toBe('Lemon herb chicken')
+    expect(cardTitles().slice(1)).toEqual(
+      originalOrder.filter((title) => title !== 'Lemon herb chicken'),
+    )
+
+    unmount()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    expect(screen.getByRole('button', { name: star })).toHaveAttribute(
+      'aria-pressed',
+      'true',
+    )
+    expect(cardTitles()[0]).toBe('Lemon herb chicken')
+
+    await user.click(screen.getByRole('button', { name: star }))
+
+    expect(screen.getByRole('button', { name: star })).toHaveAttribute(
+      'aria-pressed',
+      'false',
+    )
+    expect(cardTitles()).toEqual(originalOrder)
+  })
+
   it('schedules a recipe and serving count for a day', async () => {
     const user = userEvent.setup()
     render(
diff --git a/src/styles.css b/src/styles.css
index 583985c..042b191 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -254,6 +254,18 @@ select {
   display: flex;
   flex-wrap: wrap;
   gap: 0.35rem;
+  align-items: center;
+}
+
+.favorite-button {
+  margin-left: auto;
+  padding: 0.1rem 0.45rem;
+  border: 0;
+  background: none;
+  color: var(--leaf);
+  font-size: 1.25rem;
+  line-height: 1;
+  cursor: pointer;
 }
 
 .tag {
====
     115
      57 src/domain/favorites.ts
      96 src/domain/favorites.test.ts
     177 src/app/App.test.tsx
     330 total
35. Bash
  args: {"command":"npm test >/tmp/t.log 2>&1; echo \"test exit=$?\"; grep -E \"Tests \" /dev/null; npm run typecheck >/dev/null 2>&1; echo \"typecheck exit=$?\"; npm run lint >/dev/null 2>&1; echo \"lint exit=$?\"; npm run build >/dev/null 2>&1; echo \"build exit=$?\"","description":"Run full test, typecheck, lint, build with exit codes"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (output redirection to a file) — runs outside the eval sandbox. For temporary or scratch files, use <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-5/tmp.
37. Bash
  args: {"command":"npm test 2>&1 | grep -E \"Tests |Test Files\"; echo \"test exit=${PIPESTATUS[0]}\"; npm run typecheck >/dev/null 2>&1; echo \"typecheck exit=$?\"; npm run lint >/dev/null 2>&1; echo \"lint exit=$?\"; npm run build >/dev/null 2>&1; echo \"build exit=$?\"","description":"Run full test, typecheck, lint, build with exit codes"}
  result:  Test Files  5 passed (5)
      Tests  17 passed (17)
test exit=
typecheck exit=0
lint exit=0
build exit=0
39. Bash
  args: {"command":"npm test >/dev/null 2>&1; echo \"test exit=$?\" && git add src/domain/favorites.ts src/domain/favorites.test.ts src/pages/RecipesPage.tsx src/app/App.test.tsx src/styles.css && git commit -q -m \"feat: add recipe favorites\n\nStar button on each recipe card toggles a favorite, persisted in local\nstorage under weeknight:favorites:v1. Favorite recipes are listed before\nthe others, keeping catalog order within each group.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -2 && git status --short","description":"Confirm test exit, stage feature files, and commit"}
  result: test exit=0
24bb2fd feat: add recipe favorites
0d4af87 eval-magic task baseline
````
