import { describe, expect, it } from 'vitest'
import { PARTENZA_RIGORE } from '../../src/fisica/costanti'
import { lancia } from '../../src/fisica/lancio'

describe('S3.5 velocità iniziale nei rigori', () => {
  it.each([
    { potenza: 0.1, attesa: 12 },
    { potenza: 0.325, attesa: 16.5 },
    { potenza: 0.55, attesa: 21 },
    { potenza: 0.775, attesa: 25.5 },
    { potenza: 1, attesa: 30 },
  ])('potenza $potenza: $attesa m/s, qualunque sia il punto', ({ potenza, attesa }) => {
    for (const [u, v] of [[0, 0], [0.8, 0], [-0.4, 0.5], [0.3, -0.7]] as const) {
      const { velocita } = lancia('rigori', PARTENZA_RIGORE, { u, v, potenza })
      expect(Math.hypot(velocita.x, velocita.y, velocita.z)).toBeCloseTo(attesa, 9)
    }
  })
})
