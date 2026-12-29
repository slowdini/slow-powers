import type { PlannedMeal, Recipe, ShoppingItem } from './types'

interface MetricUnit {
  base: string
  factor: number
}

const METRIC_UNITS: Record<string, MetricUnit> = {
  ml: { base: 'ml', factor: 1 },
  l: { base: 'ml', factor: 1000 },
  g: { base: 'g', factor: 1 },
  kg: { base: 'g', factor: 1000 },
}

const LARGE_UNITS: Record<string, string> = { ml: 'l', g: 'kg' }

// Own properties only: a unit named like an Object.prototype member
// ("constructor") is an ordinary unit.
function lookup<T>(table: Record<string, T>, key: string): T | undefined {
  return Object.hasOwn(table, key) ? table[key] : undefined
}

function normalized(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}

function rounded(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000
}

function inBaseUnit(
  quantity: number,
  unit: string,
): { quantity: number; unit: string } {
  const metric = lookup(METRIC_UNITS, normalized(unit))
  if (!metric) return { quantity, unit }
  return { quantity: quantity * metric.factor, unit: metric.base }
}

function inDisplayUnit(item: ShoppingItem): ShoppingItem {
  const large = lookup(LARGE_UNITS, item.unit)
  if (large && item.quantity >= 1000) {
    return { ...item, quantity: rounded(item.quantity / 1000), unit: large }
  }
  return item
}

export function buildShoppingList(
  recipes: Recipe[],
  meals: PlannedMeal[],
): ShoppingItem[] {
  const recipesById = new Map(recipes.map((recipe) => [recipe.id, recipe]))
  const items = new Map<
    string,
    Omit<ShoppingItem, 'recipeIds'> & { recipeIds: Set<string> }
  >()

  for (const meal of meals) {
    const recipe = recipesById.get(meal.recipeId)
    if (!recipe || recipe.servings <= 0 || meal.servings <= 0) continue

    const scale = meal.servings / recipe.servings
    for (const ingredient of recipe.ingredients) {
      const name = ingredient.name.trim().replace(/\s+/g, ' ')
      const { quantity, unit } = inBaseUnit(
        ingredient.quantity * scale,
        ingredient.unit.trim(),
      )
      const key = `${normalized(name)}::${normalized(unit)}`
      const existing = items.get(key)

      if (existing) {
        existing.quantity = rounded(existing.quantity + quantity)
        existing.recipeIds.add(recipe.id)
      } else {
        items.set(key, {
          key,
          name,
          quantity: rounded(quantity),
          unit,
          recipeIds: new Set([recipe.id]),
        })
      }
    }
  }

  return [...items.values()]
    .map((item) => ({
      ...item,
      recipeIds: [...item.recipeIds].sort(),
    }))
    .map(inDisplayUnit)
    .sort(
      (left, right) =>
        left.name.localeCompare(right.name) ||
        left.unit.localeCompare(right.unit),
    )
}
