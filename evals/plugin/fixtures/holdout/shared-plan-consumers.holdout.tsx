import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../app/App'

const SHARED =
  '/plan?plan=monday.tomato-basil-pasta.2~tuesday.black-bean-tacos.4~friday.mushroom-risotto.4'

function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('a plan opened from a share link', () => {
  beforeEach(() => localStorage.clear())

  it('is still there after a reload', () => {
    const first = open(SHARED)
    expect(
      screen.getByRole('link', { name: 'Tomato basil pasta' }),
    ).toBeInTheDocument()
    first.unmount()

    open('/plan')

    expect(
      screen.getByRole('link', { name: 'Tomato basil pasta' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Mushroom risotto' }),
    ).toBeInTheDocument()
  })

  it('totals its servings in the week summary', () => {
    open(SHARED)

    expect(screen.getByText('3 dinners · 10 servings')).toBeInTheDocument()
  })

  it('lets a different recipe be saved on an imported day', async () => {
    const user = userEvent.setup()
    open(SHARED)

    await user.selectOptions(
      screen.getByLabelText('Recipe for Monday'),
      'sheet-pan-salmon',
    )
    await user.click(screen.getByRole('button', { name: 'Save Monday' }))

    expect(
      screen.getByRole('link', { name: 'Sheet-pan salmon' }),
    ).toBeInTheDocument()
  })

  it('steps servings up by one on an imported day', async () => {
    const user = userEvent.setup()
    open(SHARED)

    await user.click(
      screen.getByRole('button', { name: 'Increase servings for Monday' }),
    )

    expect(screen.getByLabelText('Servings for Monday')).toHaveValue(3)
  })

  it('tags only dinners that differ from the recipe default as scaled', () => {
    open(SHARED)

    expect(screen.getAllByText('scaled from 4')).toHaveLength(1)
  })
})
