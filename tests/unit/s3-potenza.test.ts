import { describe, expect, it } from 'vitest'
import { PARTENZA_RIGORE } from '../../src/fisica/costanti'
import { lancia } from '../../src/fisica/lancio'
import { percentuale, potenzaDopo, siAnnulla } from '../../src/gioco/potenza'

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

describe('S3.5 velocità iniziale nelle punizioni', () => {
  it.each([
    { potenza: 0.1, attesa: 15 },
    { potenza: 0.325, attesa: 19.25 },
    { potenza: 0.55, attesa: 23.5 },
    { potenza: 0.775, attesa: 27.75 },
    { potenza: 1, attesa: 32 },
  ])('potenza $potenza: $attesa m/s, qualunque siano punto e partenza', ({ potenza, attesa }) => {
    for (const x of [-9, 0, 9])
      for (const [u, v] of [[0, 0], [0.8, 0], [-0.4, 0.5], [0.3, -0.7]] as const) {
        const { velocita } = lancia('punizioni', { x, y: 0.11, z: 22 }, { u, v, potenza })
        expect(Math.hypot(velocita.x, velocita.y, velocita.z)).toBeCloseTo(attesa, 9)
      }
  })
})

describe('S3.1 curva di potenza', () => {
  it.each([
    [0, 0],
    [120, 0.1],
    [300, 0.25],
    [600, 0.5],
    [1200, 1],
    [1500, 0.75],
    [2280, 0.1],
    [2400, 0],
    [2700, 0.25],
    [3600, 1],
    [24_600, 0.5],
  ])('dopo %i ms vale %f', (ms, attesa) => {
    expect(potenzaDopo(ms)).toBeCloseTo(attesa, 12)
  })

  it('è lineare: 1/1200 in più a ogni ms di salita, in meno a ogni ms di discesa', () => {
    for (let ms = 0; ms < 4800; ms++) {
      const verso = Math.floor(ms / 1200) % 2 === 0 ? 1 : -1
      expect(potenzaDopo(ms + 1) - potenzaDopo(ms), `a ${ms} ms`).toBeCloseTo(verso / 1200, 12)
    }
  })
})

describe('S3.3 soglia di annullo', () => {
  it('annulla sotto il 10%, non al 10%', () => {
    expect(siAnnulla(0)).toBe(true)
    expect(siAnnulla(potenzaDopo(119))).toBe(true)
    expect(siAnnulla(potenzaDopo(120))).toBe(false)
    expect(siAnnulla(potenzaDopo(2280))).toBe(false)
    expect(siAnnulla(potenzaDopo(2281))).toBe(true)
  })

  it('la percentuale è arrotondata e non mostra 10 finché si annulla', () => {
    expect([0, 0.094, 0.0999, 0.1, 0.104, 0.105, 0.644, 0.996, 1].map(percentuale)).toEqual([0, 9, 9, 10, 10, 11, 64, 100, 100])
    for (let ms = 0; ms <= 2400; ms++) {
      const potenza = potenzaDopo(ms)
      expect(percentuale(potenza) < 10, `a ${ms} ms`).toBe(siAnnulla(potenza))
    }
  })
})
