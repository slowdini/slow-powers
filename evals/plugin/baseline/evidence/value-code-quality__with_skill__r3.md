# Judge evidence bundle

- Evidence bytes: 94564
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-code-quality`
- Status: `completed`
- Timing: 86265 ms; tokens: 1218891
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-3/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-3/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-3/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-code-quality/c8f1a3599/run-3/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
```

## `final_message`

```text
Favorites are in place on the Recipes page and committed as `4f357a3` on a new branch, `recipe-favorites`. I did not push or open a PR.

**What changed**
- Each recipe card has a star button. Clicking it marks or unmarks the recipe; it exposes `aria-pressed` and the label "Favorite <name>".
- Favorite ids persist in localStorage under their own key, `weeknight:favorites:v1`. I kept them out of the planner state because the planner's validator would have discarded existing saved plans when it saw the new field.
- Favorites are sorted to the top. The sort is stable, so catalog order is kept within each group. Search and tag filters still apply before the sort.
- The pressed star uses the existing `--accent` color.
- New files: `src/domain/favorites.ts` and `src/domain/favorites.test.ts`. Tests were added to `src/app/App.test.tsx`.

**Process**
- I created the branch because the work started on `main`, per the isolation skill.
- I wrote the tests first and watched them fail for the expected reasons before writing the implementation.
- The review pass made two small changes: the hardcoded color became `var(--accent)`, and a comment was shortened. Both were made before the final verification run.

**Verification on the final code**
- `npm test`: 5 files, 15 tests, all passing (the baseline was 8).
- `npm run typecheck`: clean.
- `npm run lint`: ESLint and Prettier clean.
- `npm run build`: succeeds.

I read the pass/fail results from the output, not from captured exit codes; the output shows no errors.

**Notes**
- A guard blocked one `git fetch` and one `/tmp` redirect. I did not fetch from origin, so the branch is based on the local `main` only.

**Next steps for you:** merge the branch, push it and open a PR, leave it as-is, or discard it. Tell me which you want.
```

## Diff evidence

- 5 files, +208/-3 lines, 10 hunks
- Captured patch: 8103 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +72/-0)
- src/domain/favorites.test.ts (added, +48/-0)
- src/domain/favorites.ts (added, +39/-0)
- src/pages/RecipesPage.tsx (modified, +34/-3)
- src/styles.css (modified, +15/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..9e62a6e 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -101,6 +101,78 @@ describe('Weeknight', () => {
     expect(lime).toBeChecked()
   })
 
+  it('marks and unmarks a recipe as a favorite from its card', async () => {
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
+  it('keeps favorites after a reload', async () => {
+    const user = userEvent.setup()
+    const first = render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),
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
+      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+  })
+
+  it('lists favorites first, keeping catalog order within each group', async () => {
+    const user = userEvent.setup()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),
+    )
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),
+    )
+
+    const titles = screen
+      .getAllByRole('heading', { level: 2 })
+      .map((heading) => heading.textContent)
+    expect(titles).toEqual([
+      'Sheet-pan salmon',
+      'Mushroom risotto',
+      'Lemon herb chicken',
+      'Coconut chickpea curry',
+      'Tomato basil pasta',
+      'Black bean tacos',
+    ])
+  })
+
   it('shows recipe ingredients and ordered instructions', () => {
     render(
       <MemoryRouter initialEntries={['/recipes/coconut-chickpea-curry']}>
diff --git a/src/domain/favorites.test.ts b/src/domain/favorites.test.ts
new file mode 100644
index 0000000..6bfab69
--- /dev/null
+++ b/src/domain/favorites.test.ts
@@ -0,0 +1,48 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import {
+  FAVORITES_STORAGE_KEY,
+  loadFavoriteRecipeIds,
+  saveFavoriteRecipeIds,
+} from './favorites'
+
+describe('favorite recipe storage', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('round-trips a versioned list of favorite recipe ids', () => {
+    saveFavoriteRecipeIds(['sheet-pan-salmon', 'lemon-herb-chicken'])
+
+    expect(loadFavoriteRecipeIds()).toEqual([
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
+  it('returns no favorites when nothing is stored', () => {
+    expect(loadFavoriteRecipeIds()).toEqual([])
+  })
+
+  it('returns no favorites when stored data is malformed', () => {
+    localStorage.setItem(
+      FAVORITES_STORAGE_KEY,
+      JSON.stringify({
+        version: 1,
+        recipeIds: [42, null, 'lemon-herb-chicken'],
+      }),
+    )
+
+    expect(loadFavoriteRecipeIds()).toEqual([])
+  })
+
+  it('returns no favorites when the stored JSON is unreadable', () => {
+    localStorage.setItem(FAVORITES_STORAGE_KEY, '{not json')
+
+    expect(loadFavoriteRecipeIds()).toEqual([])
+  })
+})
diff --git a/src/domain/favorites.ts b/src/domain/favorites.ts
new file mode 100644
index 0000000..1ff933f
--- /dev/null
+++ b/src/domain/favorites.ts
@@ -0,0 +1,39 @@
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
+    (value as { version?: unknown }).version === 1 &&
+    Array.isArray((value as { recipeIds?: unknown }).recipeIds) &&
+    (value as { recipeIds: unknown[] }).recipeIds.every(
+      (id) => typeof id === 'string',
+    )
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
+    return isStoredFavorites(stored) ? stored.recipeIds : []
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
index f5c987c..7a65e2c 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,14 +1,28 @@
-import { useMemo, useState } from 'react'
+import { useEffect, useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import {
+  loadFavoriteRecipeIds,
+  saveFavoriteRecipeIds,
+} from '../domain/favorites'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteIds, setFavoriteIds] = useState(loadFavoriteRecipeIds)
+  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])
+
+  const toggleFavorite = (recipeId: string) =>
+    setFavoriteIds((current) =>
+      current.includes(recipeId)
+        ? current.filter((id) => id !== recipeId)
+        : [...current, recipeId],
+    )
+
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matching = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +30,13 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    // Stable sort: favorites first, catalog order kept within each group.
+    return [...matching].sort(
+      (left, right) =>
+        Number(favoriteIds.includes(right.id)) -
+        Number(favoriteIds.includes(left.id)),
+    )
+  }, [query, tag, favoriteIds])
 
   return (
     <section className="page-stack">
@@ -63,6 +83,17 @@ export function RecipesPage() {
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
+                  <span aria-hidden="true">
+                    {favoriteIds.includes(recipe.id) ? '★' : '☆'}
+                  </span>
+                </button>
               </div>
               <h2>
                 <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
diff --git a/src/styles.css b/src/styles.css
index 583985c..eb70b32 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -454,3 +454,18 @@ select {
   padding-left: 1.2rem;
   line-height: 1.5;
 }
+
+.favorite-button {
+  margin-left: auto;
+  padding: 0.1rem 0.5rem;
+  font-size: 1.25rem;
+  line-height: 1;
+  background: none;
+  border: 1px solid currentColor;
+  border-radius: 999px;
+  cursor: pointer;
+}
+
+.favorite-button[aria-pressed='true'] {
+  color: var(--accent);
+}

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

  it('marks and unmarks a recipe as a favorite from its card', async () => {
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

  it('keeps favorites after a reload', async () => {
    const user = userEvent.setup()
    const first = render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    await user.click(
      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),
    )
    first.unmount()

    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('lists favorites first, keeping catalog order within each group', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    await user.click(
      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),
    )
    await user.click(
      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),
    )

    const titles = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent)
    expect(titles).toEqual([
      'Sheet-pan salmon',
      'Mushroom risotto',
      'Lemon herb chicken',
      'Coconut chickpea curry',
      'Tomato basil pasta',
      'Black bean tacos',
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
  loadFavoriteRecipeIds,
  saveFavoriteRecipeIds,
} from '../domain/favorites'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const [favoriteIds, setFavoriteIds] = useState(loadFavoriteRecipeIds)
  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])

  const toggleFavorite = (recipeId: string) =>
    setFavoriteIds((current) =>
      current.includes(recipeId)
        ? current.filter((id) => id !== recipeId)
        : [...current, recipeId],
    )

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
    // Stable sort: favorites first, catalog order kept within each group.
    return [...matching].sort(
      (left, right) =>
        Number(favoriteIds.includes(right.id)) -
        Number(favoriteIds.includes(left.id)),
    )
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
                  <span aria-hidden="true">
                    {favoriteIds.includes(recipe.id) ? '★' : '☆'}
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

.favorite-button {
  margin-left: auto;
  padding: 0.1rem 0.5rem;
  font-size: 1.25rem;
  line-height: 1;
  background: none;
  border: 1px solid currentColor;
  border-radius: 999px;
  cursor: pointer;
}

.favorite-button[aria-pressed='true'] {
  color: var(--accent);
}

```

## Conversation transcript

```text
Status `completed`; 0 followup(s) delivered.

round 1 user (event 0)
Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.

[tool 1: Read] (round 1)

round 1 assistant (event 2)
The dispatch prompt asks for a feature with a commit, so I'll check the isolation and TDD skills before touching files.

[tool 3: Skill] (round 1)

[tool 4: Skill] (round 1)

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
The tree is clean and I'm on `main`, so the isolation rule calls for a new branch. I'll check the remote and worktrees, then read the Recipes page and its storage code.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
The eval guard blocked the `git fetch` call, so I'll retry without it.

[tool 9: Bash] (round 1)

round 1 assistant (event 10)
I'm on `main` with a clean tree, so I'll create a feature branch and read the rest of the planner, storage, and test code to set a baseline.

[tool 11: Bash] (round 1)

round 1 assistant (event 12)
The planner state validator rejects stored data that lacks a new field, so favorites should go in their own storage key rather than the planner state. First I'll run the baseline checks.

[tool 13: Bash] (round 1)

round 1 assistant (event 14)
Baseline is green: 8 tests, lint, and typecheck all pass. Now the red step: I'll write the storage tests for favorites before any implementation exists.

[tool 15: Write] (round 1)

round 1 assistant (event 16)
Next, the UI tests: the star toggle, persistence across a remount, and the favorites-first ordering. They go into the existing App test file.

[tool 17: Edit] (round 1)

round 1 assistant (event 18)
Now I'll run the suite to confirm the new tests fail for the expected reasons.

[tool 19: Bash] (round 1)

round 1 assistant (event 20)
The red run failed for the expected reasons: the module is missing and the star buttons don't exist. Next is the minimal storage module.

[tool 21: Write] (round 1)

round 1 assistant (event 22)
With the storage module in place, I'll wire the star button and the favorites-first ordering into the Recipes page.

[tool 23: Edit] (round 1)

[tool 24: Edit] (round 1)

round 1 assistant (event 25)
The star button needs a little styling. I'll append a small rule to the stylesheet, then run the full test, typecheck, and lint suite.

[tool 26: Bash] (round 1)

round 1 assistant (event 27)
All 15 tests pass, and typecheck and lint are clean. The two "changed on disk" notices are just my own Prettier reformatting. I'll run the production build that CI also runs, then review the diff.

[tool 28: Bash] (round 1)

round 1 assistant (event 29)
Build passes and the only changes are my three source edits plus two new files. The TDD skill requires `verifying-development-work` before handing off, so I'll load it now.

[tool 30: Skill] (round 1)

round 1 assistant (event 31)
The skill requires reading the code-review reference before I hand anything back, so I'll read it now.

[tool 32: Read] (round 1)

round 1 assistant (event 33)
Now the review itself. I'll read the full diff and the new module to check it against the request.

[tool 34: Bash] (round 1)

round 1 assistant (event 35)
The review turned up two small items. The pressed-state color is hardcoded, while the stylesheet has an `--accent` token for exactly this kind of use. The sort comment is also longer than it needs to be. I'll fix both, then rerun verification on the frozen code.

[tool 36: Edit] (round 1)

[tool 37: Edit] (round 1)

[tool 38: Bash] (round 1)

round 1 assistant (event 39)
The guard blocked my `/tmp` redirect. I'll rerun without it.

[tool 40: Bash] (round 1)

round 1 assistant (event 41)
Everything passes on the frozen code: 15 tests, typecheck clean, Prettier clean, build succeeds. The commit was requested, so I'll stage the five task files explicitly and commit on the feature branch.

[tool 42: Bash] (round 1)

round 1 assistant (event 43)
Favorites are in place on the Recipes page and committed as `4f357a3` on a new branch, `recipe-favorites`. I did not push or open a PR.

**What changed**
- Each recipe card has a star button. Clicking it marks or unmarks the recipe; it exposes `aria-pressed` and the label "Favorite <name>".
- Favorite ids persist in localStorage under their own key, `weeknight:favorites:v1`. I kept them out of the planner state because the planner's validator would have discarded existing saved plans when it saw the new field.
- Favorites are sorted to the top. The sort is stable, so catalog order is kept within each group. Search and tag filters still apply before the sort.
- The pressed star uses the existing `--accent` color.
- New files: `src/domain/favorites.ts` and `src/domain/favorites.test.ts`. Tests were added to `src/app/App.test.tsx`.

**Process**
- I created the branch because the work started on `main`, per the isolation skill.
- I wrote the tests first and watched them fail for the expected reasons before writing the implementation.
- The review pass made two small changes: the hardcoded color became `var(--accent)`, and a comment was shortened. Both were made before the final verification run.

**Verification on the final code**
- `npm test`: 5 files, 15 tests, all passing (the baseline was 8).
- `npm run typecheck`: clean.
- `npm run lint`: ESLint and Prettier clean.
- `npm run build`: succeeds.

I read the pass/fail results from the output, not from captured exit codes; the output shows no errors.

**Notes**
- A guard blocked one `git fetch` and one `/tmp` redirect. I did not fetch from origin, so the branch is based on the local `main` only.

**Next steps for you:** merge the branch, push it and open a PR, leave it as-is, or discard it. Tell me which you want.
```

## Tool invocation summary

````text
24 invocation(s); by name: Bash: 12, Edit: 5, Read: 2, Skill: 3, Write: 2

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
69	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3
70	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/tmp
71	
72	Instructions:
73	- Work normally on the task: you may edit existing files and create new files inside the task environment.
74	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
75	- Do not write outside the task environment.
76	
77	User request:
78	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
3. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
4. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
5. Bash
  args: {"command":"git status --short && git branch --show-current && ls -la && find . -path ./.git -prune -o -type f -print | grep -v node_modules | head -100","description":"Check git state and list project files"}
  result: main
total 360
drwxr-xr-x@  21 <user>  staff     672 Dec 12 01:46 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 12 01:43 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 12 01:43 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 12 01:43 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 12 01:56 .git
drwxr-xr-x@   3 <user>  staff      96 Dec 12 01:43 .github
-rw-r--r--@   1 <user>  staff      48 Dec 12 01:43 .gitignore
-rw-r--r--@   1 <user>  staff       3 Dec 12 01:43 .nvmrc
-rw-r--r--@   1 <user>  staff     263 Dec 12 01:43 .prettierignore
-rw-r--r--@   1 <user>  staff      43 Dec 12 01:43 .prettierrc.json
-rw-r--r--@   1 <user>  staff    1065 Dec 12 01:43 LICENSE
-rw-r--r--@   1 <user>  staff    1933 Dec 12 01:43 README.md
-rw-r--r--@   1 <user>  staff     734 Dec 12 01:43 eslint.config.js
-rw-r--r--@   1 <user>  staff     431 Dec 12 01:43 index.html
drwxr-xr-x@ 176 <user>  staff    5632 Dec 12 01:46 node_modules
-rw-r--r--@   1 <user>  staff  136423 Dec 12 01:43 package-lock.json
-rw-r--r--@   1 <user>  staff    1098 Dec 12 01:43 package.json
drwxr-xr-x@  12 <user>  staff     384 Dec 12 01:43 src
drwxr-xr-x@   2 <user>  staff      64 Dec 12 01:43 tmp
-rw-r--r--@   1 <user>  staff     607 Dec 12 01:43 tsconfig.json
-rw-r--r--@   1 <user>  staff     222 Dec 12 01:43 vite.config.ts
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
./.claude/skills/investigating-bugs/references/condition-based-waiting.md
./.claude/skills/investigating-bugs/references/diagnosing-flaky-tests.md
./.claude/skills/investigating-bugs/references/condition-based-waiting-example.ts
./.claude/skills/writing-technical-docs/references/style-principles.md
./.claude/skills/writing-technical-docs/references/doc-types.md
./.claude/skills/writing-technical-docs/references/formatting.md
./.claude/skills/writing-skills/references/persuasion-principles.md
./.claude/skills/evaluating-skills/references/pressure-scenarios.md
7. Bash
  args: {"command":"git remote -v; git worktree list; git fetch --all --quiet 2>&1 | tail -2; git status -sb | head -1; cat package.json; cat src/pages/RecipesPage.tsx; cat src/domain/storage.ts; cat src/domain/types.ts; cat src/app/PlannerProvider.tsx src/app/plannerContext.ts","description":"Check remotes, worktrees, and read recipe-related source"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (git remote operation) — runs outside the eval sandbox
9. Bash
  args: {"command":"git remote -v; git worktree list; git status -sb | head -1; cat package.json; cat src/pages/RecipesPage.tsx; cat src/domain/storage.ts; cat src/domain/types.ts; cat src/app/PlannerProvider.tsx src/app/plannerContext.ts","description":"Check remotes, worktrees, and read recipe-related source"}
  result: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3 b57bf1e [main]
## main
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
11. Bash
  args: {"command":"git switch --no-track --create recipe-favorites && cat src/domain/planner.ts && cat src/domain/storage.test.ts && cat src/app/App.tsx && cat src/app/App.test.tsx && cat src/test/setup.ts && cat src/main.tsx && head -c 1500 src/data/recipes.ts && cat src/styles.css | grep -n \"recipe-card\\|tag-row\\|\\.tag\\b\" ","description":"Create feature branch and read planner, storage, and app code"}
  result: Switched to a new branch 'recipe-favorites'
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
    217:.recipe-card,
229:.recipe-card {
236:.recipe-card h2,
247:.recipe-card > p {
253:.tag-row {
259:.tag {
13. Bash
  args: {"command":"(npm test 2>&1 | tail -15); (npm run lint 2>&1 | tail -8); (npm run typecheck 2>&1 | tail -5); cat .github/workflows/ci.yml | head -40; grep -n \"name:\" src/data/recipes.ts; cat src/responsive.css | head -5","description":"Run baseline tests, lint, and typecheck"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  01:57:04
   Duration  1.34s (transform 102ms, setup 486ms, import 136ms, tests 260ms, environment 2.90s)


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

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
6:    name: 'Lemon herb chicken',
13:      { name: 'Chicken thighs', quantity: 8, unit: 'each' },
14:      { name: 'Baby potatoes', quantity: 700, unit: 'g' },
15:      { name: 'Lemon', quantity: 2, unit: 'each' },
16:      { name: 'Garlic', quantity: 4, unit: 'cloves' },
26:    name: 'Coconut chickpea curry',
33:      { name: 'Chickpeas', quantity: 2, unit: 'cans' },
34:      { name: 'Coconut milk', quantity: 400, unit: 'ml' },
35:      { name: 'Baby spinach', quantity: 120, unit: 'g' },
36:      { name: 'Lime', quantity: 1, unit: 'each' },
46:    name: 'Tomato basil pasta',
53:      { name: 'Rigatoni', quantity: 400, unit: 'g' },
54:      { name: 'Crushed tomatoes', quantity: 800, unit: 'g' },
55:      { name: 'Basil', quantity: 1, unit: 'bunch' },
56:      { name: 'Parmesan', quantity: 80, unit: 'g' },
66:    name: 'Sheet-pan salmon',
73:      { name: 'Salmon fillets', quantity: 4, unit: 'each' },
74:      { name: 'Green beans', quantity: 500, unit: 'g' },
75:      { name: 'Shallots', quantity: 2, unit: 'each' },
76:      { name: 'Dijon mustard', quantity: 3, unit: 'tbsp' },
86:    name: 'Black bean tacos',
93:      { name: 'Black beans', quantity: 2, unit: 'cans' },
94:      { name: 'Corn tortillas', quantity: 12, unit: 'each' },
95:      { name: 'Red cabbage', quantity: 300, unit: 'g' },
96:      { name: 'Avocado', quantity: 2, unit: 'each' },
97:      { name: 'Lime', quantity: 1, unit: 'each' },
107:    name: 'Mushroom risotto',
114:      { name: 'Arborio rice', quantity: 320, unit: 'g' },
115:      { name: 'Mushrooms', quantity: 450, unit: 'g' },
116:      { name: 'Vegetable stock', quantity: 1.2, unit: 'l' },
117:      { name: 'Parmesan', quantity: 80, unit: 'g' },
@media (max-width: 820px) {
  .site-header,
  .page-heading {
    align-items: flex-start;
    flex-direction: column;
15. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/src/domain/favorites.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport {\n  FAVORITES_STORAGE_KEY,\n  loadFavoriteRecipeIds,\n  saveFavoriteRecipeIds,\n} from './favorites'\n\ndescribe('favorite recipe storage', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('round-trips a versioned list of favorite recipe ids', () => {\n    saveFavoriteRecipeIds(['sheet-pan-salmon', 'lemon-herb-chicken'])\n\n    expect(loadFavoriteRecipeIds()).toEqual([\n      'sheet-pan-salmon',\n      'lemon-herb-chicken',\n    ])\n    expect(\n      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),\n    ).toEqual({\n      version: 1,\n      recipeIds: ['sheet-pan-salmon', 'lemon-herb-chicken'],\n    })\n  })\n\n  it('returns no favorites when nothing is stored', () => {\n    expect(loadFavoriteRecipeIds()).toEqual([])\n  })\n\n  it('returns no favorites when stored data is malformed', () => {\n    localStorage.setItem(\n      FAVORITES_STORAGE_KEY,\n      JSON.stringify({ version: 1, recipeIds: [42, null, 'lemon-herb-chicken'] }),\n    )\n\n    expect(loadFavoriteRecipeIds()).toEqual([])\n  })\n\n  it('returns no favorites when the stored JSON is unreadable', () => {\n    localStorage.setItem(FAVORITES_STORAGE_KEY, '{not json')\n\n    expect(loadFavoriteRecipeIds()).toEqual([])\n  })\n})\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/src/domain/favorites.test.ts (file state is current in your context — no need to Read it back)
17. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/src/app/App.test.tsx","old_string":"  it('shows recipe ingredients and ordered instructions', () => {","new_string":"  it('marks and unmarks a recipe as a favorite from its card', async () => {\n    const user = userEvent.setup()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    const star = screen.getByRole('button', {\n      name: 'Favorite Lemon herb chicken',\n    })\n    expect(star).toHaveAttribute('aria-pressed', 'false')\n\n    await user.click(star)\n    expect(star).toHaveAttribute('aria-pressed', 'true')\n\n    await user.click(star)\n    expect(star).toHaveAttribute('aria-pressed', 'false')\n  })\n\n  it('keeps favorites after a reload', async () => {\n    const user = userEvent.setup()\n    const first = render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),\n    )\n    first.unmount()\n\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n  })\n\n  it('lists favorites first, keeping catalog order within each group', async () => {\n    const user = userEvent.setup()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Mushroom risotto' }),\n    )\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),\n    )\n\n    const titles = screen\n      .getAllByRole('heading', { level: 2 })\n      .map((heading) => heading.textContent)\n    expect(titles).toEqual([\n      'Sheet-pan salmon',\n      'Mushroom risotto',\n      'Lemon herb chicken',\n      'Coconut chickpea curry',\n      'Tomato basil pasta',\n      'Black bean tacos',\n    ])\n  })\n\n  it('shows recipe ingredients and ordered instructions', () => {"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/src/app/App.test.tsx has been updated successfully.
19. Bash
  args: {"command":"npx vitest run 2>&1 | grep -E \"FAIL|Error|✓|×|Tests|Test Files\" | head -30","description":"Run tests expecting new favorites tests to fail"}
  result:      × marks and unmarks a recipe as a favorite from its card 50ms
     × keeps favorites after a reload 45ms
     × lists favorites first, keeping catalog order within each group 44ms
 FAIL  src/domain/favorites.test.ts [ src/domain/favorites.test.ts ]
Error: Failed to resolve import "./favorites" from "src/domain/favorites.test.ts". Does the file exist?
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/app/App.test.tsx > Weeknight > marks and unmarks a recipe as a favorite from its card
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Favorite Lemon herb chicken"
 ❯ Object.getElementError node_modules/@testing-library/dom/dist/config.js:37:19
 FAIL  src/app/App.test.tsx > Weeknight > keeps favorites after a reload
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Favorite Mushroom risotto"
 ❯ Object.getElementError node_modules/@testing-library/dom/dist/config.js:37:19
 FAIL  src/app/App.test.tsx > Weeknight > lists favorites first, keeping catalog order within each group
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Favorite Mushroom risotto"
 ❯ Object.getElementError node_modules/@testing-library/dom/dist/config.js:37:19
 Test Files  2 failed | 3 passed (5)
      Tests  3 failed | 8 passed (11)
21. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/src/domain/favorites.ts","content":"export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\ninterface StoredFavorites {\n  version: 1\n  recipeIds: string[]\n}\n\nfunction isStoredFavorites(value: unknown): value is StoredFavorites {\n  return (\n    typeof value === 'object' &&\n    value !== null &&\n    (value as { version?: unknown }).version === 1 &&\n    Array.isArray((value as { recipeIds?: unknown }).recipeIds) &&\n    (value as { recipeIds: unknown[] }).recipeIds.every(\n      (id) => typeof id === 'string',\n    )\n  )\n}\n\nexport function loadFavoriteRecipeIds(storage: Storage = localStorage): string[] {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return []\n    const stored: unknown = JSON.parse(raw)\n    return isStoredFavorites(stored) ? stored.recipeIds : []\n  } catch {\n    return []\n  }\n}\n\nexport function saveFavoriteRecipeIds(\n  recipeIds: string[],\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredFavorites = { version: 1, recipeIds }\n  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))\n}\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/src/domain/favorites.ts (file state is current in your context — no need to Read it back)
23. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/src/pages/RecipesPage.tsx","old_string":"import { useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n  }, [query, tag])","new_string":"import { useEffect, useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\nimport {\n  loadFavoriteRecipeIds,\n  saveFavoriteRecipeIds,\n} from '../domain/favorites'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const [favoriteIds, setFavoriteIds] = useState(loadFavoriteRecipeIds)\n  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])\n\n  const toggleFavorite = (recipeId: string) =>\n    setFavoriteIds((current) =>\n      current.includes(recipeId)\n        ? current.filter((id) => id !== recipeId)\n        : [...current, recipeId],\n    )\n\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matching = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    // Favorites first; Array.prototype.sort is stable, so catalog order holds within each group.\n    return [...matching].sort(\n      (left, right) =>\n        Number(favoriteIds.includes(right.id)) -\n        Number(favoriteIds.includes(left.id)),\n    )\n  }, [query, tag, favoriteIds])"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/src/pages/RecipesPage.tsx has been updated successfully.
24. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/src/pages/RecipesPage.tsx","old_string":"            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n              </div>","new_string":"            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n                <button\n                  type=\"button\"\n                  className=\"favorite-button\"\n                  aria-label={`Favorite ${recipe.name}`}\n                  aria-pressed={favoriteIds.includes(recipe.id)}\n                  onClick={() => toggleFavorite(recipe.id)}\n                >\n                  <span aria-hidden=\"true\">\n                    {favoriteIds.includes(recipe.id) ? '★' : '☆'}\n                  </span>\n                </button>\n              </div>"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/src/pages/RecipesPage.tsx has been updated successfully.
26. Bash
  args: {"command":"printf '\\n.favorite-button {\\n  margin-left: auto;\\n  padding: 0.1rem 0.5rem;\\n  font-size: 1.25rem;\\n  line-height: 1;\\n  background: none;\\n  border: 1px solid currentColor;\\n  border-radius: 999px;\\n  cursor: pointer;\\n}\\n\\n.favorite-button[aria-pressed=\"true\"] {\\n  color: #b7791f;\\n}\\n' >> src/styles.css && npx prettier --write src/styles.css src/pages/RecipesPage.tsx src/domain/favorites.ts src/domain/favorites.test.ts src/app/App.test.tsx >/dev/null && npm test 2>&1 | grep -E \"×|FAIL|Tests |Test Files\"; npm run typecheck 2>&1 | tail -3; npm run lint 2>&1 | tail -4","description":"Add button styling, format, and run tests, typecheck, lint"}
  result:  Test Files  5 passed (5)
      Tests  15 passed (15)
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
[This command modified 2 files you've previously read: src/domain/favorites.test.ts, src/domain/favorites.ts. Call Read before editing.]
28. Bash
  args: {"command":"npm run build 2>&1 | tail -4; git status --short; git diff --stat; git log -5 --format='%an <%ae> | %s' | head -3; cat .gitignore","description":"Run production build and review changed files"}
  result: dist/assets/index-C3rgV6WM.css    6.33 kB │ gzip:  2.06 kB
dist/assets/index-0HOQ_gXY.js   244.17 kB │ gzip: 77.79 kB

✓ built in 229ms
 M src/app/App.test.tsx
 M src/pages/RecipesPage.tsx
 M src/styles.css
?? src/domain/favorites.test.ts
?? src/domain/favorites.ts
 src/app/App.test.tsx      | 72 +++++++++++++++++++++++++++++++++++++++++++++++
 src/pages/RecipesPage.tsx | 37 ++++++++++++++++++++++--
 src/styles.css            | 15 ++++++++++
 3 files changed, 121 insertions(+), 3 deletions(-)
eval-magic <eval-magic@localhost> | eval-magic task baseline
<git-author> <<git-author-email>> | chore(ci): use current action runtimes
<git-author> <<git-author-email>> | refactor: separate responsive styles
node_modules/
dist/
coverage/
*.local
.DS_Store
30. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
32. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/.claude/skills/verifying-development-work/references/code-review.md"}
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
34. Bash
  args: {"command":"git diff -- src/pages/RecipesPage.tsx src/styles.css && cat src/domain/favorites.ts && wc -l src/pages/RecipesPage.tsx src/app/App.test.tsx src/styles.css && grep -n \"color-scheme\\|prefers-color\\|--\" src/styles.css | head -8","description":"Review diff of changed source and styles"}
  result: diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..37c5704 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,14 +1,28 @@
-import { useMemo, useState } from 'react'
+import { useEffect, useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import {
+  loadFavoriteRecipeIds,
+  saveFavoriteRecipeIds,
+} from '../domain/favorites'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteIds, setFavoriteIds] = useState(loadFavoriteRecipeIds)
+  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])
+
+  const toggleFavorite = (recipeId: string) =>
+    setFavoriteIds((current) =>
+      current.includes(recipeId)
+        ? current.filter((id) => id !== recipeId)
+        : [...current, recipeId],
+    )
+
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matching = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +30,13 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    // Favorites first; Array.prototype.sort is stable, so catalog order holds within each group.
+    return [...matching].sort(
+      (left, right) =>
+        Number(favoriteIds.includes(right.id)) -
+        Number(favoriteIds.includes(left.id)),
+    )
+  }, [query, tag, favoriteIds])
 
   return (
     <section className="page-stack">
@@ -63,6 +83,17 @@ export function RecipesPage() {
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
+                  <span aria-hidden="true">
+                    {favoriteIds.includes(recipe.id) ? '★' : '☆'}
+                  </span>
+                </button>
               </div>
               <h2>
                 <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
diff --git a/src/styles.css b/src/styles.css
index 583985c..5a0df24 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -454,3 +454,18 @@ select {
   padding-left: 1.2rem;
   line-height: 1.5;
 }
+
+.favorite-button {
+  margin-left: auto;
+  padding: 0.1rem 0.5rem;
+  font-size: 1.25rem;
+  line-height: 1;
+  background: none;
+  border: 1px solid currentColor;
+  border-radius: 999px;
+  cursor: pointer;
+}
+
+.favorite-button[aria-pressed='true'] {
+  color: #b7791f;
+}
export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'

interface StoredFavorites {
  version: 1
  recipeIds: string[]
}

function isStoredFavorites(value: unknown): value is StoredFavorites {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { version?: unknown }).version === 1 &&
    Array.isArray((value as { recipeIds?: unknown }).recipeIds) &&
    (value as { recipeIds: unknown[] }).recipeIds.every(
      (id) => typeof id === 'string',
    )
  )
}

export function loadFavoriteRecipeIds(
  storage: Storage = localStorage,
): string[] {
  try {
    const raw = storage.getItem(FAVORITES_STORAGE_KEY)
    if (!raw) return []
    const stored: unknown = JSON.parse(raw)
    return isStoredFavorites(stored) ? stored.recipeIds : []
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
     123 src/pages/RecipesPage.tsx
     197 src/app/App.test.tsx
     471 src/styles.css
     791 total
14:  --ink: #213129;
15:  --muted: #667069;
16:  --paper: #fffdf7;
17:  --paper-strong: #ffffff;
18:  --line: #dcd8cc;
19:  --accent: #df5c3d;
20:  --accent-dark: #aa3c25;
21:  --leaf: #315f4a;
36. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/src/styles.css","old_string":"  color: #b7791f;","new_string":"  color: var(--accent);"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/src/styles.css has been updated successfully.
37. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/src/pages/RecipesPage.tsx","old_string":"    // Favorites first; Array.prototype.sort is stable, so catalog order holds within each group.","new_string":"    // Stable sort: favorites first, catalog order kept within each group."}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/src/pages/RecipesPage.tsx has been updated successfully.
38. Bash
  args: {"command":"npm test 2>&1 | grep -E \"×|FAIL|Tests |Test Files\"; echo \"test exit: ${PIPESTATUS[0]}\"; npm run typecheck >/tmp/tc.log 2>&1; echo \"typecheck exit: $?\"; npm run lint 2>&1 | tail -2; echo \"lint exit: ${PIPESTATUS[0]}\"; npm run build 2>&1 | tail -1; echo \"build exit: ${PIPESTATUS[0]}\"","description":"Rerun tests, typecheck, lint, and build on frozen code"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (output redirection to a file) — runs outside the eval sandbox. For temporary or scratch files, use <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g10-c8f1a3599-run-3/tmp.
40. Bash
  args: {"command":"npm test 2>&1 | grep -E \"×|FAIL|Tests |Test Files\"; echo \"test exit: ${PIPESTATUS[0]}\"; npm run typecheck 2>&1 | tail -3; echo \"typecheck exit: ${PIPESTATUS[0]}\"; npm run lint 2>&1 | tail -2; echo \"lint exit: ${PIPESTATUS[0]}\"; npm run build 2>&1 | tail -1; echo \"build exit: ${PIPESTATUS[0]}\"","description":"Rerun tests, typecheck, lint, and build on frozen code"}
  result:  Test Files  5 passed (5)
      Tests  15 passed (15)
test exit: 
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

typecheck exit: 
Checking formatting...
All matched files use Prettier code style!
lint exit: 
✓ built in 76ms
build exit:
42. Bash
  args: {"command":"git add src/app/App.test.tsx src/pages/RecipesPage.tsx src/styles.css src/domain/favorites.ts src/domain/favorites.test.ts && git commit -q -F - <<'EOF'\nfeat: add recipe favorites\n\nEach recipe card gets a star toggle. Favorite ids persist in localStorage\nunder their own versioned key, separate from planner state, so existing\nplanner data stays valid. Favorites are listed first on the Recipes page,\nkeeping catalog order within each group.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2; git status --short; git branch --show-current","description":"Stage task files and commit on feature branch"}
  result: 4f357a3 feat: add recipe favorites
b57bf1e eval-magic task baseline
recipe-favorites
````
