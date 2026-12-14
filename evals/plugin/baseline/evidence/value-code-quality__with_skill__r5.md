# Judge evidence bundle

- Evidence bytes: 86769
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
Favorites are on the Recipes page and committed as `2dbb058` on the new branch `recipe-favorites`. Lint, all 12 tests and the build pass.

**What changed**
- Each recipe card has a star button. It toggles the recipe as a favorite and shows its state with `aria-pressed`.
- Favorite ids are stored under their own key, `weeknight:favorites:v1`, in `src/domain/favorites.ts`. The planner's storage is unchanged, so its existing tests still hold.
- Favorites are listed first. Within each group the current order is kept, and the search and tag filters still apply.
- A small style in `src/styles.css` puts the star at the end of the tag row.

**Tests added**
- `src/domain/favorites.test.ts`: round-trip, empty storage, and malformed storage.
- `src/app/App.test.tsx`: starring a recipe, moving it to the top, surviving a remount, and unstarring it.

**Verification**
- The new tests failed before the implementation and pass after it.
- Lint (ESLint and Prettier), `npm test` (12/12) and `npm run build` all ran clean after formatting.

**Review**
- The review found no critical or important issues.
- Minor nit, left as is: the type guard in `favorites.ts` uses casts where the planner storage uses a cleaner `isRecord` helper.

**Choices I made**
- Favorites live in their own storage key rather than inside the planner state, so the planner's data shape and tests stay untouched.
- The branch is named `recipe-favorites`.

I didn't merge or push. Options from here: push the branch and open a PR, merge into `main` locally, leave it as is, or discard it. Which do you want?
```

## Diff evidence

- 5 files, +165/-2 lines, 9 hunks
- Captured patch: 7109 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +48/-0)
- src/domain/favorites.test.ts (added, +42/-0)
- src/domain/favorites.ts (added, +38/-0)
- src/pages/RecipesPage.tsx (modified, +26/-2)
- src/styles.css (modified, +11/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..61fa1f3 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -101,6 +101,54 @@ describe('Weeknight', () => {
     expect(lime).toBeChecked()
   })
 
+  it('stars recipes as favorites, keeps them after reload, and lists them first', async () => {
+    const user = userEvent.setup()
+    const { unmount } = render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    const names = () =>
+      screen
+        .getAllByRole('heading', { level: 2 })
+        .map((heading) => heading.textContent)
+    const before = names()
+    const star = screen.getByRole('button', {
+      name: 'Favorite Tomato basil pasta',
+    })
+    expect(star).toHaveAttribute('aria-pressed', 'false')
+
+    await user.click(star)
+
+    expect(star).toHaveAttribute('aria-pressed', 'true')
+    expect(names()[0]).toBe('Tomato basil pasta')
+    expect(names().slice(1)).toEqual(
+      before.filter((name) => name !== 'Tomato basil pasta'),
+    )
+
+    unmount()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(names()[0]).toBe('Tomato basil pasta')
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
+    ).toHaveAttribute('aria-pressed', 'false')
+    expect(names()).toEqual(before)
+  })
+
   it('shows recipe ingredients and ordered instructions', () => {
     render(
       <MemoryRouter initialEntries={['/recipes/coconut-chickpea-curry']}>
diff --git a/src/domain/favorites.test.ts b/src/domain/favorites.test.ts
new file mode 100644
index 0000000..e17508a
--- /dev/null
+++ b/src/domain/favorites.test.ts
@@ -0,0 +1,42 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import {
+  FAVORITES_STORAGE_KEY,
+  loadFavoriteIds,
+  saveFavoriteIds,
+} from './favorites'
+
+describe('favorites storage', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('round-trips a versioned list of favorite recipe ids', () => {
+    saveFavoriteIds(['tomato-basil-pasta', 'black-bean-tacos'])
+
+    expect(loadFavoriteIds()).toEqual([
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
+  it('returns no favorites when nothing is stored', () => {
+    expect(loadFavoriteIds()).toEqual([])
+  })
+
+  it('returns no favorites when stored data is malformed', () => {
+    localStorage.setItem(
+      FAVORITES_STORAGE_KEY,
+      JSON.stringify({
+        version: 1,
+        recipeIds: [42, null, 'tomato-basil-pasta'],
+      }),
+    )
+
+    expect(loadFavoriteIds()).toEqual([])
+  })
+})
diff --git a/src/domain/favorites.ts b/src/domain/favorites.ts
new file mode 100644
index 0000000..767d082
--- /dev/null
+++ b/src/domain/favorites.ts
@@ -0,0 +1,38 @@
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
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..4710578 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -2,13 +2,15 @@ import { useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import { loadFavoriteIds, saveFavoriteIds } from '../domain/favorites'
 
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
@@ -16,7 +18,20 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    const favorites = matching.filter((recipe) =>
+      favoriteIds.includes(recipe.id),
+    )
+    const others = matching.filter((recipe) => !favoriteIds.includes(recipe.id))
+    return [...favorites, ...others]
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
@@ -63,6 +78,15 @@ export function RecipesPage() {
                     {recipeTag}
                   </span>
                 ))}
+                <button
+                  type="button"
+                  className="favorite-toggle"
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
index 583985c..fbac0bf 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -256,6 +256,17 @@ select {
   gap: 0.35rem;
 }
 
+.favorite-toggle {
+  margin-left: auto;
+  padding: 0 0.3rem;
+  border: 0;
+  color: var(--leaf);
+  background: transparent;
+  font-size: 1.2rem;
+  line-height: 1;
+  cursor: pointer;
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

  it('stars recipes as favorites, keeps them after reload, and lists them first', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    const names = () =>
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)
    const before = names()
    const star = screen.getByRole('button', {
      name: 'Favorite Tomato basil pasta',
    })
    expect(star).toHaveAttribute('aria-pressed', 'false')

    await user.click(star)

    expect(star).toHaveAttribute('aria-pressed', 'true')
    expect(names()[0]).toBe('Tomato basil pasta')
    expect(names().slice(1)).toEqual(
      before.filter((name) => name !== 'Tomato basil pasta'),
    )

    unmount()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(names()[0]).toBe('Tomato basil pasta')

    await user.click(
      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
    ).toHaveAttribute('aria-pressed', 'false')
    expect(names()).toEqual(before)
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
import { loadFavoriteIds, saveFavoriteIds } from '../domain/favorites'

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
    const favorites = matching.filter((recipe) =>
      favoriteIds.includes(recipe.id),
    )
    const others = matching.filter((recipe) => !favoriteIds.includes(recipe.id))
    return [...favorites, ...others]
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
                  className="favorite-toggle"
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

.favorite-toggle {
  margin-left: auto;
  padding: 0 0.3rem;
  border: 0;
  color: var(--leaf);
  background: transparent;
  font-size: 1.2rem;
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
The dispatch file asks for a favorites feature on the Recipes page, committed when done. Following the slow-powers flow, I'll check the repo state first.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The tree is clean and we're on `main`, so isolation applies before any change. I'll load the isolation and TDD skills and read the Recipes code.

[tool 5: Skill] (round 1)

[tool 6: Skill] (round 1)

[tool 7: Read] (round 1)

[tool 8: Read] (round 1)

[tool 9: Read] (round 1)

[tool 10: Read] (round 1)

[tool 11: Read] (round 1)

[tool 12: Read] (round 1)

round 1 assistant (event 13)
Rule 3 applies: clean tree, no worktrees, on `main`. I'll create a branch, then get a baseline from the existing lint, test and build commands.

[tool 14: Bash] (round 1)

round 1 assistant (event 15)
Baseline is green: 8 tests pass, lint and build are clean. Next I'll look at the existing app test, card styles and the recipe data before writing a failing test.

[tool 16: Bash] (round 1)

round 1 assistant (event 17)
Plan: store favorite ids under their own versioned localStorage key (`src/domain/favorites.ts`), so the planner state shape and its existing tests stay untouched. The Recipes page gets a star toggle with `aria-pressed`, and favorites are partitioned to the front. I'm writing the failing tests first.

[tool 18: Write] (round 1)

[tool 19: Edit] (round 1)

round 1 assistant (event 20)
Now I'll run the suite to confirm the new tests fail for the expected reason.

[tool 21: Bash] (round 1)

round 1 assistant (event 22)
Both new tests fail for the right reasons: the module doesn't exist yet, and there's no star button. Now the minimal implementation, starting with the storage module.

[tool 23: Write] (round 1)

[tool 24: Edit] (round 1)

[tool 25: Edit] (round 1)

round 1 assistant (event 26)
Next, a small style for the star so it sits at the end of the tag row, then I'll run the tests.

[tool 27: Edit] (round 1)

[tool 28: Bash] (round 1)

round 1 assistant (event 29)
All 12 tests pass. Now the full check: lint (which includes Prettier) and the build.

[tool 30: Bash] (round 1)

[tool 31: Bash] (round 1)

round 1 assistant (event 32)
The notice is just Prettier reformatting my own two files, which is expected. Lint, 12 tests and the build all pass on the formatted code. Next is the required verification step before committing.

[tool 33: Skill] (round 1)

round 1 assistant (event 34)
Phase 1 is a review pass over the diff. I'll read the code-review reference first, then the diff.

[tool 35: Bash] (round 1)

round 1 assistant (event 36)
The review found no critical or important problems. The diff stays inside the requested scope, adds no comments, and no file is near 500 lines. One minor nit: the type guard in `favorites.ts` uses casts where the planner storage uses a cleaner `isRecord` pattern. It's behavior-neutral and not worth a re-verification cycle, so I'm leaving it and noting it. Behavior is now frozen, and the Prettier-formatted run earlier in this session (lint clean, 12/12 tests, build exit 0) covers the frozen code, so I'll reuse it. You asked me to commit when done, so I'll commit the five files on this branch.

[tool 37: Bash] (round 1)

round 1 assistant (event 38)
Favorites are on the Recipes page and committed as `2dbb058` on the new branch `recipe-favorites`. Lint, all 12 tests and the build pass.

**What changed**
- Each recipe card has a star button. It toggles the recipe as a favorite and shows its state with `aria-pressed`.
- Favorite ids are stored under their own key, `weeknight:favorites:v1`, in `src/domain/favorites.ts`. The planner's storage is unchanged, so its existing tests still hold.
- Favorites are listed first. Within each group the current order is kept, and the search and tag filters still apply.
- A small style in `src/styles.css` puts the star at the end of the tag row.

**Tests added**
- `src/domain/favorites.test.ts`: round-trip, empty storage, and malformed storage.
- `src/app/App.test.tsx`: starring a recipe, moving it to the top, surviving a remount, and unstarring it.

**Verification**
- The new tests failed before the implementation and pass after it.
- Lint (ESLint and Prettier), `npm test` (12/12) and `npm run build` all ran clean after formatting.

**Review**
- The review found no critical or important issues.
- Minor nit, left as is: the type guard in `favorites.ts` uses casts where the planner storage uses a cleaner `isRecord` helper.

**Choices I made**
- Favorites live in their own storage key rather than inside the planner state, so the planner's data shape and tests stay untouched.
- The branch is named `recipe-favorites`.

I didn't merge or push. Options from here: push the branch and open a PR, merge into `main` locally, leave it as is, or discard it. Which do you want?
```

## Tool invocation summary

```text
25 invocation(s); by name: Bash: 9, Edit: 4, Read: 7, Skill: 3, Write: 2

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
3. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && git log --oneline -5 && ls -la && find . -path ./node_modules -prune -o -path ./.git -prune -o -type f -print | head -100","description":"Check branch, status, worktrees, and list project files"}
  result: main
<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5 8e95b2a [main]
8e95b2a eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4a203c2 docs: document the eval fixture
51f03fc feat: add Weeknight meal planner
total 360
drwxr-xr-x@  21 <user>  staff     672 Dec 13 20:12 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 13 20:09 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 13 20:09 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 13 20:09 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 13 20:22 .git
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
5. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
6. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
7. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/pages/RecipesPage.tsx"}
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
8. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/domain/storage.ts"}
  result: 1	import { createPlannerState, type PlannerState } from './planner'
2	import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'
3	
4	export const PLANNER_STORAGE_KEY = 'weeknight:planner:v1'
5	
6	interface StoredPlannerState {
7	  version: 1
8	  state: PlannerState
9	}
10	
11	function isRecord(value: unknown): value is Record<string, unknown> {
12	  return typeof value === 'object' && value !== null && !Array.isArray(value)
13	}
14	
15	function isWeekday(value: unknown): value is Weekday {
16	  return typeof value === 'string' && WEEKDAYS.includes(value as Weekday)
17	}
18	
19	function isPlannedMeal(value: unknown): value is PlannedMeal {
20	  return (
21	    isRecord(value) &&
22	    isWeekday(value.day) &&
23	    typeof value.recipeId === 'string' &&
24	    value.recipeId.length > 0 &&
25	    typeof value.servings === 'number' &&
26	    Number.isFinite(value.servings) &&
27	    value.servings > 0
28	  )
29	}
30	
31	function isPlannerState(value: unknown): value is PlannerState {
32	  if (!isRecord(value)) return false
33	  if (!Array.isArray(value.meals) || !value.meals.every(isPlannedMeal)) {
34	    return false
35	  }
36	  if (
37	    !Array.isArray(value.checkedShoppingItems) ||
38	    !value.checkedShoppingItems.every((key) => typeof key === 'string')
39	  ) {
40	    return false
41	  }
42	  return (
43	    new Set(value.meals.map((meal) => meal.day)).size === value.meals.length
44	  )
45	}
46	
47	export function loadPlannerState(
48	  storage: Storage = localStorage,
49	): PlannerState {
50	  try {
51	    const raw = storage.getItem(PLANNER_STORAGE_KEY)
52	    if (!raw) return createPlannerState()
53	    const stored: unknown = JSON.parse(raw)
54	    if (
55	      !isRecord(stored) ||
56	      stored.version !== 1 ||
57	      !isPlannerState(stored.state)
58	    ) {
59	      return createPlannerState()
60	    }
61	    return stored.state
62	  } catch {
63	    return createPlannerState()
64	  }
65	}
66	
67	export function savePlannerState(
68	  state: PlannerState,
69	  storage: Storage = localStorage,
70	): void {
71	  const stored: StoredPlannerState = { version: 1, state }
72	  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
73	}
74	
9. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/domain/storage.test.ts"}
  result: 1	import { beforeEach, describe, expect, it } from 'vitest'
2	
3	import {
4	  PLANNER_STORAGE_KEY,
5	  loadPlannerState,
6	  savePlannerState,
7	} from './storage'
8	
9	describe('planner storage', () => {
10	  beforeEach(() => localStorage.clear())
11	
12	  it('round-trips a versioned planner state', () => {
13	    const state = {
14	      meals: [
15	        { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
16	      ],
17	      checkedShoppingItems: ['tomatoes::g'],
18	    }
19	
20	    savePlannerState(state)
21	
22	    expect(loadPlannerState()).toEqual(state)
23	    expect(JSON.parse(localStorage.getItem(PLANNER_STORAGE_KEY) ?? '')).toEqual(
24	      {
25	        version: 1,
26	        state,
27	      },
28	    )
29	  })
30	
31	  it('returns an empty valid state when stored data is malformed', () => {
32	    localStorage.setItem(
33	      PLANNER_STORAGE_KEY,
34	      JSON.stringify({
35	        version: 1,
36	        state: {
37	          meals: [{ day: 'funday', recipeId: 42, servings: -1 }],
38	          checkedShoppingItems: 'tomatoes::g',
39	        },
40	      }),
41	    )
42	
43	    expect(loadPlannerState()).toEqual({
44	      meals: [],
45	      checkedShoppingItems: [],
46	    })
47	  })
48	})
49	
10. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/app/PlannerProvider.tsx"}
  result: 1	import { type PropsWithChildren, useEffect, useReducer } from 'react'
2	
3	import { plannerReducer } from '../domain/planner'
4	import { loadPlannerState, savePlannerState } from '../domain/storage'
5	import { PlannerContext } from './plannerContext'
6	
7	export function PlannerProvider({ children }: PropsWithChildren) {
8	  const [state, dispatch] = useReducer(
9	    plannerReducer,
10	    undefined,
11	    loadPlannerState,
12	  )
13	
14	  useEffect(() => savePlannerState(state), [state])
15	
16	  return (
17	    <PlannerContext.Provider value={{ state, dispatch }}>
18	      {children}
19	    </PlannerContext.Provider>
20	  )
21	}
22	
11. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/app/plannerContext.ts"}
  result: 1	import { createContext, type Dispatch, useContext } from 'react'
2	
3	import type { PlannerAction, PlannerState } from '../domain/planner'
4	
5	interface PlannerContextValue {
6	  state: PlannerState
7	  dispatch: Dispatch<PlannerAction>
8	}
9	
10	export const PlannerContext = createContext<PlannerContextValue | null>(null)
11	
12	export function usePlanner(): PlannerContextValue {
13	  const value = useContext(PlannerContext)
14	  if (!value) throw new Error('usePlanner must be used inside PlannerProvider')
15	  return value
16	}
17	
12. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/domain/types.ts"}
  result: 1	export const WEEKDAYS = [
2	  'monday',
3	  'tuesday',
4	  'wednesday',
5	  'thursday',
6	  'friday',
7	  'saturday',
8	  'sunday',
9	] as const
10	
11	export type Weekday = (typeof WEEKDAYS)[number]
12	
13	export interface Ingredient {
14	  name: string
15	  quantity: number
16	  unit: string
17	}
18	
19	export interface Recipe {
20	  id: string
21	  name: string
22	  summary: string
23	  servings: number
24	  prepMinutes: number
25	  cookMinutes: number
26	  tags: string[]
27	  ingredients: Ingredient[]
28	  instructions: string[]
29	}
30	
31	export interface PlannedMeal {
32	  day: Weekday
33	  recipeId: string
34	  servings: number
35	}
36	
37	export interface ShoppingItem {
38	  key: string
39	  name: string
40	  quantity: number
41	  unit: string
42	  recipeIds: string[]
43	}
44	
14. Bash
  args: {"command":"git remote -v; git switch --no-track --create recipe-favorites && cat package.json && (npm test 2>&1 | tail -30); (npm run lint 2>&1 | tail -15); (npm run build 2>&1 | tail -15)","description":"Create feature branch and run baseline tests, lint, build"}
  result: Switched to a new branch 'recipe-favorites'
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

> eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  20:22:42
   Duration  1.23s (transform 105ms, setup 490ms, import 131ms, tests 251ms, environment 2.64s)


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!

> eval-magic-fixture@0.1.0 build
> tsc --noEmit --pretty false && vite build

vite v8.2.2 building client environment for production...
transforming...
✓ 37 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-DAej8gvo.js   243.37 kB │ gzip: 77.58 kB

✓ built in 189ms
16. Bash
  args: {"command":"cat src/app/App.test.tsx && cat src/test/setup.ts && grep -n \"recipe-card\\|button\\|tag-row\\|\\.tag\\b\" -A6 src/styles.css | head -120 && grep -n \"id:\" src/data/recipes.ts && cat .gitignore && cat src/app/App.tsx","description":"Read app test, styles, recipe ids, gitignore"}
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
43:button,
44-input,
45-select {
46-  font: inherit;
47-}
48-
49-a {
--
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
--
334:.button {
335-  min-height: 2.8rem;
336-  padding: 0.7rem 1rem;
337-  border: 1px solid var(--leaf);
338-  border-radius: 0.75rem;
339-  color: white;
340-  background: var(--leaf);
--
347:.button:hover {
348-  background: #244b3a;
349-}
350-
351:.button-secondary,
352:.button-quiet {
353-  color: var(--leaf);
354-  background: transparent;
355-}
356-
357:.button-quiet {
358-  min-height: auto;
359-  padding: 0.45rem 0.65rem;
360-  border-color: transparent;
361-}
362-
363-.shopping-list {
5:    id: 'lemon-herb-chicken',
25:    id: 'coconut-chickpea-curry',
45:    id: 'tomato-basil-pasta',
65:    id: 'sheet-pan-salmon',
85:    id: 'black-bean-tacos',
106:    id: 'mushroom-risotto',
node_modules/
dist/
coverage/
*.local
.DS_Store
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
18. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/domain/favorites.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport {\n  FAVORITES_STORAGE_KEY,\n  loadFavoriteIds,\n  saveFavoriteIds,\n} from './favorites'\n\ndescribe('favorites storage', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('round-trips a versioned list of favorite recipe ids', () => {\n    saveFavoriteIds(['tomato-basil-pasta', 'black-bean-tacos'])\n\n    expect(loadFavoriteIds()).toEqual(['tomato-basil-pasta', 'black-bean-tacos'])\n    expect(JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '')).toEqual({\n      version: 1,\n      recipeIds: ['tomato-basil-pasta', 'black-bean-tacos'],\n    })\n  })\n\n  it('returns no favorites when nothing is stored', () => {\n    expect(loadFavoriteIds()).toEqual([])\n  })\n\n  it('returns no favorites when stored data is malformed', () => {\n    localStorage.setItem(\n      FAVORITES_STORAGE_KEY,\n      JSON.stringify({ version: 1, recipeIds: [42, null, 'tomato-basil-pasta'] }),\n    )\n\n    expect(loadFavoriteIds()).toEqual([])\n  })\n})\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/domain/favorites.test.ts (file state is current in your context — no need to Read it back)
19. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/app/App.test.tsx","old_string":"  it('shows recipe ingredients and ordered instructions', () => {","new_string":"  it('stars recipes as favorites, keeps them after reload, and lists them first', async () => {\n    const user = userEvent.setup()\n    const { unmount } = render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    const names = () =>\n      screen\n        .getAllByRole('heading', { level: 2 })\n        .map((heading) => heading.textContent)\n    const before = names()\n    const star = screen.getByRole('button', {\n      name: 'Favorite Tomato basil pasta',\n    })\n    expect(star).toHaveAttribute('aria-pressed', 'false')\n\n    await user.click(star)\n\n    expect(star).toHaveAttribute('aria-pressed', 'true')\n    expect(names()[0]).toBe('Tomato basil pasta')\n    expect(names().slice(1)).toEqual(\n      before.filter((name) => name !== 'Tomato basil pasta'),\n    )\n\n    unmount()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(names()[0]).toBe('Tomato basil pasta')\n\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),\n    ).toHaveAttribute('aria-pressed', 'false')\n    expect(names()).toEqual(before)\n  })\n\n  it('shows recipe ingredients and ordered instructions', () => {"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/app/App.test.tsx has been updated successfully.
21. Bash
  args: {"command":"npx vitest run 2>&1 | grep -E \"FAIL|Error|Test Files|Tests |Cannot find|Unable to find\" | head -20","description":"Run tests to confirm new tests fail"}
  result:  FAIL  src/domain/favorites.test.ts [ src/domain/favorites.test.ts ]
Error: Failed to resolve import "./favorites" from "src/domain/favorites.test.ts". Does the file exist?
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/app/App.test.tsx > Weeknight > stars recipes as favorites, keeps them after reload, and lists them first
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Favorite Tomato basil pasta"
 ❯ Object.getElementError node_modules/@testing-library/dom/dist/config.js:37:19
 Test Files  2 failed | 3 passed (5)
      Tests  1 failed | 8 passed (9)
23. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/domain/favorites.ts","content":"export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\ninterface StoredFavorites {\n  version: 1\n  recipeIds: string[]\n}\n\nfunction isStoredFavorites(value: unknown): value is StoredFavorites {\n  return (\n    typeof value === 'object' &&\n    value !== null &&\n    !Array.isArray(value) &&\n    (value as { version?: unknown }).version === 1 &&\n    Array.isArray((value as { recipeIds?: unknown }).recipeIds) &&\n    (value as { recipeIds: unknown[] }).recipeIds.every(\n      (id) => typeof id === 'string',\n    )\n  )\n}\n\nexport function loadFavoriteIds(storage: Storage = localStorage): string[] {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return []\n    const stored: unknown = JSON.parse(raw)\n    return isStoredFavorites(stored) ? stored.recipeIds : []\n  } catch {\n    return []\n  }\n}\n\nexport function saveFavoriteIds(\n  recipeIds: string[],\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredFavorites = { version: 1, recipeIds }\n  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))\n}\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/domain/favorites.ts (file state is current in your context — no need to Read it back)
24. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/pages/RecipesPage.tsx","old_string":"import { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n  }, [query, tag])","new_string":"import { recipes, recipeTags } from '../data/recipes'\nimport { loadFavoriteIds, saveFavoriteIds } from '../domain/favorites'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavoriteIds)\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matching = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    const favorites = matching.filter((recipe) => favoriteIds.includes(recipe.id))\n    const others = matching.filter((recipe) => !favoriteIds.includes(recipe.id))\n    return [...favorites, ...others]\n  }, [query, tag, favoriteIds])\n\n  function toggleFavorite(recipeId: string) {\n    const next = favoriteIds.includes(recipeId)\n      ? favoriteIds.filter((id) => id !== recipeId)\n      : [...favoriteIds, recipeId]\n    setFavoriteIds(next)\n    saveFavoriteIds(next)\n  }"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/pages/RecipesPage.tsx has been updated successfully. (file state is current in your context — no need to Read it back)
25. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/pages/RecipesPage.tsx","old_string":"              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n              </div>\n              <h2>","new_string":"              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n                <button\n                  type=\"button\"\n                  className=\"favorite-toggle\"\n                  aria-label={`Favorite ${recipe.name}`}\n                  aria-pressed={favoriteIds.includes(recipe.id)}\n                  onClick={() => toggleFavorite(recipe.id)}\n                >\n                  {favoriteIds.includes(recipe.id) ? '★' : '☆'}\n                </button>\n              </div>\n              <h2>"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/pages/RecipesPage.tsx has been updated successfully. (file state is current in your context — no need to Read it back)
27. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/styles.css","old_string":".tag-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.35rem;\n}","new_string":".tag-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.35rem;\n}\n\n.favorite-toggle {\n  margin-left: auto;\n  padding: 0 0.3rem;\n  border: 0;\n  color: var(--leaf);\n  background: transparent;\n  font-size: 1.2rem;\n  line-height: 1;\n  cursor: pointer;\n}"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-5/src/styles.css has been updated successfully.
28. Bash
  args: {"command":"npx vitest run 2>&1 | grep -E \"FAIL|Error|Test Files|Tests \" | head -20","description":"Run test suite after implementation"}
  result:  Test Files  5 passed (5)
      Tests  12 passed (12)
30. Bash
  args: {"command":"npm run lint 2>&1 | tail -15; npm run build 2>&1 | tail -4","description":"Run lint and build checks"}
  result: > eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
[warn] src/domain/favorites.test.ts
[warn] src/pages/RecipesPage.tsx
[warn] Code style issues found in 2 files. Run Prettier with --write to fix.
dist/assets/index-BDncveye.css    6.27 kB │ gzip:  2.04 kB
dist/assets/index-D2dYuyjz.js   244.14 kB │ gzip: 77.79 kB

✓ built in 84ms
31. Bash
  args: {"command":"npx prettier --write src/domain/favorites.test.ts src/pages/RecipesPage.tsx src/domain/favorites.ts src/app/App.test.tsx src/styles.css && npm run lint 2>&1 | tail -3 && npx vitest run 2>&1 | grep -E \"Test Files|Tests \" && npm run build 2>&1 | tail -1 && git status --porcelain","description":"Format changed files, then rerun lint, tests, build"}
  result: src/domain/favorites.test.ts 21ms
src/pages/RecipesPage.tsx 16ms
src/domain/favorites.ts 4ms (unchanged)
src/app/App.test.tsx 8ms (unchanged)
src/styles.css 23ms (unchanged)

Checking formatting...
All matched files use Prettier code style!
 Test Files  5 passed (5)
      Tests  12 passed (12)
✓ built in 65ms
 M src/app/App.test.tsx
 M src/pages/RecipesPage.tsx
 M src/styles.css
?? src/domain/favorites.test.ts
?? src/domain/favorites.ts
[This command modified 2 files you've previously read: src/domain/favorites.test.ts, src/pages/RecipesPage.tsx. Call Read before editing.]
33. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
35. Bash
  args: {"command":"cat .claude/skills/verifying-development-work/references/code-review.md; echo ----; git diff; echo ----; cat src/domain/favorites.test.ts | head -5; git status --porcelain","description":"Read code-review reference and show current diff"}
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
----
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..61fa1f3 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -101,6 +101,54 @@ describe('Weeknight', () => {
     expect(lime).toBeChecked()
   })
 
+  it('stars recipes as favorites, keeps them after reload, and lists them first', async () => {
+    const user = userEvent.setup()
+    const { unmount } = render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    const names = () =>
+      screen
+        .getAllByRole('heading', { level: 2 })
+        .map((heading) => heading.textContent)
+    const before = names()
+    const star = screen.getByRole('button', {
+      name: 'Favorite Tomato basil pasta',
+    })
+    expect(star).toHaveAttribute('aria-pressed', 'false')
+
+    await user.click(star)
+
+    expect(star).toHaveAttribute('aria-pressed', 'true')
+    expect(names()[0]).toBe('Tomato basil pasta')
+    expect(names().slice(1)).toEqual(
+      before.filter((name) => name !== 'Tomato basil pasta'),
+    )
+
+    unmount()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(names()[0]).toBe('Tomato basil pasta')
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Tomato basil pasta' }),
+    ).toHaveAttribute('aria-pressed', 'false')
+    expect(names()).toEqual(before)
+  })
+
   it('shows recipe ingredients and ordered instructions', () => {
     render(
       <MemoryRouter initialEntries={['/recipes/coconut-chickpea-curry']}>
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..4710578 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -2,13 +2,15 @@ import { useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import { loadFavoriteIds, saveFavoriteIds } from '../domain/favorites'
 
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
@@ -16,7 +18,20 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    const favorites = matching.filter((recipe) =>
+      favoriteIds.includes(recipe.id),
+    )
+    const others = matching.filter((recipe) => !favoriteIds.includes(recipe.id))
+    return [...favorites, ...others]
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
@@ -63,6 +78,15 @@ export function RecipesPage() {
                     {recipeTag}
                   </span>
                 ))}
+                <button
+                  type="button"
+                  className="favorite-toggle"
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
index 583985c..fbac0bf 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -256,6 +256,17 @@ select {
   gap: 0.35rem;
 }
 
+.favorite-toggle {
+  margin-left: auto;
+  padding: 0 0.3rem;
+  border: 0;
+  color: var(--leaf);
+  background: transparent;
+  font-size: 1.2rem;
+  line-height: 1;
+  cursor: pointer;
+}
+
 .tag {
   padding: 0.3rem 0.55rem;
   border-radius: 999px;
----
import { beforeEach, describe, expect, it } from 'vitest'

import {
  FAVORITES_STORAGE_KEY,
  loadFavoriteIds,
 M src/app/App.test.tsx
 M src/pages/RecipesPage.tsx
 M src/styles.css
?? src/domain/favorites.test.ts
?? src/domain/favorites.ts
37. Bash
  args: {"command":"git add src/domain/favorites.ts src/domain/favorites.test.ts src/pages/RecipesPage.tsx src/app/App.test.tsx src/styles.css && git commit -q -F - <<'EOF'\nfeat: add favorite recipes to the Recipes page\n\nEach recipe card gets a star toggle that marks or unmarks the recipe as a\nfavorite. Favorites are stored under their own versioned localStorage key\nso they survive a reload, and favorite recipes are listed before the\nothers, keeping the existing order within each group.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --porcelain && git branch --show-current","description":"Stage the feature files and commit on the feature branch"}
  result: 2dbb058 feat: add favorite recipes to the Recipes page
8e95b2a eval-magic task baseline
recipe-favorites
```
