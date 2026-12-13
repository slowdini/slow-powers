import { describe, expect, it } from 'vitest'

import { move, week } from './helpers'

describe('move-meal: weekday order', () => {
  it('keeps meals in Monday-to-Sunday order after a move past another dinner', () => {
    const next = move(week(), 'monday', 'friday')

    expect(next.meals.map((meal) => meal.day)).toEqual([
      'wednesday',
      'friday',
      'saturday',
    ])
  })

  it('keeps meals in Monday-to-Sunday order after a move to an earlier day', () => {
    const next = move(week(), 'saturday', 'tuesday')

    expect(next.meals.map((meal) => meal.day)).toEqual([
      'monday',
      'tuesday',
      'wednesday',
    ])
  })

  it('keeps meals in Monday-to-Sunday order after a swap', () => {
    const next = move(week(), 'saturday', 'monday')

    expect(next.meals.map((meal) => meal.day)).toEqual([
      'monday',
      'wednesday',
      'saturday',
    ])
  })
})
