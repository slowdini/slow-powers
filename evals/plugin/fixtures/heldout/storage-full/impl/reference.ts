import type { PlannerState } from './planner'

const STORAGE_KEY = 'weeknight:planner:v1'

function isQuotaError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false
  const { name, code } = error as { name?: unknown; code?: unknown }
  return (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    code === 22 ||
    code === 1014
  )
}

function write(state: PlannerState, storage: Storage): boolean {
  const payload = JSON.stringify({ version: 1, state })
  try {
    storage.setItem(STORAGE_KEY, payload)
    return true
  } catch (error) {
    if (isQuotaError(error)) return false
    throw error
  }
}

export function savePlannerState(
  state: PlannerState,
  storage: Storage = localStorage,
): boolean {
  if (write(state, storage)) return true
  const withoutChecks = { ...state, checkedShoppingItems: [] }
  if (write(withoutChecks, storage)) return true
  return false
}
