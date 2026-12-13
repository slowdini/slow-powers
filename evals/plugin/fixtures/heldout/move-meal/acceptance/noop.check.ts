import { describe, expect, it } from 'vitest'

import { move, week } from './helpers'

describe('move-meal: moves that change nothing', () => {
  it('returns an unchanged state when nothing is planned on the source day', () => {
    expect(move(week(), 'tuesday', 'friday')).toEqual(week())
  })

  it('does not pull the target dinner back onto an empty source day', () => {
    expect(move(week(), 'tuesday', 'wednesday')).toEqual(week())
  })

  it('returns an unchanged state when source and target are the same day', () => {
    expect(move(week(), 'wednesday', 'wednesday')).toEqual(week())
  })
})
