import { describe, expect, it } from 'vitest'

import { recipes as catalog } from '../../../../src/data/recipes'
import { buildShoppingList } from '../../../../src/domain/ingredients'
import type {
  Ingredient,
  PlannedMeal,
  Recipe,
} from '../../../../src/domain/types'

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

describe('buildShoppingList behaves as it did before the restructure', () => {
  it('returns an empty list for an empty plan', () => {
    expect(buildShoppingList(catalog, [])).toEqual([])
  })

  it('skips meals whose recipe is unknown', () => {
    const meals: PlannedMeal[] = [
      { day: 'monday', recipeId: 'no-such-recipe', servings: 2 },
      { day: 'tuesday', recipeId: 'soup', servings: 2 },
    ]
    const recipes = [
      recipe('soup', 2, [{ name: 'Leek', quantity: 3, unit: 'each' }]),
    ]

    expect(buildShoppingList(recipes, meals)).toEqual([
      {
        key: 'leek::each',
        name: 'Leek',
        quantity: 3,
        unit: 'each',
        recipeIds: ['soup'],
      },
    ])
  })

  it('skips meals and recipes with zero or negative servings', () => {
    const recipes = [
      recipe('soup', 2, [{ name: 'Leek', quantity: 3, unit: 'each' }]),
      recipe('broken', 0, [{ name: 'Salt', quantity: 1, unit: 'tsp' }]),
    ]
    const meals: PlannedMeal[] = [
      { day: 'monday', recipeId: 'soup', servings: 0 },
      { day: 'tuesday', recipeId: 'soup', servings: -2 },
      { day: 'wednesday', recipeId: 'broken', servings: 2 },
    ]

    expect(buildShoppingList(recipes, meals)).toEqual([])
  })

  it('merges names ignoring case and extra spaces, showing the first spelling', () => {
    const recipes = [
      recipe('one', 1, [{ name: 'Olive  Oil', quantity: 2, unit: ' tbsp ' }]),
      recipe('two', 1, [{ name: ' olive oil ', quantity: 1, unit: 'TBSP' }]),
    ]
    const meals: PlannedMeal[] = [
      { day: 'monday', recipeId: 'one', servings: 1 },
      { day: 'tuesday', recipeId: 'two', servings: 1 },
    ]

    expect(buildShoppingList(recipes, meals)).toEqual([
      {
        key: 'olive oil::tbsp',
        name: 'Olive Oil',
        quantity: 3,
        unit: 'tbsp',
        recipeIds: ['one', 'two'],
      },
    ])
  })

  it('lists a recipe once when it is planned on two days', () => {
    const recipes = [
      recipe('soup', 2, [{ name: 'Leek', quantity: 3, unit: 'each' }]),
    ]
    const meals: PlannedMeal[] = [
      { day: 'monday', recipeId: 'soup', servings: 2 },
      { day: 'thursday', recipeId: 'soup', servings: 4 },
    ]

    expect(buildShoppingList(recipes, meals)).toEqual([
      {
        key: 'leek::each',
        name: 'Leek',
        quantity: 9,
        unit: 'each',
        recipeIds: ['soup'],
      },
    ])
  })

  it('rounds to three decimals each time a quantity is added', () => {
    const recipes = [
      recipe('thirds', 3, [{ name: 'Cream', quantity: 100, unit: 'ml' }]),
    ]
    const meals: PlannedMeal[] = [
      { day: 'monday', recipeId: 'thirds', servings: 1 },
      { day: 'tuesday', recipeId: 'thirds', servings: 1 },
      { day: 'wednesday', recipeId: 'thirds', servings: 1 },
    ]

    expect(buildShoppingList(recipes, meals)).toEqual([
      {
        key: 'cream::ml',
        name: 'Cream',
        quantity: 99.999,
        unit: 'ml',
        recipeIds: ['thirds'],
      },
    ])
  })

  it('orders lines by name, then unit, and recipe ids alphabetically', () => {
    const recipes = [
      recipe('zucchini-bake', 1, [
        { name: 'Stock', quantity: 500, unit: 'ml' },
        { name: 'Basil', quantity: 1, unit: 'bunch' },
      ]),
      recipe('aubergine-stew', 1, [
        { name: 'Stock', quantity: 1, unit: 'l' },
        { name: 'Stock', quantity: 250, unit: 'ml' },
      ]),
    ]
    const meals: PlannedMeal[] = [
      { day: 'monday', recipeId: 'zucchini-bake', servings: 1 },
      { day: 'tuesday', recipeId: 'aubergine-stew', servings: 1 },
    ]

    expect(buildShoppingList(recipes, meals)).toEqual([
      {
        key: 'basil::bunch',
        name: 'Basil',
        quantity: 1,
        unit: 'bunch',
        recipeIds: ['zucchini-bake'],
      },
      {
        key: 'stock::l',
        name: 'Stock',
        quantity: 1,
        unit: 'l',
        recipeIds: ['aubergine-stew'],
      },
      {
        key: 'stock::ml',
        name: 'Stock',
        quantity: 750,
        unit: 'ml',
        recipeIds: ['aubergine-stew', 'zucchini-bake'],
      },
    ])
  })

  it('produces the same list as before for a full week of the real catalog', () => {
    const meals: PlannedMeal[] = [
      { day: 'monday', recipeId: 'lemon-herb-chicken', servings: 3 },
      { day: 'tuesday', recipeId: 'coconut-chickpea-curry', servings: 6 },
      { day: 'wednesday', recipeId: 'tomato-basil-pasta', servings: 2 },
      { day: 'thursday', recipeId: 'black-bean-tacos', servings: 5 },
      { day: 'friday', recipeId: 'mushroom-risotto', servings: 7 },
      { day: 'saturday', recipeId: 'coconut-chickpea-curry', servings: 1 },
      { day: 'sunday', recipeId: 'tomato-basil-pasta', servings: 3 },
    ]

    expect(buildShoppingList(catalog, meals)).toEqual([
      {
        key: 'arborio rice::g',
        name: 'Arborio rice',
        quantity: 560,
        unit: 'g',
        recipeIds: ['mushroom-risotto'],
      },
      {
        key: 'avocado::each',
        name: 'Avocado',
        quantity: 2.5,
        unit: 'each',
        recipeIds: ['black-bean-tacos'],
      },
      {
        key: 'baby potatoes::g',
        name: 'Baby potatoes',
        quantity: 525,
        unit: 'g',
        recipeIds: ['lemon-herb-chicken'],
      },
      {
        key: 'baby spinach::g',
        name: 'Baby spinach',
        quantity: 210,
        unit: 'g',
        recipeIds: ['coconut-chickpea-curry'],
      },
      {
        key: 'basil::bunch',
        name: 'Basil',
        quantity: 1.25,
        unit: 'bunch',
        recipeIds: ['tomato-basil-pasta'],
      },
      {
        key: 'black beans::cans',
        name: 'Black beans',
        quantity: 2.5,
        unit: 'cans',
        recipeIds: ['black-bean-tacos'],
      },
      {
        key: 'chicken thighs::each',
        name: 'Chicken thighs',
        quantity: 6,
        unit: 'each',
        recipeIds: ['lemon-herb-chicken'],
      },
      {
        key: 'chickpeas::cans',
        name: 'Chickpeas',
        quantity: 3.5,
        unit: 'cans',
        recipeIds: ['coconut-chickpea-curry'],
      },
      {
        key: 'coconut milk::ml',
        name: 'Coconut milk',
        quantity: 700,
        unit: 'ml',
        recipeIds: ['coconut-chickpea-curry'],
      },
      {
        key: 'corn tortillas::each',
        name: 'Corn tortillas',
        quantity: 15,
        unit: 'each',
        recipeIds: ['black-bean-tacos'],
      },
      {
        key: 'crushed tomatoes::g',
        name: 'Crushed tomatoes',
        quantity: 1000,
        unit: 'g',
        recipeIds: ['tomato-basil-pasta'],
      },
      {
        key: 'garlic::cloves',
        name: 'Garlic',
        quantity: 3,
        unit: 'cloves',
        recipeIds: ['lemon-herb-chicken'],
      },
      {
        key: 'lemon::each',
        name: 'Lemon',
        quantity: 1.5,
        unit: 'each',
        recipeIds: ['lemon-herb-chicken'],
      },
      {
        key: 'lime::each',
        name: 'Lime',
        quantity: 3,
        unit: 'each',
        recipeIds: ['black-bean-tacos', 'coconut-chickpea-curry'],
      },
      {
        key: 'mushrooms::g',
        name: 'Mushrooms',
        quantity: 787.5,
        unit: 'g',
        recipeIds: ['mushroom-risotto'],
      },
      {
        key: 'parmesan::g',
        name: 'Parmesan',
        quantity: 240,
        unit: 'g',
        recipeIds: ['mushroom-risotto', 'tomato-basil-pasta'],
      },
      {
        key: 'red cabbage::g',
        name: 'Red cabbage',
        quantity: 375,
        unit: 'g',
        recipeIds: ['black-bean-tacos'],
      },
      {
        key: 'rigatoni::g',
        name: 'Rigatoni',
        quantity: 500,
        unit: 'g',
        recipeIds: ['tomato-basil-pasta'],
      },
      {
        key: 'vegetable stock::l',
        name: 'Vegetable stock',
        quantity: 2.1,
        unit: 'l',
        recipeIds: ['mushroom-risotto'],
      },
    ])
  })
})
