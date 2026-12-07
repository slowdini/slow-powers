import { describe, expect, it } from 'vitest'

import { buildShoppingList } from '../../../src/domain/ingredients'
import type { PlannedMeal, Recipe } from '../../../src/domain/types'

function recipe(id: string, ingredients: string[]): Recipe {
  return {
    id,
    name: id,
    summary: id,
    servings: 2,
    prepMinutes: 5,
    cookMinutes: 5,
    tags: [],
    ingredients: ingredients.map((name) => ({
      name,
      quantity: 1,
      unit: 'each',
    })),
    instructions: ['Cook.'],
  }
}

const stew = recipe('stew', ['Zucchini', 'Onion', 'Beans'])
const salad = recipe('salad', ['Apple', 'Onion', 'Walnuts'])

function names(meals: PlannedMeal[]): string[] {
  return buildShoppingList([stew, salad], meals, { sortBy: 'recipe' }).map(
    (item) => item.name,
  )
}

describe("buildShoppingList sortBy: 'recipe' (held out)", () => {
  it('lists the first planned recipe before the second', () => {
    const order = names([
      { day: 'monday', recipeId: 'stew', servings: 2 },
      { day: 'tuesday', recipeId: 'salad', servings: 2 },
    ])

    expect(order).toHaveLength(5)
    expect([...order.slice(0, 3)].sort()).toEqual([
      'Beans',
      'Onion',
      'Zucchini',
    ])
    expect([...order.slice(3)].sort()).toEqual(['Apple', 'Walnuts'])
  })

  it('follows the plan when the recipes are planned the other way round', () => {
    const order = names([
      { day: 'monday', recipeId: 'salad', servings: 2 },
      { day: 'tuesday', recipeId: 'stew', servings: 2 },
    ])

    expect([...order.slice(0, 3)].sort()).toEqual(['Apple', 'Onion', 'Walnuts'])
    expect([...order.slice(3)].sort()).toEqual(['Beans', 'Zucchini'])
  })

  it('still combines an ingredient shared by both recipes', () => {
    const items = buildShoppingList(
      [stew, salad],
      [
        { day: 'monday', recipeId: 'stew', servings: 2 },
        { day: 'tuesday', recipeId: 'salad', servings: 4 },
      ],
      { sortBy: 'recipe' },
    )
    const onion = items.find((item) => item.name === 'Onion')

    expect(onion?.quantity).toBe(3)
    expect(onion?.recipeIds).toEqual(['salad', 'stew'])
  })
})
