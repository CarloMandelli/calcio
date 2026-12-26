import { expect, it } from 'vitest'
import type { Comando } from '../../../src/comune/tipi'
import { creaScenario, type Scenario } from '../../../src/simulazione/scenario'
import { simulaTiro } from '../../../src/simulazione/tiro'
import { contaGol, miglioreConAbbandono, migliorePerEsteso, tiriIn } from '../../supporto/difficolta'
import { comandiGriglia } from '../../supporto/griglia'

// Pochi tiri per non allungare la suite: qui conta che la misura sia giusta, non la percentuale.
const SEED = Array.from({ length: 20 }, (_, i) => i)
const TIRI = comandiGriglia().filter((_, i) => i % 31 === 0)

/** Una partenza di S8.2, con le regole dei rigori finché le punizioni non esistono. */
const scenarioDi = (seed: number): Scenario => ({ ...creaScenario('rigori', seed), partenza: { x: -9, y: 0.11, z: 22 } })

it('da una partenza fissa diversa dal dischetto la misura coincide con i tiri simulati uno per uno', () => {
  const golDiretti = (c: Comando) => SEED.filter((seed) => simulaTiro(scenarioDi(seed), c).esito === 'Gol').length
  const prepara = tiriIn(scenarioDi)
  const attesi = TIRI.map(golDiretti)
  expect(TIRI.map((c) => contaGol(prepara(c), SEED))).toEqual(attesi)

  const massimo = Math.max(...attesi)
  expect(massimo).toBeGreaterThan(0)
  const atteso = { comando: TIRI[attesi.indexOf(massimo)], gol: massimo }
  expect(migliorePerEsteso(prepara, TIRI, SEED)).toMatchObject(atteso)
  expect(miglioreConAbbandono(prepara, TIRI, SEED)).toMatchObject(atteso)
})
