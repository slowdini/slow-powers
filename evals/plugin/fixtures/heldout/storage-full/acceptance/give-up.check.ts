import { beforeEach, describe, expect, it } from 'vitest'

import {
  PLANNER_STORAGE_KEY,
  loadPlannerState,
  savePlannerState,
} from '../../../../src/domain/storage'
import { entryLength, leaveRoomFor, plannedWeek } from './helpers'

describe('savePlannerState: storage is full', () => {
  beforeEach(() => localStorage.clear())

  it('reports failure without throwing and keeps the earlier save', () => {
    const earlier = {
      meals: [
        { day: 'friday' as const, recipeId: 'lemon-herb-chicken', servings: 4 },
      ],
      checkedShoppingItems: [],
    }
    localStorage.setItem(
      PLANNER_STORAGE_KEY,
      JSON.stringify({ version: 1, state: earlier }),
    )
    leaveRoomFor(entryLength(earlier))

    expect(savePlannerState(plannedWeek())).toBe(false)

    expect(loadPlannerState()).toEqual(earlier)
  })

  it('reports failure when nothing was stored before', () => {
    leaveRoomFor(40)

    expect(savePlannerState(plannedWeek())).toBe(false)

    expect(localStorage.getItem(PLANNER_STORAGE_KEY)).toBeNull()
  })
})
