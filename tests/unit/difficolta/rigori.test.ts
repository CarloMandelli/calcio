import { describe, expect, it } from 'vitest'
import { creaScenario } from '../../../src/simulazione/scenario'
import { miglioreConAbbandono, percentualeGol, tiriIn } from '../../supporto/difficolta'
import { comandiGriglia } from '../../supporto/griglia'

const LIMITE = 120_000
const rigori = tiriIn((seed) => creaScenario('rigori', seed))

describe('S8 difficoltà dei rigori', () => {
  it('S8.1 la combinazione migliore della griglia segna tra il 65 e l\'85% delle volte su altri 1000 seed', () => {
    const { comando } = miglioreConAbbandono(rigori, comandiGriglia())
    const percentuale = percentualeGol(rigori, comando)
    expect(percentuale, JSON.stringify(comando)).toBeGreaterThanOrEqual(65)
    expect(percentuale, JSON.stringify(comando)).toBeLessThanOrEqual(85)
  }, LIMITE)

  it('S8.3 il tiro con punto al centro e potenza 30% segna al massimo il 40% delle volte su 1000 seed', () => {
    expect(percentualeGol(rigori, { u: 0, v: 0, potenza: 0.3 })).toBeLessThanOrEqual(40)
  }, LIMITE)
})
