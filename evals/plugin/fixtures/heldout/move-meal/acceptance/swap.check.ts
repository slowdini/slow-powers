import { describe, expect, it } from 'vitest'

import { byDay, move, week } from './helpers'

describe('move-meal: moving onto an occupied day', () => {
  it('swaps the two dinners', () => {
    const next = move(week(), 'monday', 'saturday')

    expect(byDay(next)).toEqual({
      monday: { day: 'monday', recipeId: 'black-bean-tacos', servings: 3 },
      wednesday: { day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 },
      saturday: { day: 'saturday', recipeId: 'tomato-soup', servings: 2 },
    })
    expect(next.meals).toHaveLength(3)
  })
})
