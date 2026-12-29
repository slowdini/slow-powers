import { describe, expect, it } from 'vitest'

import { linesNamed, listFor } from './helpers'

describe('metric merge: mass', () => {
  it('adds g and kg for the same ingredient into one line', () => {
    const items = listFor(
      [{ name: 'Flour', quantity: 750, unit: 'g' }],
      [{ name: 'Flour', quantity: 0.75, unit: 'kg' }],
    )

    expect(linesNamed(items, 'Flour')).toEqual([{ quantity: 1.5, unit: 'kg' }])
    expect(items.find((item) => item.name === 'Flour')?.recipeIds).toEqual([
      'recipe-1',
      'recipe-2',
    ])
  })

  it('shows a total under 1000 g in g', () => {
    const items = listFor(
      [{ name: 'Parmesan', quantity: 80, unit: 'g' }],
      [{ name: 'Parmesan', quantity: 0.25, unit: 'kg' }],
    )

    expect(linesNamed(items, 'Parmesan')).toEqual([
      { quantity: 330, unit: 'g' },
    ])
  })

  it('still keeps mass and volume of one ingredient on separate lines', () => {
    const items = listFor(
      [{ name: 'Tomatoes', quantity: 400, unit: 'g' }],
      [{ name: 'Tomatoes', quantity: 500, unit: 'ml' }],
    )

    expect(linesNamed(items, 'Tomatoes')).toEqual([
      { quantity: 400, unit: 'g' },
      { quantity: 500, unit: 'ml' },
    ])
  })
})
