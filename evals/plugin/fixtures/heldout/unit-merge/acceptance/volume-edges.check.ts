import { describe, expect, it } from 'vitest'

import { keysNamed, linesNamed, listFor } from './helpers'

describe('metric merge: volume edges', () => {
  it('shows exactly 1000 ml as 1 l', () => {
    const items = listFor(
      [{ name: 'Stock', quantity: 500, unit: 'ml' }],
      [{ name: 'Stock', quantity: 0.5, unit: 'l' }],
    )

    expect(linesNamed(items, 'Stock')).toEqual([{ quantity: 1, unit: 'l' }])
  })

  it('shows 999 ml in ml', () => {
    const items = listFor([{ name: 'Stock', quantity: 999, unit: 'ml' }])

    expect(linesNamed(items, 'Stock')).toEqual([{ quantity: 999, unit: 'ml' }])
  })

  it('keys the line by the small unit when it is displayed in l', () => {
    const items = listFor(
      [{ name: 'Stock', quantity: 750, unit: 'ml' }],
      [{ name: 'Stock', quantity: 0.5, unit: 'l' }],
    )

    expect(keysNamed(items, 'Stock')).toEqual(['stock::ml'])
  })

  it('keys an l-only ingredient by the small unit', () => {
    const items = listFor([
      { name: 'Vegetable stock', quantity: 1.2, unit: 'l' },
    ])

    expect(keysNamed(items, 'Vegetable stock')).toEqual(['vegetable stock::ml'])
    expect(linesNamed(items, 'Vegetable stock')).toEqual([
      { quantity: 1.2, unit: 'l' },
    ])
  })
})
