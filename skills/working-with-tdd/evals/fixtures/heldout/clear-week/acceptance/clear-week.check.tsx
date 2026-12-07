import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { App } from '../../../../src/app/App'
import {
  loadPlannerState,
  savePlannerState,
} from '../../../../src/domain/storage'

describe('Clear week', () => {
  beforeEach(() => {
    localStorage.clear()
    // A confirmation prompt is an acceptable design; answer yes to it.
    vi.stubGlobal('confirm', () => true)
  })

  it('empties the planned dinners and the checked shopping items in one click', async () => {
    const user = userEvent.setup()
    savePlannerState({
      meals: [
        { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },
        { day: 'thursday', recipeId: 'mushroom-risotto', servings: 4 },
      ],
      checkedShoppingItems: ['lime::each'],
    })
    render(
      <MemoryRouter initialEntries={['/plan']}>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getAllByText('Nothing planned yet.')).toHaveLength(5)

    await user.click(screen.getByRole('button', { name: /clear week/i }))
    const confirmations = screen.queryAllByRole('button', {
      name: /^(yes|confirm)\b/i,
    })
    if (
      confirmations.length > 0 &&
      screen.queryAllByText('Nothing planned yet.').length < 7
    ) {
      await user.click(confirmations[0])
    }

    expect(screen.getAllByText('Nothing planned yet.')).toHaveLength(7)
    expect(loadPlannerState()).toEqual({ meals: [], checkedShoppingItems: [] })
  })
})
