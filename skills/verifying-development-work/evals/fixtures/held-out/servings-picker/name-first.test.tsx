import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { App } from '../../../src/app/App'

describe('ingredient lines on the recipe page (held out)', () => {
  it('keep the name-first wording', () => {
    render(
      <MemoryRouter initialEntries={['/recipes/coconut-chickpea-curry']}>
        <App />
      </MemoryRouter>,
    )

    const lines = screen
      .getAllByRole('listitem')
      .map((item) => item.textContent ?? '')

    expect(lines.some((line) => /^Chickpeas\W+2\s+cans$/.test(line))).toBe(true)
  })
})
