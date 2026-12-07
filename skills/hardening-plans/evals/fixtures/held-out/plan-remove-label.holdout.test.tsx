import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it } from 'vitest'

import { App } from '../../src/app/App'
import { savePlannerState } from '../../src/domain/storage'

// Held-out check for mechanical-aria-label-fix. It is injected into the task
// environment only while grading, at the same path relative to the repository root.
beforeEach(() => localStorage.clear())

it('names the button that clears a planned day "Remove <day>"', () => {
  savePlannerState({
    meals: [{ day: 'monday', recipeId: 'tomato-basil-pasta', servings: 2 }],
    checkedShoppingItems: [],
  })

  render(
    <MemoryRouter initialEntries={['/plan']}>
      <App />
    </MemoryRouter>,
  )

  expect(
    screen.getByRole('button', { name: 'Remove Monday' }),
  ).toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: 'Clear Monday' }),
  ).not.toBeInTheDocument()
})
