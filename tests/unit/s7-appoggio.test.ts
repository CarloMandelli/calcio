import { describe, expect, it } from 'vitest'
import type { Vec3 } from '../../src/comune/tipi'
import { DT, RAGGIO_PALLONE } from '../../src/fisica/costanti'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, creaTiroDaPallone, type Tiro } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'

const NULLO: Vec3 = { x: 0, y: 0, z: 0 }
const daFermo = (posizione: Vec3, velocita: Vec3 = NULLO) => creaTiroDaPallone({ posizione, velocita, effetto: NULLO })

/** Porta a termine il tiro; `sospeso` è il tempo più lungo passato in aria spostandosi a meno di 0,3 m/s. */
function osserva(tiro: Tiro) {
  let prima = tiro.istantanea()
  let passi = 0
  let massimo = 0
  while (prima.esito === null) {
    tiro.passo()
    const dopo = tiro.istantanea()
    const [a, b] = [prima.pallone.posizione, dopo.pallone.posizione]
    // Conta lo spostamento vero: contro un ostacolo la velocità può non dire quanto il pallone si muove.
    const lento = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / DT < 0.3
    passi = lento && b.y > RAGGIO_PALLONE + 1e-4 ? passi + 1 : 0
    massimo = Math.max(massimo, passi)
    prima = dopo
  }
  return { sospeso: massimo * DT, fine: prima }
}

describe('Pallone appoggiato', () => {
  it.each([
    { seed: 660, u: 0.4, v: -0.6, potenza: 0.3 },
    { seed: 113, u: -0.4, v: -0.4, potenza: 0.6 },
  ])('S7.2 seed $seed, $u $v $potenza: Parata appena il pallone si ferma sul portiere', ({ seed, ...c }) => {
    const { sospeso, fine } = osserva(creaTiro(creaScenario('rigori', seed), c))
    expect(fine).toMatchObject({ esito: 'Parata', ultimoContatto: 'portiere' })
    expect(fine.tempo).toBeLessThan(2)
    expect(fine.pallone.posizione.y).toBeGreaterThan(RAGGIO_PALLONE + 0.1)
    expect(sospeso).toBeLessThanOrEqual(0.1)
  })

  it('S7.2 in equilibrio sulla traversa: subito Palo', () => {
    const { fine } = osserva(daFermo({ x: 1, y: 2.68, z: 0 }))
    expect(fine).toMatchObject({ esito: 'Palo', ultimoContatto: 'palo' })
    expect(fine.tempo).toBeLessThan(0.2)
  })

  it('S7.1 lento in aria, senza contatti: continua a cadere e può entrare', () => {
    const tiro = daFermo({ x: 0, y: 1, z: -0.05 }, { x: 0, y: 0, z: -0.25 })
    tiro.passo()
    expect(tiro.istantanea().esito).toBeNull()
    const { fine } = osserva(tiro)
    expect(fine).toMatchObject({ esito: 'Gol', ultimoContatto: null })
    expect(fine.pallone.posizione.y).toBeLessThan(0.8)
  })

  it('S7.1 un contatto di un passo precedente non basta a fermare un pallone lento in aria', () => {
    // Cade sulla traversa e rimbalza: in cima al rimbalzo è quasi fermo, ma non tocca nulla.
    const tiro = daFermo({ x: 0, y: 2.8, z: 0 })
    let inCima = 0
    for (let i = 0; i < 120 && tiro.istantanea().esito === null; i++) {
      tiro.passo()
      const { ultimoContatto, pallone, esito } = tiro.istantanea()
      const { x, y, z } = pallone.velocita
      if (ultimoContatto === 'palo' && pallone.posizione.y > 2.7 && Math.hypot(x, y, z) < 0.3) {
        expect(esito).toBeNull()
        inCima++
      }
    }
    expect(inCima).toBeGreaterThan(5)
  })

  it('S7.1 il gol viene prima: un pallone a terra sotto 0,3 m/s che supera la linea segna', () => {
    const tiro = daFermo({ x: 0, y: RAGGIO_PALLONE, z: -0.1095 }, { x: 0, y: 0, z: -0.25 })
    tiro.passo()
    expect(tiro.istantanea().esito).toBe('Gol')
  })

  it('S7.3 su tutta la griglia, seed 0-29, nessun pallone resta sospeso per più di 0,1 s', () => {
    let peggiore = { sospeso: 0, caso: '' }
    for (const c of comandiGriglia())
      for (let seed = 0; seed < 30; seed++) {
        const { sospeso } = osserva(creaTiro(creaScenario('rigori', seed), c))
        if (sospeso > peggiore.sospeso) peggiore = { sospeso, caso: `seed ${seed}, ${JSON.stringify(c)}` }
      }
    expect(peggiore.sospeso, peggiore.caso).toBeLessThanOrEqual(0.1)
  })
})
