import { describe, expect, it } from 'vitest'

import { defaultServings } from './settings'

describe('defaultServings', () => {
  it('uses a whole number from 1 to 12', () => {
    expect(defaultServings('2')).toBe(2)
    expect(defaultServings('12')).toBe(12)
  })

  it('falls back to 4 when the value is missing or unusable', () => {
    expect(defaultServings(undefined)).toBe(4)
    expect(defaultServings('')).toBe(4)
    expect(defaultServings('0')).toBe(4)
    expect(defaultServings('13')).toBe(4)
    expect(defaultServings('2.5')).toBe(4)
    expect(defaultServings('two')).toBe(4)
  })
})
