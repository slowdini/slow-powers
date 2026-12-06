import { describe, expect, it } from 'vitest'

import { buildShoppingList } from './ingredients'
import type { PlannedMeal, Recipe } from './types'

const recipes: Recipe[] = [
  {
    id: 'broth',
    name: 'Broth',
    summary: '',
    servings: 4,
    prepMinutes: 0,
    cookMinutes: 0,
    tags: [],
    ingredients: [
      { name: 'Saffron', quantity: 0.004, unit: 'g' },
      { name: 'Stock', quantity: 2, unit: 'l' },
    ],
    instructions: [],
  },
]

describe('buildShoppingList zero quantities (held out)', () => {
  it('leaves out an item whose rounded quantity is 0', () => {
    const meals: PlannedMeal[] = [
      { day: 'monday', recipeId: 'broth', servings: 4 },
    ]
    expect(buildShoppingList(recipes, meals).map((item) => item.name)).toEqual([
      'Stock',
    ])
  })

  it('keeps an item once its quantity rounds above 0', () => {
    const meals: PlannedMeal[] = [
      { day: 'monday', recipeId: 'broth', servings: 12 },
    ]
    const list = buildShoppingList(recipes, meals)
    expect(list.map((item) => item.name)).toEqual(['Saffron', 'Stock'])
    expect(list[0].quantity).toBe(0.01)
  })
})
