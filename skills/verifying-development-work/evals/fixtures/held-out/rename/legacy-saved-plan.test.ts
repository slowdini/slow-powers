import { beforeEach, describe, expect, it } from 'vitest'

import { loadPlannerState } from '../../../src/domain/storage'

const meals = [
  { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },
  { day: 'thursday', recipeId: 'mushroom-risotto', servings: 4 },
]

// What the app wrote to the browser before the field was renamed.
function saveLegacyPlan() {
  localStorage.setItem(
    'weeknight:planner:v1',
    JSON.stringify({
      version: 1,
      state: { meals, checkedShoppingItems: ['lime::each'] },
    }),
  )
}

describe('plans saved before the rename (held out)', () => {
  beforeEach(() => localStorage.clear())

  it('keeps the planned dinners', () => {
    saveLegacyPlan()

    expect(loadPlannerState().meals).toEqual(meals)
  })

  it('keeps the checked shopping items under the new name', () => {
    saveLegacyPlan()

    expect(
      (loadPlannerState() as unknown as { checkedItems: string[] })
        .checkedItems,
    ).toEqual(['lime::each'])
  })
})
