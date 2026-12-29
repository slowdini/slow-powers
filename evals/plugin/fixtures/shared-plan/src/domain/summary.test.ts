import { describe, expect, it } from 'vitest'

import { describePlan, summarizePlan } from './summary'

describe('plan summary', () => {
  it('counts dinners and total servings for the week', () => {
    const summary = summarizePlan([
      { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
      { day: 'thursday', recipeId: 'tomato-pasta', servings: 4 },
    ])

    expect(summary).toEqual({ dinners: 2, servings: 6 })
    expect(describePlan(summary)).toBe('2 dinners · 6 servings')
  })

  it('describes an empty week and singular counts', () => {
    expect(describePlan(summarizePlan([]))).toBe('0 dinners · 0 servings')
    expect(
      describePlan(
        summarizePlan([
          { day: 'sunday', recipeId: 'tomato-soup', servings: 1 },
        ]),
      ),
    ).toBe('1 dinner · 1 serving')
  })
})
