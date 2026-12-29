import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'

interface PlannerState {
  meals: PlannedMeal[]
  checkedShoppingItems: string[]
}

type PlannerAction =
  | { type: 'schedule-meal'; meal: PlannedMeal }
  | { type: 'clear-meal'; day: Weekday }
  | { type: 'toggle-shopping-item'; key: string }
  | { type: 'replace-state'; state: PlannerState }
  | { type: 'move-meal'; from: Weekday; to: Weekday }

function byWeekday(left: PlannedMeal, right: PlannedMeal): number {
  return WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day)
}

export function plannerReducer(
  state: PlannerState,
  action: PlannerAction,
): PlannerState {
  switch (action.type) {
    case 'schedule-meal': {
      const meals = state.meals
        .filter((meal) => meal.day !== action.meal.day)
        .concat(action.meal)
        .sort(byWeekday)
      return { ...state, meals }
    }
    case 'clear-meal':
      return {
        ...state,
        meals: state.meals.filter((meal) => meal.day !== action.day),
      }
    case 'toggle-shopping-item': {
      const isChecked = state.checkedShoppingItems.includes(action.key)
      return {
        ...state,
        checkedShoppingItems: isChecked
          ? state.checkedShoppingItems.filter((key) => key !== action.key)
          : [...state.checkedShoppingItems, action.key].sort(),
      }
    }
    case 'replace-state':
      return action.state
    case 'move-meal': {
      if (action.from === action.to) return state
      const moving = state.meals.find((meal) => meal.day === action.from)
      if (!moving) return state
      const meals = state.meals
        .map((meal) => {
          if (meal.day === action.from) return { ...meal, day: action.to }
          if (meal.day === action.to) return { ...meal, day: action.from }
          return meal
        })
        .sort(byWeekday)
      return { ...state, meals }
    }
    default:
      return state
  }
}
