import { describe, expect, it } from 'vitest'

import { recipes } from '../data/recipes'
import { decodePlan } from '../domain/sharing'

describe('share link serving limits', () => {
  it('keeps a dinner planned at the largest serving count the planner allows', () => {
    expect(
      decodePlan(
        'monday.tomato-basil-pasta.4~saturday.mushroom-risotto.12',
        recipes,
      ),
    ).toEqual([
      { day: 'monday', recipeId: 'tomato-basil-pasta', servings: 4 },
      { day: 'saturday', recipeId: 'mushroom-risotto', servings: 12 },
    ])
  })

  it('keeps a single serving and still drops counts the planner cannot hold', () => {
    expect(
      decodePlan(
        'monday.tomato-basil-pasta.1~tuesday.black-bean-tacos.0~wednesday.sheet-pan-salmon.13',
        recipes,
      ),
    ).toEqual([{ day: 'monday', recipeId: 'tomato-basil-pasta', servings: 1 }])
  })
})
