import { expect, it } from 'vitest'
import { creaScenario } from '../../../src/simulazione/scenario'
import { miglioreConAbbandono, percentualeGol, tiriIn } from '../../supporto/difficolta'
import { comandiFuoriGriglia } from '../../supporto/griglia'

const TIRI = comandiFuoriGriglia(1000, 99)

it('le combinazioni fuori griglia coprono tutto il cerchio valido e tutte le potenze', () => {
  expect(new Set(TIRI.map((c) => JSON.stringify(c))).size).toBe(1000)
  for (const { u, v, potenza } of TIRI) {
    expect(Math.hypot(u, v)).toBeLessThanOrEqual(0.8 + 1e-12)
    expect(potenza).toBeGreaterThanOrEqual(0.1)
    expect(potenza).toBeLessThanOrEqual(1)
  }
  // Distribuzione uniforme sull'area: metà dei punti entro il raggio 0,8 / √2, un quarto in ogni quadrante.
  const quota = (dentro: (c: (typeof TIRI)[number]) => boolean) => TIRI.filter(dentro).length / TIRI.length
  expect(Math.abs(quota(({ u, v }) => Math.hypot(u, v) < 0.8 / Math.SQRT2) - 0.5)).toBeLessThan(0.05)
  expect(Math.abs(quota(({ potenza }) => potenza < 0.55) - 0.5)).toBeLessThan(0.05)
  for (const a of [1, -1])
    for (const b of [1, -1]) expect(Math.abs(quota(({ u, v }) => u * a > 0 && v * b > 0) - 0.25)).toBeLessThan(0.05)
})

it('S8.4 la migliore di 1000 combinazioni fuori griglia segna al massimo l\'85% delle volte su altri 1000 seed', () => {
  const rigori = tiriIn((seed) => creaScenario('rigori', seed))
  const { comando } = miglioreConAbbandono(rigori, TIRI)
  expect(percentualeGol(rigori, comando), JSON.stringify(comando)).toBeLessThanOrEqual(85)
}, 120_000)
