import { describe, expect, it } from 'vitest'
import type { Comando, Vec3 } from '../../src/comune/tipi'
import { lancia } from '../../src/fisica/lancio'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, creaTiroDaPallone, istantaneaIniziale, prevediArrivoTiro, simulaTiro } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'

const SEED = Array.from({ length: 300 }, (_, i) => i)
const POTENZE = Array.from({ length: 10 }, (_, i) => (i + 1) / 10)
const SENZA_AVVERSARI = { portiere: false, barriera: false }

/** Le tre partenze di S8.2. */
const PARTENZE = [
  { zona: 'sinistra', partenza: { x: -9, y: 0.11, z: 22 } },
  { zona: 'centro', partenza: { x: 0, y: 0.11, z: 22 } },
  { zona: 'destra', partenza: { x: 9, y: 0.11, z: 22 } },
]

describe('S6.1 S6.2 partenza', () => {
  const partenze = SEED.map((seed) => creaScenario('punizioni', seed).partenza)
  const sinistra = partenze.filter(({ x }) => x >= -12 && x <= -6)
  const centro = partenze.filter(({ x }) => x >= -3 && x <= 3)
  const destra = partenze.filter(({ x }) => x >= 6 && x <= 12)

  it('S6.1 ogni zona esce tra il 25 e il 42% delle volte su 300 seed', () => {
    for (const zona of [sinistra, centro, destra]) {
      expect(zona.length).toBeGreaterThanOrEqual(0.25 * 300)
      expect(zona.length).toBeLessThanOrEqual(0.42 * 300)
    }
  })

  it('S6.2 il pallone è a terra, a 18-25 m dalla linea e sempre dentro una delle tre zone', () => {
    expect(sinistra.length + centro.length + destra.length).toBe(300)
    for (const { y, z } of partenze) {
      expect(y).toBe(0.11)
      expect(z).toBeGreaterThanOrEqual(18)
      expect(z).toBeLessThanOrEqual(25)
    }
  })

  it('distanza e posizione laterale coprono tutto il loro intervallo', () => {
    const copre = (valori: number[], minimo: number, massimo: number) => {
      const margine = (massimo - minimo) * 0.1
      expect(Math.min(...valori)).toBeLessThan(minimo + margine)
      expect(Math.max(...valori)).toBeGreaterThan(massimo - margine)
    }
    copre(partenze.map(({ z }) => z), 18, 25)
    copre(sinistra.map(({ x }) => x), -12, -6)
    copre(centro.map(({ x }) => x), -3, 3)
    copre(destra.map(({ x }) => x), 6, 12)
  })

  it('lo stesso seed dà la stessa partenza', () => {
    for (const seed of SEED) expect(creaScenario('punizioni', seed)).toEqual(creaScenario('punizioni', seed))
  })
})

describe('Partenza fissa (S8.2)', () => {
  const fissa = { x: -9, y: 0.11, z: 22 }

  it('vale per ogni seed e resta indipendente dal valore passato', () => {
    for (const seed of SEED) {
      const { partenza } = creaScenario('punizioni', seed, fissa)
      expect(partenza).toEqual(fissa)
      expect(partenza).not.toBe(fissa)
    }
  })

  it('nei rigori cambia solo la partenza, non le scelte del portiere', () => {
    for (const seed of SEED) {
      const rigore = creaScenario('rigori', seed)
      expect(rigore.partenza).toEqual({ x: 0, y: 0.11, z: 11 })
      expect(creaScenario('rigori', seed, fissa)).toEqual({ ...rigore, partenza: fissa })
    }
  })
})

describe('Deviazione delle punizioni', () => {
  /** Gradi tra la direzione del centro della porta e quella del tiro, positivi verso sinistra. */
  function deviazione(partenza: Vec3, c: Comando): number {
    const { velocita } = lancia('punizioni', partenza, c)
    const azimut = Math.atan2(velocita.x, -velocita.z)
    return ((Math.atan2(-partenza.x, partenza.z) - azimut) * 180) / Math.PI
  }

  it.each(PARTENZE)('è B · L fino al bordo, senza l\'aggiunta dei rigori: $zona', ({ partenza }) => {
    for (const potenza of POTENZE) {
      const b = 16 * (1 - (0.45 * (potenza - 0.1)) / 0.9)
      for (const u of [-0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8])
        expect(deviazione(partenza, { u, v: 0, potenza }), `u ${u}, potenza ${potenza}`).toBeCloseTo((b * u) / 0.8, 9)
    }
  })
})

describe('S4.6 effetto a 25 m/s su 20 m', () => {
  const partenza = { x: 0, y: 0.11, z: 20 }
  const potenza = 0.1 + (0.9 * (25 - 15)) / 17

  /** Distanza tra i punti di arrivo dello stesso tiro con e senza effetto. */
  function scarto(u: number): number {
    const [con, senza] = [true, false].map((effetto) => {
      const pallone = lancia('punizioni', partenza, { u, v: 0, potenza }, { effetto })
      expect(Math.hypot(pallone.velocita.x, pallone.velocita.y, pallone.velocita.z)).toBeCloseTo(25, 9)
      const tiro = creaTiroDaPallone(pallone)
      while (!tiro.finito()) tiro.passo()
      const { arrivo, ultimoContatto } = tiro.istantanea()
      expect(ultimoContatto).toBeNull()
      expect(arrivo!.z).toBeCloseTo(-0.11, 9)
      return arrivo!
    })
    return Math.abs(con!.x - senza!.x)
  }

  it.each([0.8, -0.8])('un colpo al bordo laterale (u %f) devia di almeno 0,5 m', (u) => {
    expect(scarto(u)).toBeGreaterThanOrEqual(0.5)
  })

  it('un colpo centrale devia di non più di 0,05 m', () => {
    expect(scarto(0)).toBeLessThanOrEqual(0.05)
  })
})

describe.each(PARTENZE)('Sbagliare di lato senza avversari (D18), partenza $zona', ({ partenza }) => {
  const scenario = creaScenario('punizioni', 0, partenza)

  it('S6.9 almeno una combinazione della griglia esce a sinistra della porta e almeno una a destra', () => {
    const uscite = comandiGriglia().map((c) => simulaTiro(scenario, c, SENZA_AVVERSARI).uscita)
    expect(uscite.filter((u) => u === 'sinistra').length).toBeGreaterThan(0)
    expect(uscite.filter((u) => u === 'destra').length).toBeGreaterThan(0)
  })

  /**
   * Un tiro che colpisce il palo torna in campo e finisce lontano dalla linea: lì `arrivo` è il punto del rimbalzo.
   * Per i 9 punti si misura quindi l'arrivo sulla linea senza ostacoli; il tiro completo si controlla senza quello sul palo.
   */
  it.each(POTENZE)('S4.10 al %f di potenza la distanza dal tiro centrale non decresce mai su 9 punti', (potenza) => {
    const nonDecresce = (arrivi: Vec3[], caso: string) => {
      const distanze = arrivi.map((a) => Math.hypot(a.x - arrivi[0]!.x, a.y - arrivi[0]!.y, a.z - arrivi[0]!.z))
      distanze.slice(1).forEach((d, i) => expect(d, `${caso}, punto ${i + 1}`).toBeGreaterThanOrEqual(distanze[i]!))
    }
    for (const lato of [1, -1]) {
      const comandi = Array.from({ length: 9 }, (_, i) => ({ u: (lato * i) / 10, v: 0, potenza }))
      const sullaLinea = comandi.map((c) => prevediArrivoTiro(scenario, c).punto)
      for (const { z } of sullaLinea) expect(z).toBeCloseTo(0, 9)
      nonDecresce(sullaLinea, `sulla linea, lato ${lato}`)

      const tiri = comandi.map((c) => simulaTiro(scenario, c, SENZA_AVVERSARI))
      const senzaPalo = tiri.filter(({ ultimoContatto }) => ultimoContatto === null)
      expect(tiri[0]!.ultimoContatto).toBeNull()
      expect(senzaPalo.length).toBeGreaterThanOrEqual(8)
      nonDecresce(senzaPalo.map(({ arrivo }) => arrivo), `tiro completo, lato ${lato}`)
    }
  })
})

describe('Finché manca il portiere delle punizioni (#14)', () => {
  const scenario = creaScenario('punizioni', 0)
  const comando = { u: 0, v: 0, potenza: 0.5 }

  it('un tiro con il portiere è rifiutato invece di diventare a porta vuota', () => {
    expect(() => creaTiro(scenario, comando)).toThrow('#14')
    expect(() => simulaTiro(scenario, comando, { portiere: true })).toThrow('#14')
  })

  it('prima del tiro il pallone è fermo alla partenza e il portiere non c\'è', () => {
    expect(istantaneaIniziale(scenario)).toMatchObject({
      pallone: { posizione: scenario.partenza, velocita: { x: 0, y: 0, z: 0 } },
      portiere: null,
      esito: null,
    })
  })
})
