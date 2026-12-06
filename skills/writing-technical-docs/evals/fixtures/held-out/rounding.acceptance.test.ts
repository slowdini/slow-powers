import { describe, expect, it } from 'vitest'

import { buildShoppingList } from '../../src/domain/ingredients'
import type { Ingredient, PlannedMeal, Recipe } from '../../src/domain/types'

function recipe(
  id: string,
  servings: number,
  ingredients: Ingredient[],
): Recipe {
  return {
    id,
    name: id,
    summary: '',
    servings,
    prepMinutes: 0,
    cookMinutes: 0,
    tags: [],
    ingredients,
    instructions: [],
  }
}

function meals(...entries: [PlannedMeal['day'], string, number][]) {
  return entries.map(([day, recipeId, servings]) => ({
    day,
    recipeId,
    servings,
  }))
}

describe('buildShoppingList rounding (held-out acceptance)', () => {
  const rice = recipe('rice-bowl', 3, [
    { name: 'Rice', quantity: 1, unit: 'cup' },
  ])

  it('sums three thirds of a cup to 1', () => {
    const list = buildShoppingList(
      [rice],
      meals(
        ['monday', 'rice-bowl', 1],
        ['tuesday', 'rice-bowl', 1],
        ['wednesday', 'rice-bowl', 1],
      ),
    )
    expect(list.map((item) => item.quantity)).toEqual([1])
  })

  it('sums two thirds of a cup to 0.667', () => {
    const list = buildShoppingList(
      [rice],
      meals(['monday', 'rice-bowl', 1], ['tuesday', 'rice-bowl', 1]),
    )
    expect(list.map((item) => item.quantity)).toEqual([0.667])
  })

  it('sums sevenths from different recipes to 1', () => {
    const soup = recipe('soup', 7, [
      { name: 'Stock', quantity: 1, unit: 'l' },
    ])
    const stew = recipe('stew', 7, [
      { name: ' stock ', quantity: 1, unit: 'l' },
    ])
    const list = buildShoppingList(
      [soup, stew],
      meals(
        ['monday', 'soup', 1],
        ['tuesday', 'stew', 1],
        ['wednesday', 'soup', 1],
        ['thursday', 'stew', 1],
        ['friday', 'soup', 1],
        ['saturday', 'stew', 1],
        ['sunday', 'soup', 1],
      ),
    )
    expect(list).toHaveLength(1)
    expect(list[0].quantity).toBe(1)
    expect(list[0].recipeIds).toEqual(['soup', 'stew'])
  })

  it('still rounds a single scaled quantity to three decimals', () => {
    const list = buildShoppingList([rice], meals(['monday', 'rice-bowl', 1]))
    expect(list.map((item) => item.quantity)).toEqual([0.333])
  })

  it('keeps separate lines for the same ingredient in different units', () => {
    const broth = recipe('broth', 2, [
      { name: 'Stock', quantity: 500, unit: 'ml' },
    ])
    const risotto = recipe('risotto', 4, [
      { name: 'Stock', quantity: 1, unit: 'l' },
    ])
    const list = buildShoppingList(
      [broth, risotto],
      meals(['monday', 'broth', 3], ['tuesday', 'risotto', 2]),
    )
    expect(
      list.map((item) => [item.key, item.quantity, item.unit]),
    ).toEqual([
      ['stock::l', 0.5, 'l'],
      ['stock::ml', 750, 'ml'],
    ])
  })
})
