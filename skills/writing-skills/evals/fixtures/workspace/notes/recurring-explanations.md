# Things I keep re-explaining

Three explanations I have typed out at least three times each. I want to stop.

## 1. Adding a recipe

New recipes go at the end of the `recipes` array in `src/data/recipes.ts`. Two things go
wrong every time:

- `unit` has to be spelled exactly like the units already in the catalog (`g`, `ml`, `l`,
  `each`, `cans`, `cloves`, `bunch`, `tbsp`). The shopping list only merges ingredients
  whose name and unit both match, so `grams` or `can` gives you two lines for the same
  thing.
- `tags` should reuse an existing tag where one fits (`vegan`, `vegetarian`,
  `gluten-free`, `quick`, `one-pan`, `one-pot`, `weekend`). The tag filter on the catalog
  page is built from whatever strings are in the data, so `veggie` becomes a new filter
  option with one recipe in it.

## 2. Recipe ids

The id is the URL (`/recipes/<id>`), so it has to be lowercase kebab-case and unique.
Twice last month a PR was merged with a bad one: first `Chili_Verde`, then a second
`mushroom-risotto`. Nobody noticed until the detail page showed the wrong recipe.

## 3. Finding the test that poisons another test

Not a Weeknight thing; I explained it again on Larder last week. When a test passes on its
own and fails in the full run, the failing test is usually the victim. Don't start by
reading it. Find the polluter by bisection:

1. Confirm it: run the failing file alone (passes), then the full suite (fails).
2. List the test files that run before it, in order.
3. Run the first half of that list plus the victim. If it fails, the polluter is in that
   half; otherwise it is in the other half.
4. Repeat until one file is left, then bisect the tests inside that file the same way.
5. Only then look at what that test leaves behind: module state, fake timers, storage,
   environment variables.

Agents skip straight to step 5 on the victim and burn an hour.
