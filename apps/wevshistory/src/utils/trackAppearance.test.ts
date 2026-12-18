import { describe, expect, it } from 'vitest'
import { getTrackColor } from './trackAppearance'

describe('track appearance', () => {
  it('assigns distinct default colors to tracks in order', () => {
    const colors = Array.from({ length: 16 }, (_, index) => getTrackColor(undefined, index))

    expect(new Set(colors).size).toBe(colors.length)
  })
})
