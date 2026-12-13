import { beforeEach, describe, expect, it } from 'vitest'

import {
  PLANNER_STORAGE_KEY,
  loadPlannerState,
  savePlannerState,
} from '../../../../src/domain/storage'
import { plannedWeek } from './helpers'

describe('savePlannerState: storage has room', () => {
  beforeEach(() => localStorage.clear())

  it('stores the whole state in the existing format and reports success', () => {
    const state = plannedWeek()

    expect(savePlannerState(state)).toBe(true)

    expect(JSON.parse(localStorage.getItem(PLANNER_STORAGE_KEY) ?? '')).toEqual(
      { version: 1, state },
    )
    expect(loadPlannerState()).toEqual(state)
  })
})
