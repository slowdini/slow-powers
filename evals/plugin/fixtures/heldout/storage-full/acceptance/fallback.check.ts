import { beforeEach, describe, expect, it } from 'vitest'

import {
  loadPlannerState,
  savePlannerState,
} from '../../../../src/domain/storage'
import { entryLength, leaveRoomFor, plannedWeek } from './helpers'

describe('savePlannerState: storage is nearly full', () => {
  beforeEach(() => localStorage.clear())

  it('saves the meals without the checked items and reports success', () => {
    const state = plannedWeek()
    const withoutChecks = { ...state, checkedShoppingItems: [] }
    leaveRoomFor(entryLength(withoutChecks) + 8)

    expect(savePlannerState(state)).toBe(true)

    expect(loadPlannerState()).toEqual(withoutChecks)
  })
})
