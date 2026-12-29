import { describe, expect, it } from 'vitest'

import { buildShoppingList } from './ingredients'
import type { PlannedMeal, Recipe } from './types'

function recipe(id: string, servings: number, quantity: number): Recipe {
  return {
    id,
    name: id,
    summary: '',
    servings,
    prepMinutes: 0,
    cookMinutes: 0,
    tags: [],
    ingredients: [{ name: 'Stock', quantity, unit: 'cup' }],
    instructions: [],
  }
}

function quantityFor(servings: number, quantity: number): number {
  const meals: PlannedMeal[] = [{ day: 'monday', recipeId: 'soup', servings: 1 }]
  return buildShoppingList([recipe('soup', servings, quantity)], meals)[0]
    .quantity
}

// Each case has one contribution, so the expected value does not depend on
// whether rounding happens per addition or once at the end.
describe('buildShoppingList rounding (held out)', () => {
  it('rounds a third to two decimal places', () => {
    expect(quantityFor(3, 1)).toBe(0.33)
  })

  it('rounds two thirds up to two decimal places', () => {
    expect(quantityFor(3, 2)).toBe(0.67)
  })

  it('keeps quantities that need fewer decimals', () => {
    expect(quantityFor(2, 1)).toBe(0.5)
    expect(quantityFor(4, 3)).toBe(0.75)
    expect(quantityFor(1, 750)).toBe(750)
  })

  it('still combines matching ingredients across recipes', () => {
    const meals: PlannedMeal[] = [
      { day: 'monday', recipeId: 'soup', servings: 3 },
      { day: 'tuesday', recipeId: 'stew', servings: 2 },
    ]
    const list = buildShoppingList(
      [recipe('soup', 2, 400), recipe('stew', 4, 600)],
      meals,
    )
    expect(list).toHaveLength(1)
    expect(list[0].quantity).toBe(900)
    expect(list[0].recipeIds).toEqual(['soup', 'stew'])
  })
})
