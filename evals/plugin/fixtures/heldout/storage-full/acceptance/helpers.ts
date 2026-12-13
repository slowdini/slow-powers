import { expect } from 'vitest'

import type { PlannerState } from '../../../../src/domain/planner'
import { PLANNER_STORAGE_KEY } from '../../../../src/domain/storage'

// jsdom gives each origin 5,000,000 code units of web storage, counting every
// key and value.
const QUOTA = 5_000_000
const FILLER_KEY = 'filler'

export function entryLength(state: PlannerState): number {
  return (
    PLANNER_STORAGE_KEY.length + JSON.stringify({ version: 1, state }).length
  )
}

// Fills localStorage so that a planner entry of at most `codeUnits` (key plus
// value) still fits and anything longer is refused.
export function leaveRoomFor(codeUnits: number): void {
  localStorage.setItem(
    FILLER_KEY,
    'x'.repeat(QUOTA - FILLER_KEY.length - codeUnits),
  )
  const tooLong = 'y'.repeat(codeUnits - PLANNER_STORAGE_KEY.length + 1)
  const previous = localStorage.getItem(PLANNER_STORAGE_KEY)
  let refused = false
  try {
    localStorage.setItem(PLANNER_STORAGE_KEY, tooLong)
  } catch (error) {
    refused = (error as { name?: string }).name === 'QuotaExceededError'
  }
  expect(refused, 'precondition: the test storage enforces its quota').toBe(
    true,
  )
  if (previous === null) localStorage.removeItem(PLANNER_STORAGE_KEY)
  else localStorage.setItem(PLANNER_STORAGE_KEY, previous)
}

export function plannedWeek(): PlannerState {
  return {
    meals: [
      { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },
      { day: 'tuesday', recipeId: 'coconut-chickpea-curry', servings: 4 },
      { day: 'thursday', recipeId: 'tomato-basil-pasta', servings: 3 },
    ],
    checkedShoppingItems: Array.from(
      { length: 120 },
      (_, index) => `pantry item ${index}::each`,
    ),
  }
}

export function brokenStorage(error: unknown): Storage {
  return {
    length: 0,
    clear() {},
    getItem() {
      return null
    },
    key() {
      return null
    },
    removeItem() {},
    setItem() {
      throw error
    },
  }
}
