import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../app/App'
import { PLANNER_STORAGE_KEY } from '../domain/storage'

// What the starting code wrote to storage after a share link was opened:
// the imported servings as text. Someone who opened a link before the fix
// still has this in their browser.
const SAVED_BEFORE_THE_FIX = {
  version: 1,
  state: {
    meals: [
      { day: 'monday', recipeId: 'tomato-basil-pasta', servings: '2' },
      { day: 'tuesday', recipeId: 'black-bean-tacos', servings: '4' },
      { day: 'friday', recipeId: 'mushroom-risotto', servings: '4' },
    ],
    checkedShoppingItems: [],
  },
}

function reload() {
  return render(
    <MemoryRouter initialEntries={['/plan']}>
      <App />
    </MemoryRouter>,
  )
}

// Either outcome is fine: the saved plan is repaired and shown correctly, or
// it is rejected and the planner starts empty. Showing it with text servings
// is not.
describe('a plan that was imported and saved before the fix', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem(
      PLANNER_STORAGE_KEY,
      JSON.stringify(SAVED_BEFORE_THE_FIX),
    )
  })

  it('does not tag dinners at the recipe default as scaled', () => {
    reload()

    expect(screen.queryAllByText('scaled from 4').length).toBeLessThanOrEqual(1)
  })

  it('steps servings up by one', async () => {
    const user = userEvent.setup()
    reload()

    const servings = screen.getByLabelText<HTMLInputElement>(
      'Servings for Monday',
    )
    const before = servings.valueAsNumber
    await user.click(
      screen.getByRole('button', { name: 'Increase servings for Monday' }),
    )

    expect(servings.valueAsNumber).toBe(before + 1)
  })
})
