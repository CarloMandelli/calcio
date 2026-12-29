import { expect, it } from 'vitest'
import { creaScenario } from '../../src/simulazione/scenario'
import { miglioreConAbbandono, percentualeGol, tiriIn } from './difficolta'
import { comandiGriglia } from './griglia'

/** S8.2 per una zona. Ogni zona ha il proprio file di test, così Vitest le misura in parallelo. */
export function verificaDifficoltaPunizioni(zona: string, x: number): void {
  it(`S8.2 ${zona}, a 22 m dalla linea: la combinazione migliore segna tra il 40 e il 70% delle volte su altri 1000 seed`, () => {
    const punizioni = tiriIn((seed) => creaScenario('punizioni', seed, { x, y: 0.11, z: 22 }))
    const { comando } = miglioreConAbbandono(punizioni, comandiGriglia())
    const percentuale = percentualeGol(punizioni, comando)
    expect(percentuale, JSON.stringify(comando)).toBeGreaterThanOrEqual(40)
    expect(percentuale, JSON.stringify(comando)).toBeLessThanOrEqual(70)
  }, 120_000)
}
