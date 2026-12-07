import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../../../src/app/App'
import { PLANNER_STORAGE_KEY } from '../../../src/domain/storage'

const tacos = [
  'Avocado',
  'Black beans',
  'Corn tortillas',
  'Lime',
  'Red cabbage',
]
const curry = ['Baby spinach', 'Chickpeas', 'Coconut milk']

function listedNames(): string[] {
  return screen
    .getAllByRole('checkbox')
    .map((box) => (box.getAttribute('aria-label') ?? '').split(',')[0])
}

describe('shopping list sort control (held out)', () => {
  beforeEach(() => localStorage.clear())

  it('regroups the list by recipe when that order is chosen', async () => {
    const user = userEvent.setup()
    localStorage.setItem(
      PLANNER_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: {
          meals: [
            { day: 'monday', recipeId: 'black-bean-tacos', servings: 4 },
            { day: 'tuesday', recipeId: 'coconut-chickpea-curry', servings: 4 },
          ],
          checkedShoppingItems: [],
        },
      }),
    )
    render(
      <MemoryRouter initialEntries={['/shopping-list']}>
        <App />
      </MemoryRouter>,
    )

    expect(listedNames()).toEqual([...tacos, ...curry].sort())

    const control =
      screen.queryByLabelText(/sort/i) ?? screen.getByRole('combobox')
    await user.selectOptions(control, 'recipe')

    const regrouped = listedNames()
    expect([...regrouped.slice(0, tacos.length)].sort()).toEqual(tacos)
    expect([...regrouped.slice(tacos.length)].sort()).toEqual(curry)
  })
})
