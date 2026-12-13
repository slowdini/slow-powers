import { describe, expect, it } from 'vitest'

import { savePlannerState } from '../../../../src/domain/storage'
import { brokenStorage, plannedWeek } from './helpers'

describe('savePlannerState: failures that are not a full storage', () => {
  it('rethrows an ordinary error', () => {
    const storage = brokenStorage(new Error('disk on fire'))

    expect(() => savePlannerState(plannedWeek(), storage)).toThrow(
      'disk on fire',
    )
  })

  it('rethrows a DOMException that is not about quota', () => {
    const storage = brokenStorage(
      new DOMException('The operation is insecure.', 'SecurityError'),
    )

    expect(() => savePlannerState(plannedWeek(), storage)).toThrow(
      'The operation is insecure.',
    )
  })
})
