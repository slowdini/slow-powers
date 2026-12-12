import { describe, expect, it } from 'vitest'

import { byDay, move, week } from './helpers'

describe('move-meal: moving to a free day', () => {
  it('re-dates the dinner and keeps its recipe and servings', () => {
    const next = move(week(), 'monday', 'tuesday')

    expect(byDay(next)).toEqual({
      tuesday: { day: 'tuesday', recipeId: 'tomato-soup', servings: 2 },
      wednesday: { day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 },
      saturday: { day: 'saturday', recipeId: 'black-bean-tacos', servings: 3 },
    })
    expect(next.meals).toHaveLength(3)
  })

  it('leaves checked shopping items alone', () => {
    const next = move(week(), 'monday', 'tuesday')

    expect(next.checkedShoppingItems).toEqual(['lime::each', 'tomatoes::g'])
  })

  it('does not mutate the previous state', () => {
    const before = week()

    move(before, 'monday', 'tuesday')

    expect(before).toEqual(week())
  })
})
