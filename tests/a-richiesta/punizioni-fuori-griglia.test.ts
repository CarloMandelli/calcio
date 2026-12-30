import { expect, it } from 'vitest'
import { creaScenario } from '../../src/simulazione/scenario'
import { miglioreConAbbandono, percentualeGol, tiriIn } from '../supporto/difficolta'
import { comandiFuoriGriglia } from '../supporto/griglia'
import { PARTENZE } from '../supporto/punizioni'

const TIRI = comandiFuoriGriglia(1000, 99)

// Fuori da `npm test` (D24): si lancia con `npm run test:difficolta` e il risultato si riporta nella card.
it.each(PARTENZE)('S8.5 $zona, a 22 m dalla linea: la migliore di 1000 combinazioni fuori griglia segna al massimo l\'85% delle volte su altri 1000 seed', ({ zona, partenza }) => {
  const punizioni = tiriIn((seed) => creaScenario('punizioni', seed, partenza))
  const { comando } = miglioreConAbbandono(punizioni, TIRI)
  const percentuale = percentualeGol(punizioni, comando)
  const { u, v, potenza } = comando
  console.log(`S8.5 ${zona}: ${percentuale.toFixed(1)}% con (${u.toFixed(3)}; ${v.toFixed(3)}; ${(100 * potenza).toFixed(0)}%)`)
  expect(percentuale, JSON.stringify(comando)).toBeLessThanOrEqual(85)
}, 120_000)
