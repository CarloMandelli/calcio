import { describe, expect, it } from 'vitest'
import type { Comando, Esito } from '../../src/comune/tipi'
import { PARTENZA_RIGORE } from '../../src/fisica/costanti'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, simulaTiro } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'

const POTENZE = Array.from({ length: 10 }, (_, i) => (i + 1) / 10)
const PORTA_VUOTA = { portiere: false }
const SCENARIO = creaScenario('rigori', 1)

/** Dove si trova il centro del pallone, a porta vuota, quando è sulla linea (z = 0); null se non ci arriva. */
function sullaLinea(c: Comando): { x: number; y: number; z: number } | null {
  const tiro = creaTiro(SCENARIO, c, PORTA_VUOTA)
  let prima = tiro.istantanea()
  while (prima.esito === null) {
    tiro.passo()
    const dopo = tiro.istantanea()
    const [a, b] = [prima.pallone.posizione, dopo.pallone.posizione]
    if (b.z <= 0) {
      const t = a.z / (a.z - b.z)
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: 0 }
    }
    prima = dopo
  }
  return null
}

describe('S5.5 angoli della porta senza portiere', () => {
  const risultati = comandiGriglia().map((c) => simulaTiro(creaScenario('rigori', 1), c, { portiere: false }))

  // Porta 7,32 × 2,44 m: riquadri di 1 × 1 m.
  it.each([
    { angolo: 'basso a sinistra', lato: -1, minima: 0, massima: 1 },
    { angolo: 'basso a destra', lato: 1, minima: 0, massima: 1 },
    { angolo: 'alto a sinistra', lato: -1, minima: 1.44, massima: 2.44 },
    { angolo: 'alto a destra', lato: 1, minima: 1.44, massima: 2.44 },
  ])('almeno una combinazione segna in $angolo', ({ lato, minima, massima }) => {
    const dentro = risultati.filter(
      ({ esito, arrivo: { x, y } }) =>
        esito === 'Gol' && x * lato >= 2.66 && x * lato <= 3.66 && y >= minima && y <= massima,
    )
    expect(dentro.length).toBeGreaterThan(0)
  })

  it('almeno una combinazione manda fuori', () => {
    expect(risultati.filter((r) => r.esito === 'Fuori').length).toBeGreaterThan(0)
  })
})

describe('Sbagliare di lato a porta vuota (D18)', () => {
  // Oltre il 60% la spec non lo chiede, ma l'architettura §4 lo prevede a ogni potenza.
  it.each(POTENZE)('S5.6 al %f di potenza un colpo al bordo laterale esce dal lato opposto senza toccare il palo', (potenza) => {
    for (const u of [0.8, -0.8]) {
      const { esito, ultimoContatto, arrivo } = simulaTiro(SCENARIO, { u, v: 0, potenza }, PORTA_VUOTA)
      expect({ esito, ultimoContatto }).toEqual({ esito: 'Fuori', ultimoContatto: null })
      // Tutto oltre il palo: 3,78 m di bordo esterno più il raggio del pallone
      expect(arrivo.x * -Math.sign(u)).toBeGreaterThan(3.89)
      expect(arrivo.z).toBeCloseTo(-0.11, 9)
    }
  })

  it.each(POTENZE)('S5.7 al %f di potenza un colpo a 0,4 raggi di lato segna', (potenza) => {
    for (const u of [0.4, -0.4]) {
      const { esito, arrivo } = simulaTiro(SCENARIO, { u, v: 0, potenza }, PORTA_VUOTA)
      expect(esito).toBe('Gol')
      expect(arrivo.x * -Math.sign(u)).toBeGreaterThan(1)
    }
  })

  it('S5.8 nessun tiro della griglia supera la linea a più di 0,8 m oltre il bordo interno del palo', () => {
    const arrivi = comandiGriglia().map(sullaLinea).filter((p) => p !== null)
    const massimo = Math.max(...arrivi.map(({ x }) => Math.abs(x)))
    expect(arrivi.length).toBeGreaterThan(600)
    expect(massimo).toBeGreaterThan(3.89)
    expect(massimo).toBeLessThanOrEqual(3.66 + 0.8)
  })

  // Scene di 320 × 568, 360 × 640 e 390 × 844 (design §3)
  it.each([
    { larghezza: 320, altezza: 320 },
    { larghezza: 360, altezza: 368 },
    { larghezza: 390, altezza: 540 },
  ])('S5.6 S5.8 sulla linea, nella scena $larghezza × $altezza, il pallone è tutto visibile e all\'esterno del palo', ({ larghezza, altezza }) => {
    const p = creaProiezione('rigori', PARTENZA_RIGORE, larghezza, altezza)
    const palo = p.proietta({ x: 3.78, y: 0, z: 0 }).x
    for (const potenza of POTENZE)
      for (const u of [0.8, -0.8]) {
        const q = sullaLinea({ u, v: 0, potenza })!
        const x = Math.abs(p.proietta(q).x - larghezza / 2)
        // Mezzo bordo da 1,5 px in più sul raggio
        const raggio = 0.11 * p.scala(q) + 0.75
        expect(x - raggio, `spazio dal palo, potenza ${potenza}`).toBeGreaterThan(palo - larghezza / 2)
        expect(x + raggio, `spazio dal bordo, potenza ${potenza}`).toBeLessThan(larghezza / 2)
      }
  })
})

describe('S5.9 sbagliare di lato con il portiere', () => {
  it.each([0.8, -0.8])('punto %f, metà potenza, 300 seed: Fuori almeno 40 volte su 100 e gol al massimo 5', (u) => {
    const conta: Record<Esito, number> = { Gol: 0, Parata: 0, Palo: 0, Barriera: 0, Fuori: 0 }
    for (let seed = 0; seed < 300; seed++) conta[simulaTiro(creaScenario('rigori', seed), { u, v: 0, potenza: 0.5 }).esito]++
    expect(conta.Fuori, JSON.stringify(conta)).toBeGreaterThanOrEqual(0.4 * 300)
    expect(conta.Gol, JSON.stringify(conta)).toBeLessThanOrEqual(0.05 * 300)
  })
})
