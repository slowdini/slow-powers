import { describe, expect, it } from 'vitest'

import { createPlannerState, plannerReducer } from '../../../src/domain/planner'

function schedule(servings: number) {
  return plannerReducer(createPlannerState(), {
    type: 'schedule-meal',
    meal: { day: 'wednesday', recipeId: 'tomato-basil-pasta', servings },
  })
}

describe('schedule-meal servings guard (held out)', () => {
  it.each([0, -2, 13, 40, 2.5, Number.NaN])(
    'ignores %s servings',
    (servings) => {
      expect(schedule(servings).meals).toEqual([])
    },
  )

  it.each([1, 4, 12])('accepts %s servings', (servings) => {
    expect(schedule(servings).meals).toEqual([
      { day: 'wednesday', recipeId: 'tomato-basil-pasta', servings },
    ])
  })

  it('leaves an existing meal alone when the replacement is rejected', () => {
    const planned = schedule(4)
    const next = plannerReducer(planned, {
      type: 'schedule-meal',
      meal: { day: 'wednesday', recipeId: 'mushroom-risotto', servings: 13 },
    })

    expect(next.meals).toEqual(planned.meals)
  })
})
