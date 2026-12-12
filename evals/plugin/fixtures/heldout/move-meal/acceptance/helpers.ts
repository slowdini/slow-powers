import {
  plannerReducer,
  type PlannerAction,
  type PlannerState,
} from '../../../../src/domain/planner'
import type { Weekday } from '../../../../src/domain/types'

export function move(
  state: PlannerState,
  from: Weekday,
  to: Weekday,
): PlannerState {
  const action = { type: 'move-meal', from, to } as unknown as PlannerAction
  return plannerReducer(state, action)
}

export function week(): PlannerState {
  return {
    meals: [
      { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
      { day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 },
      { day: 'saturday', recipeId: 'black-bean-tacos', servings: 3 },
    ],
    checkedShoppingItems: ['lime::each', 'tomatoes::g'],
  }
}

export function byDay(state: PlannerState) {
  return Object.fromEntries(state.meals.map((meal) => [meal.day, meal]))
}
