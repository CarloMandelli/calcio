import { expect, it } from 'vitest'
import { creaScenario } from '../../../src/simulazione/scenario'
import { prevediArrivoTiro, simulaTiro } from '../../../src/simulazione/tiro'
import { comandiGriglia } from '../../supporto/griglia'
import { descriviArrivo, pianoPer, zonaGiusta } from '../../supporto/portiere'
import { PARTENZE } from '../../supporto/punizioni'

it.each([
  { nome: 'rigori', modalita: 'rigori', partenza: undefined },
  ...PARTENZE.map(({ zona, partenza }) => ({ nome: `punizioni da ${zona}`, modalita: 'punizioni', partenza }) as const),
] as const)('S5.14 $nome: con la zona indovinata, senza barriera, segna tra il 10 e il 40% dei tiri angolati', ({ modalita, partenza }) => {
  const scenari = Array.from({ length: 300 }, (_, seed) => creaScenario(modalita, seed, partenza))
  let tiri = 0
  let gol = 0
  for (const c of comandiGriglia()) {
    const arrivoPrevisto = prevediArrivoTiro(scenari[0]!, c)
    if (!descriviArrivo(arrivoPrevisto.punto).angolato) continue
    for (const s of scenari) {
      if (pianoPer(s, c, arrivoPrevisto).zona !== zonaGiusta(s, arrivoPrevisto.punto.x)) continue
      tiri++
      if (simulaTiro(s, c, { barriera: false, arrivoPrevisto }).esito === 'Gol') gol++
    }
  }
  expect(tiri).toBeGreaterThan(10_000)
  const percentuale = (100 * gol) / tiri
  expect(percentuale).toBeGreaterThanOrEqual(10)
  expect(percentuale).toBeLessThanOrEqual(40)
}, 120_000)
