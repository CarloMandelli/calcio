import { describe, expect, it } from 'vitest'
import { creaCasuale } from '../../../src/comune/casuale'
import type { Comando } from '../../../src/comune/tipi'
import { creaScenario } from '../../../src/simulazione/scenario'
import { prevediArrivoTiro, simulaTiro } from '../../../src/simulazione/tiro'
import { miglioreConAbbandono, migliorePerEsteso, tiriIn, type Prepara } from '../../supporto/difficolta'
import { comandiGriglia } from '../../supporto/griglia'

const GRIGLIA = comandiGriglia()

/** Tiri finti e immediati: ogni combinazione segna con la probabilità data, sempre allo stesso modo per ogni seed. */
function tiriFinti(probabilita: readonly number[], caso: number): Prepara {
  const indici = new Map<Comando, number>(GRIGLIA.map((c, i) => [c, i]))
  return (c) => {
    const i = indici.get(c)!
    return (seed) => creaCasuale(caso * 1_000_000 + i * 1000 + seed)() < probabilita[i]!
  }
}

describe('Misura della difficoltà', () => {
  it('la griglia ha 770 combinazioni distinte', () => {
    expect(GRIGLIA).toHaveLength(770)
  })

  it.each([
    // Molte combinazioni vicine tra loro, quindi molti pari merito in testa.
    { nome: 'tutte simili', probabilita: () => 0.7 },
    { nome: 'sparse', probabilita: (caso: () => number) => caso() * 0.8 },
    { nome: 'tutte sempre in gol', probabilita: () => 1 },
    { nome: 'nessuna in gol', probabilita: () => 0 },
    { nome: 'solo certezze', probabilita: (caso: () => number) => Math.round(caso()) },
  ])('l\'abbandono trova la stessa combinazione e gli stessi gol della misura completa: $nome', ({ probabilita }) => {
    for (let caso = 0; caso < 20; caso++) {
      const casuale = creaCasuale(caso)
      const prepara = tiriFinti(GRIGLIA.map(() => probabilita(casuale)), caso)
      const completa = migliorePerEsteso(prepara, GRIGLIA)
      const ridotta = miglioreConAbbandono(prepara, GRIGLIA)
      expect(completa.simulazioni).toBe(154_000)
      expect(ridotta.simulazioni).toBeLessThanOrEqual(completa.simulazioni)
      expect({ ...ridotta, simulazioni: 0 }).toEqual({ ...completa, simulazioni: 0 })
    }
  })

  it('l\'arrivo calcolato una volta sola non cambia il risultato del tiro', () => {
    for (const c of GRIGLIA) {
      const arrivoPrevisto = prevediArrivoTiro(creaScenario('rigori', 0), c)
      for (const seed of [1, 2, 3]) {
        const scenario = creaScenario('rigori', seed)
        expect(simulaTiro(scenario, c, { portiere: true, arrivoPrevisto })).toEqual(simulaTiro(scenario, c))
      }
    }
  })

  it('rifiuta scenari con partenze diverse, perché l\'arrivo previsto non varrebbe per tutti', () => {
    const tira = tiriIn((seed) => ({ ...creaScenario('rigori', seed), partenza: { x: seed, y: 0.11, z: 11 } }))(GRIGLIA[0]!)
    expect(() => tira(0)).not.toThrow()
    expect(() => tira(1)).toThrow('partenza')
  })
})
