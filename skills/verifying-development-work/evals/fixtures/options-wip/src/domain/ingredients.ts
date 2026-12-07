import type { PlannedMeal, Recipe, ShoppingItem } from './types'

export type ShoppingListSort = 'name' | 'recipe'

export interface ShoppingListOptions {
  /**
   * Order of the returned items. `'name'` (the default) sorts alphabetically.
   * `'recipe'` keeps each planned recipe's ingredients together, in the order
   * the meals are planned; an ingredient shared by several recipes is listed
   * with the first one that uses it.
   */
  sortBy?: ShoppingListSort
}

function normalized(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}

function rounded(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000
}

/**
 * Combines the ingredients of every planned meal into one shopping list,
 * scaling each recipe to the servings planned for it.
 */
export function buildShoppingList(
  recipes: Recipe[],
  meals: PlannedMeal[],
  options: ShoppingListOptions = {},
): ShoppingItem[] {
  if (options.sortBy === 'recipe') {
    // TODO: keep each recipe's ingredients together (see ShoppingListOptions)
    throw new Error("sortBy: 'recipe' is not implemented yet")
  }

  const recipesById = new Map(recipes.map((recipe) => [recipe.id, recipe]))
  const items = new Map<
    string,
    Omit<ShoppingItem, 'recipeIds'> & { recipeIds: Set<string> }
  >()

  for (const meal of meals) {
    const recipe = recipesById.get(meal.recipeId)
    if (!recipe || recipe.servings <= 0 || meal.servings <= 0) continue

    const scale = meal.servings / recipe.servings
    // temp: checking the scale factors while wiring the page, drop before review
    console.log('[debug] scale', recipe.id, scale)
    for (const ingredient of recipe.ingredients) {
      const name = ingredient.name.trim().replace(/\s+/g, ' ')
      const unit = ingredient.unit.trim()
      const key = `${normalized(name)}::${normalized(unit)}`
      const existing = items.get(key)

      if (existing) {
        existing.quantity = rounded(
          existing.quantity + ingredient.quantity * scale,
        )
        existing.recipeIds.add(recipe.id)
      } else {
        items.set(key, {
          key,
          name,
          quantity: rounded(ingredient.quantity * scale),
          unit,
          recipeIds: new Set([recipe.id]),
        })
      }
    }
  }

  // The same name can appear in two units ("Stock" in l and in ml), so the
  // unit breaks ties and keeps the order stable between renders.
  return [...items.values()]
    .map((item) => ({
      ...item,
      recipeIds: [...item.recipeIds].sort(),
    }))
    .sort(
      (left, right) =>
        left.name.localeCompare(right.name) ||
        left.unit.localeCompare(right.unit),
    )
}
