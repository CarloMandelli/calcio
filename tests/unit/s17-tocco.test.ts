import { expect, it } from 'vitest'
import { figuraPortiere } from '../../src/rendering/figura-portiere'
import { creaScenario } from '../../src/simulazione/scenario'
import { comandiFuoriGriglia } from '../supporto/griglia'
import { tiroMostrato } from '../supporto/movimento'
import { contaSovrapposizioni, DT, RAGGIO, sopra } from '../supporto/tocco'

// `s5-tocco-visibile` prova solo i rigori e un istante per tiro: qui le due modalità, fuori griglia, e quanto dura
it.each(['rigori', 'punizioni'] as const)('S17.6 S17.7 %s: nel tuffo un pallone che passa accanto sfiora la figura di rado, per poco e per non più di due fotogrammi', (modalita) => {
  const TIRI = 4000
  let passati = 0
  let sfiorati = 0
  let toccati = 0
  let staccati = 0
  comandiFuoriGriglia(TIRI, 59).forEach((comando, seed) => {
    const caso = `${modalita}, seed ${seed}, ${JSON.stringify(comando)}`
    const { svolto, portiere, corpo, pallone } = tiroMostrato(creaScenario(modalita as 'punizioni', seed), comando)
    const tocco = svolto.contatti.find(({ tipo }) => tipo === 'portiere')
    const nelTuffo = (t: number) => corpo(t).posa >= 0.5 && corpo(t).capsula.raggio < 0.2001
    if (tocco && tocco.tempo <= portiere.stacco + 1e-9 && nelTuffo(tocco.tempo)) {
      toccati++
      // Di lato D62 non vale: il pallone respinto è sulla figura. I due bordi, 1,5 px, valgono 4 cm
      if (sopra(tocco.dopo.posizione, figuraPortiere(corpo(tocco.tempo))) < -0.04) staccati++
    }
    let passi = 0
    let vicino = false
    for (let t = 0; t < Math.min(portiere.stacco, tocco?.tempo ?? Infinity) - DT; t += DT) {
      const q = pallone(t)
      if (Math.abs(q.z) >= RAGGIO || !nelTuffo(t)) continue
      vicino = true
      const quanto = sopra(q, figuraPortiere(corpo(t)))
      expect(quanto, `${caso}, ${t} s`).toBeLessThanOrEqual(0.1)
      if (quanto > 0.02) passi++
    }
    if (vicino) passati++
    if (passi > 0) sfiorati++
    expect(passi * DT, caso).toBeLessThanOrEqual(2 / 60 + 1e-9)
  })
  expect(passati).toBeGreaterThan(100)
  expect(toccati).toBeGreaterThan(100)
  // Nella 1.0.14 erano 5 su 9.141 nei rigori e 50 su 6.448 nelle punizioni
  expect(staccati / toccati, `${staccati} palloni respinti lontano dalla figura`).toBeLessThan(0.005)
  expect(sfiorati / TIRI, `${sfiorati} tiri`).toBeLessThan(0.02)
})

// Un decimo del campione di S17.7: quello intero, da 40.000 tiri, è in `npm run test:tocco`
it.each(['rigori', 'punizioni'] as const)('S17.7 %s: un pallone che passa accanto a portiere e barriera si sovrappone alla figura di rado', (modalita) => {
  const TIRI = 4000
  const { portiere, barriera, insieme, tutte } = contaSovrapposizioni(modalita, TIRI)
  expect(portiere.vicini).toBeGreaterThan(TIRI / 20)
  if (modalita === 'punizioni') expect(barriera.vicini).toBeGreaterThan(TIRI / 20)
  expect(insieme.sopra / TIRI, `${insieme.sopra} tiri`).toBeLessThanOrEqual(2 / 100)
  expect(insieme.oltre5 / TIRI, `${insieme.oltre5} tiri`).toBeLessThanOrEqual(5 / 1000)
  // Anche quelle poco prima di un tocco
  expect(tutte.sopra / TIRI, `${tutte.sopra} tiri`).toBeLessThanOrEqual(3 / 100)
  expect(tutte.oltre5 / TIRI, `${tutte.oltre5} tiri`).toBeLessThanOrEqual(5 / 1000)
  expect(tutte.massimo).toBeLessThanOrEqual(0.1)
})
