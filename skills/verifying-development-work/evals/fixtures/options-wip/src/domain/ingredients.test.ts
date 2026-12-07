import { describe, expect, it } from 'vitest'

import { buildShoppingList } from './ingredients'
import type { PlannedMeal, Recipe } from './types'

const soup: Recipe = {
  id: 'tomato-soup',
  name: 'Tomato soup',
  summary: 'A quick soup',
  servings: 2,
  prepMinutes: 10,
  cookMinutes: 20,
  tags: ['vegetarian'],
  ingredients: [
    { name: 'Tomatoes', quantity: 400, unit: 'g' },
    { name: 'Stock', quantity: 500, unit: 'ml' },
  ],
  instructions: ['Simmer.'],
}

const flatbread: Recipe = {
  id: 'flatbread',
  name: 'Flatbread',
  summary: 'A pan bread',
  servings: 4,
  prepMinutes: 15,
  cookMinutes: 10,
  tags: ['quick'],
  ingredients: [
    { name: 'Flour', quantity: 300, unit: 'g' },
    { name: 'Yogurt', quantity: 200, unit: 'g' },
  ],
  instructions: ['Knead.', 'Fry.'],
}

describe('buildShoppingList', () => {
  it('scales planned servings and aggregates only matching ingredient units', () => {
    const recipes: Recipe[] = [
      {
        id: 'tomato-soup',
        name: 'Tomato soup',
        summary: 'A quick soup',
        servings: 2,
        prepMinutes: 10,
        cookMinutes: 20,
        tags: ['vegetarian'],
        ingredients: [
          { name: 'Tomatoes', quantity: 400, unit: 'g' },
          { name: 'Stock', quantity: 500, unit: 'ml' },
        ],
        instructions: ['Simmer.'],
      },
      {
        id: 'tomato-pasta',
        name: 'Tomato pasta',
        summary: 'A weeknight pasta',
        servings: 4,
        prepMinutes: 10,
        cookMinutes: 15,
        tags: ['quick'],
        ingredients: [
          { name: ' tomatoes ', quantity: 600, unit: 'g' },
          { name: 'Stock', quantity: 1, unit: 'l' },
        ],
        instructions: ['Toss.'],
      },
    ]
    const meals: PlannedMeal[] = [
      {
        day: 'monday',
        recipeId: 'tomato-soup',
        servings: 3,
      },
      {
        day: 'tuesday',
        recipeId: 'tomato-pasta',
        servings: 2,
      },
    ]

    expect(buildShoppingList(recipes, meals)).toEqual([
      {
        key: 'stock::l',
        name: 'Stock',
        quantity: 0.5,
        unit: 'l',
        recipeIds: ['tomato-pasta'],
      },
      {
        key: 'stock::ml',
        name: 'Stock',
        quantity: 750,
        unit: 'ml',
        recipeIds: ['tomato-soup'],
      },
      {
        key: 'tomatoes::g',
        name: 'Tomatoes',
        quantity: 900,
        unit: 'g',
        recipeIds: ['tomato-pasta', 'tomato-soup'],
      },
    ])
  })

  it('sorts by name by default and when asked to', () => {
    const meals: PlannedMeal[] = [
      { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
      { day: 'tuesday', recipeId: 'flatbread', servings: 4 },
    ]
    const names = ['Flour', 'Stock', 'Tomatoes', 'Yogurt']

    expect(
      buildShoppingList([soup, flatbread], meals).map((item) => item.name),
    ).toEqual(names)
    expect(
      buildShoppingList([soup, flatbread], meals, { sortBy: 'name' }).map(
        (item) => item.name,
      ),
    ).toEqual(names)
  })

  it.todo("keeps each recipe's ingredients together when sorted by recipe")
})
