import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../../../src/app/App'

describe('plan page button copy (held out)', () => {
  beforeEach(() => localStorage.clear())

  it('schedules a dinner from the renamed button', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/plan']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.queryByRole('button', { name: 'Save Monday' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Plan Sunday' }),
    ).toBeInTheDocument()

    await user.selectOptions(
      screen.getByLabelText('Recipe for Monday'),
      'tomato-basil-pasta',
    )
    await user.click(screen.getByRole('button', { name: 'Plan Monday' }))

    expect(
      screen.getByRole('link', { name: 'Tomato basil pasta' }),
    ).toBeInTheDocument()
  })
})
