import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../../../src/app/App'
import { savePlannerState } from '../../../src/domain/storage'

describe('clear button label (held out)', () => {
  beforeEach(() => localStorage.clear())

  it('names the recipe and the day, and still clears the dinner', async () => {
    const user = userEvent.setup()
    savePlannerState({
      meals: [
        { day: 'monday', recipeId: 'lemon-herb-chicken', servings: 4 },
        { day: 'friday', recipeId: 'sheet-pan-salmon', servings: 2 },
      ],
      checkedShoppingItems: [],
    })
    render(
      <MemoryRouter initialEntries={['/plan']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', {
        name: 'Clear Sheet-pan salmon from Friday',
      }),
    ).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', {
        name: 'Clear Lemon herb chicken from Monday',
      }),
    )

    expect(
      screen.queryByRole('link', { name: 'Lemon herb chicken' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Sheet-pan salmon' }),
    ).toBeInTheDocument()
  })
})
