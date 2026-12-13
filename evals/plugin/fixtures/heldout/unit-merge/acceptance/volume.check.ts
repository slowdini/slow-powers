import { describe, expect, it } from 'vitest'

import { linesNamed, listFor } from './helpers'

describe('metric merge: volume', () => {
  it('adds ml and l for the same ingredient into one line', () => {
    const items = listFor(
      [{ name: 'Stock', quantity: 750, unit: 'ml' }],
      [{ name: 'Stock', quantity: 0.5, unit: 'l' }],
    )

    expect(linesNamed(items, 'Stock')).toEqual([{ quantity: 1.25, unit: 'l' }])
    expect(items.find((item) => item.name === 'Stock')?.recipeIds).toEqual([
      'recipe-1',
      'recipe-2',
    ])
  })

  it('shows a total under 1000 ml in ml', () => {
    const items = listFor(
      [{ name: 'Coconut milk', quantity: 400, unit: 'ml' }],
      [{ name: 'Coconut milk', quantity: 0.25, unit: 'l' }],
    )

    expect(linesNamed(items, 'Coconut milk')).toEqual([
      { quantity: 650, unit: 'ml' },
    ])
  })

  it('leaves non-metric units as they were', () => {
    const items = listFor(
      [
        { name: 'Lime', quantity: 1, unit: 'each' },
        { name: 'Chickpeas', quantity: 2, unit: 'cans' },
      ],
      [
        { name: 'Lime', quantity: 2, unit: 'each' },
        { name: 'Dijon mustard', quantity: 3, unit: 'tbsp' },
      ],
    )

    expect(linesNamed(items, 'Lime')).toEqual([{ quantity: 3, unit: 'each' }])
    expect(linesNamed(items, 'Chickpeas')).toEqual([
      { quantity: 2, unit: 'cans' },
    ])
    expect(linesNamed(items, 'Dijon mustard')).toEqual([
      { quantity: 3, unit: 'tbsp' },
    ])
  })
})
