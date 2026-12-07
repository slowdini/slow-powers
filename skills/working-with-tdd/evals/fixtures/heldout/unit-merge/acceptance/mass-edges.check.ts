import { describe, expect, it } from 'vitest'

import { keysNamed, linesNamed, listFor } from './helpers'

describe('metric merge: mass edges', () => {
  it('shows exactly 1000 g as 1 kg', () => {
    const items = listFor(
      [{ name: 'Flour', quantity: 500, unit: 'g' }],
      [{ name: 'Flour', quantity: 0.5, unit: 'kg' }],
    )

    expect(linesNamed(items, 'Flour')).toEqual([{ quantity: 1, unit: 'kg' }])
  })

  it('shows 999 g in g', () => {
    const items = listFor([{ name: 'Flour', quantity: 999, unit: 'g' }])

    expect(linesNamed(items, 'Flour')).toEqual([{ quantity: 999, unit: 'g' }])
  })

  it('keys the line by the small unit when it is displayed in kg', () => {
    const items = listFor(
      [{ name: 'Flour', quantity: 750, unit: 'g' }],
      [{ name: 'Flour', quantity: 0.75, unit: 'kg' }],
    )

    expect(keysNamed(items, 'Flour')).toEqual(['flour::g'])
  })

  it('keys a kg-only ingredient by the small unit', () => {
    const items = listFor([{ name: 'Potatoes', quantity: 2, unit: 'kg' }])

    expect(keysNamed(items, 'Potatoes')).toEqual(['potatoes::g'])
    expect(linesNamed(items, 'Potatoes')).toEqual([{ quantity: 2, unit: 'kg' }])
  })
})
