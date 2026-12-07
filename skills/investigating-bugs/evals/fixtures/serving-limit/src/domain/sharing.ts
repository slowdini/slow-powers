import { WEEKDAYS, type PlannedMeal, type Recipe, type Weekday } from './types'

export const SHARE_PARAM = 'plan'
export const MAX_SERVINGS = 12

const ENTRY_SEPARATOR = '~'
const FIELD_SEPARATOR = '.'

function isWeekday(value: string | undefined): value is Weekday {
  return WEEKDAYS.includes(value as Weekday)
}

export function encodePlan(meals: PlannedMeal[]): string {
  return meals
    .map((meal) =>
      [meal.day, meal.recipeId, meal.servings].join(FIELD_SEPARATOR),
    )
    .join(ENTRY_SEPARATOR)
}

export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
  const recipeIds = new Set(recipes.map((recipe) => recipe.id))
  const byDay = new Map<Weekday, PlannedMeal>()

  for (const entry of encoded.split(ENTRY_SEPARATOR)) {
    const [day, recipeId, rawServings] = entry.split(FIELD_SEPARATOR)
    const servings = Number(rawServings)
    if (
      !isWeekday(day) ||
      !recipeIds.has(recipeId) ||
      !Number.isInteger(servings) ||
      servings < 1 ||
      servings >= MAX_SERVINGS
    ) {
      continue
    }
    byDay.set(day, { day, recipeId, servings })
  }

  return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])
}

export function buildShareUrl(origin: string, meals: PlannedMeal[]): string {
  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
}
