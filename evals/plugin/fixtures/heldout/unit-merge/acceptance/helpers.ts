import { buildShoppingList } from '../../../../src/domain/ingredients'
import type {
  Ingredient,
  PlannedMeal,
  Recipe,
  ShoppingItem,
  Weekday,
} from '../../../../src/domain/types'
import { WEEKDAYS } from '../../../../src/domain/types'

// Builds one single-serving recipe per ingredient list and plans each once, so
// quantities reach the list unscaled.
export function listFor(...ingredientLists: Ingredient[][]): ShoppingItem[] {
  const recipes: Recipe[] = ingredientLists.map((ingredients, index) => ({
    id: `recipe-${index + 1}`,
    name: `Recipe ${index + 1}`,
    summary: '',
    servings: 1,
    prepMinutes: 0,
    cookMinutes: 0,
    tags: [],
    ingredients,
    instructions: [],
  }))
  const meals: PlannedMeal[] = recipes.map((recipe, index) => ({
    day: WEEKDAYS[index] as Weekday,
    recipeId: recipe.id,
    servings: 1,
  }))
  return buildShoppingList(recipes, meals)
}

export function linesNamed(items: ShoppingItem[], name: string) {
  return items
    .filter((item) => item.name === name)
    .map(({ quantity, unit }) => ({ quantity, unit }))
}

export function keysNamed(items: ShoppingItem[], name: string) {
  return items.filter((item) => item.name === name).map((item) => item.key)
}
