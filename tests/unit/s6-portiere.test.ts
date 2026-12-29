import { describe, expect, it } from 'vitest'
import { pianificaPortiere, type SceltePortiere } from '../../src/avversari/portiere'
import { creaCasuale } from '../../src/comune/casuale'
import type { Comando, Vec3 } from '../../src/comune/tipi'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, creaTiroDaPallone, istantaneaIniziale, prevediArrivoTiro, simulaTiro, type Istantanea } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'
import { PARTENZE, PASSO } from '../supporto/punizioni'

const SEED = Array.from({ length: 300 }, (_, i) => i)
/** Un tiro ogni 23 della griglia: 34 tiri che coprono tutte le potenze e tutte le direzioni. */
const TIRI = comandiGriglia().filter((_, i) => i % 23 === 0)
const CENTRALE: Comando = { u: 0, v: 0, potenza: 0.5 }
/** Partenza estratta dal seed, poi le tre fisse di S8.2. */
const TUTTE_LE_PARTENZE = [undefined, ...PARTENZE.map(({ partenza }) => partenza)]

const distanza = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

/** Tutte le istantanee del tiro, dalla partenza alla fine o a `durata` secondi. */
function osservaPortiere(seed: number, c: Comando, partenza?: Vec3, durata = Infinity): Istantanea[] {
  const tiro = creaTiro(creaScenario('punizioni', seed, partenza), c)
  const viste = [tiro.istantanea()]
  while (viste.at(-1)!.esito === null && viste.at(-1)!.tempo < durata) {
    tiro.passo()
    viste.push(tiro.istantanea())
  }
  return viste
}

describe('S6.4 posizione iniziale', () => {
  it.each(TUTTE_LE_PARTENZE)('è sulla linea, a 0,3-1,0 m dal centro, dal lato opposto al palo coperto: partenza %o', (partenza) => {
    const lati = new Set<number>()
    for (const seed of SEED) {
      const { portiere, barriera } = creaScenario('punizioni', seed, partenza)
      const { x, y, z } = portiere.posizione
      expect(Math.sign(x)).toBe(-barriera.palo)
      expect(Math.abs(x)).toBeGreaterThanOrEqual(0.3)
      expect(Math.abs(x)).toBeLessThanOrEqual(1)
      expect([y, z]).toEqual([0.95, 0])
      lati.add(Math.sign(x))
    }
    // Dai lati il palo coperto, e quindi il portiere, è sempre lo stesso.
    expect(lati.size).toBe(partenza === undefined || partenza.x === 0 ? 2 : 1)
  })

  it('la distanza è uniforme: ogni decimo dell\'intervallo esce circa una volta su dieci', () => {
    const decimi = Array.from({ length: 10 }, () => 0)
    for (let seed = 0; seed < 5000; seed++) {
      const { x } = creaScenario('punizioni', seed).portiere.posizione
      decimi[Math.floor((Math.abs(x) - 0.3) / 0.07)]!++
    }
    // 500 attese per decimo, deviazione standard 21.
    for (const volte of decimi) expect(Math.abs(volte - 500)).toBeLessThan(90)
  })
})

describe('Estrazioni 7-12', () => {
  it('sono distanza, lettura, zona casuale, due per l\'errore e ritardo, dopo le sei di partenza e barriera', () => {
    for (const seed of SEED) {
      const casuale = creaCasuale(seed)
      const valori = Array.from({ length: 12 }, casuale)
      const [d, lettura, zona, a, b, r] = valori.slice(6) as [number, number, number, number, number, number]
      const ampiezza = 0.15 * Math.sqrt(-2 * Math.log(1 - a))
      for (const partenza of TUTTE_LE_PARTENZE) {
        const { portiere } = creaScenario('punizioni', seed, partenza)
        expect(Math.abs(portiere.posizione.x)).toBeCloseTo(0.3 + 0.7 * d, 12)
        expect(portiere.lettura).toBe(lettura)
        expect(portiere.zonaCasuale).toBe(['sinistra', 'centro', 'destra'][Math.floor(zona * 3)])
        expect(portiere.errore.x).toBeCloseTo(ampiezza * Math.cos(2 * Math.PI * b), 12)
        expect(portiere.errore.y).toBeCloseTo(ampiezza * Math.sin(2 * Math.PI * b), 12)
        expect(portiere.ritardo).toBeCloseTo(0.02 + 0.04 * r, 12)
      }
    }
  })

  // Valori ottenuti prima della #14.
  it('i rigori non cambiano: stesse scelte del portiere e stessi risultati', () => {
    const scelte = [
      { lettura: 0.6225702704396099, zonaCasuale: 'centro', x: -0.003305475678511068, y: 0.1593054518896476, ritardo: 0.02693770701996982 },
      { lettura: 0.5223135030828416, zonaCasuale: 'destra', x: -0.24674182467972236, y: 0.18473111213929333, ritardo: 0.058656633645296094 },
      { lettura: 0.5710885147564113, zonaCasuale: 'sinistra', x: 0.06761624529146625, y: 0.010671771190793058, ritardo: 0.05191295892000197 },
    ]
    scelte.forEach((attese, seed) => {
      const { posizione, lettura, zonaCasuale, errore, ritardo } = creaScenario('rigori', seed).portiere
      expect(posizione).toEqual({ x: 0, y: 0.95, z: 0 })
      expect(zonaCasuale).toBe(attese.zonaCasuale)
      const visti = [lettura, errore.x, errore.y, ritardo]
      ;[attese.lettura, attese.x, attese.y, attese.ritardo].forEach((n, i) => expect(visti[i]).toBeCloseTo(n, 12))
    })

    const risultati = [
      { seed: 0, u: 0.4, v: -0.2, potenza: 0.6, esito: 'Gol', tempo: 0.5625, x: -1.4574897116352559, y: 0.9801521262400573 },
      { seed: 0, u: -0.6, v: -0.4, potenza: 0.8, esito: 'Fuori', tempo: 0.5041666666666667, x: 2.818761632042177, y: 2.8020229676417476 },
      { seed: 1, u: -0.6, v: -0.4, potenza: 0.8, esito: 'Parata', tempo: 1.7208333333333332, x: 5.521140715263487, y: 0.7645877478290143 },
      { seed: 2, u: 0.4, v: -0.2, potenza: 0.6, esito: 'Parata', tempo: 0.8541666666666666, x: -1.5681135058444984, y: 0.5141746397396884 },
      { seed: 3, u: 0, v: 0, potenza: 0.3, esito: 'Parata', tempo: 1.3, x: 0.9550771741577789, y: 0.11 },
      { seed: 5, u: 0.6, v: 0, potenza: 1, esito: 'Parata', tempo: 0.7625, x: -2.7769844244131905, y: 0.42174119734386945 },
    ]
    for (const { seed, u, v, potenza, esito, tempo, x, y } of risultati) {
      const visto = simulaTiro(creaScenario('rigori', seed), { u, v, potenza })
      expect(visto.esito).toBe(esito)
      expect(visto.tempo).toBeCloseTo(tempo, 9)
      expect(visto.arrivo.x).toBeCloseTo(x, 6)
      expect(visto.arrivo.y).toBeCloseTo(y, 6)
    }
  })
})

describe('S6.5 S6.7 movimento', () => {
  it('prima del tiro pallone e portiere sono fermi al loro posto, il portiere in piedi', () => {
    for (const seed of SEED) {
      const scenario = creaScenario('punizioni', seed)
      const iniziale = istantaneaIniziale(scenario)
      expect(iniziale).toMatchObject({ tempo: 0, esito: null, pallone: { posizione: scenario.partenza, velocita: { x: 0, y: 0, z: 0 } } })
      const { centro, capsula } = iniziale.portiere!
      expect(centro).toEqual(scenario.portiere.posizione)
      expect([capsula.da.x, capsula.a.x]).toEqual([centro.x, centro.x])
      expect([capsula.da.y, capsula.a.y]).toEqual([expect.closeTo(0.15, 9), expect.closeTo(1.9, 9)])
      const { portiere } = creaTiro(scenario, CENTRALE).istantanea()
      expect(portiere!.centro).toEqual(centro)
      // Le due capsule in piedi possono differire solo per l'arrotondamento.
      expect(distanza(portiere!.capsula.da, capsula.da) + distanza(portiere!.capsula.a, capsula.a)).toBeLessThan(1e-12)
    }
  })

  it('non anticipa il tiro e il centro del corpo si sposta entro 0,3 s, qualunque siano partenza, seed e tiro', () => {
    for (const partenza of TUTTE_LE_PARTENZE)
      for (const c of TIRI)
        for (const seed of SEED.slice(0, 20)) {
          const viste = osservaPortiere(seed, c, partenza, 0.3)
          const { ritardo } = creaScenario('punizioni', seed, partenza).portiere
          expect(ritardo).toBeGreaterThanOrEqual(0.02)
          expect(ritardo).toBeLessThanOrEqual(0.06)
          for (const { tempo, portiere } of viste) if (tempo <= ritardo) expect(portiere).toEqual(viste[0]!.portiere)
          const spostamento = distanza(viste.at(-1)!.portiere!.centro, viste[0]!.portiere!.centro)
          expect(spostamento, `seed ${seed}, ${JSON.stringify(c)}`).toBeGreaterThan(0.05)
        }
  })

  it('il centro del corpo non supera mai 6 m/s, a ogni passo', () => {
    let massima = 0
    for (const partenza of TUTTE_LE_PARTENZE)
      for (const c of TIRI)
        for (const seed of SEED.slice(0, 20)) {
          const viste = osservaPortiere(seed, c, partenza)
          for (let i = 1; i < viste.length; i++)
            massima = Math.max(massima, distanza(viste[i - 1]!.portiere!.centro, viste[i]!.portiere!.centro) / PASSO)
        }
    // 1e-6 per l'arrotondamento.
    expect(massima).toBeLessThanOrEqual(6 + 1e-6)
    expect(massima).toBeGreaterThan(5)
  })
})

describe('Lettura del tiro', () => {
  const scelte: SceltePortiere = {
    posizione: { x: 0.5, y: 0.95, z: 0 },
    lettura: 0,
    zonaCasuale: 'destra',
    errore: { x: 0, y: 0 },
    ritardo: 0.04,
  }
  const pallone = { posizione: { x: 0, y: 1, z: 22 }, velocita: { x: 0, y: 0, z: -20 }, effetto: { x: 0, y: 0, z: 0 } }

  it.each([0.1, 0.42, 0.57, 0.72, 1, 1.5, 3])('vale 0,40 anche con %f s di volo, senza crescita', (tempo) => {
    const zona = (lettura: number) =>
      pianificaPortiere('punizioni', { ...scelte, lettura }, pallone, { punto: { x: -3, y: 1, z: 0 }, tempo }).zona
    expect(zona(0)).toBe('sinistra')
    expect(zona(0.3999)).toBe('sinistra')
    expect(zona(0.4001)).toBe('destra')
  })
})

describe('Tiro di punizione completo', () => {
  it('con il portiere si ottengono gol, parate e barriere; a porta vuota nessuna parata', () => {
    const esiti = { con: new Set<string>(), senza: new Set<string>() }
    for (const seed of SEED.slice(0, 30)) {
      const scenario = creaScenario('punizioni', seed)
      for (const c of TIRI) {
        const { esito, ultimoContatto, tempo } = simulaTiro(scenario, c)
        esiti.con.add(esito)
        if (esito !== 'Gol') expect(ultimoContatto).toBe({ Parata: 'portiere', Barriera: 'barriera', Palo: 'palo', Fuori: null }[esito])
        expect(tempo).toBeLessThanOrEqual(6)
        esiti.senza.add(simulaTiro(scenario, c, { portiere: false }).esito)
      }
    }
    for (const esito of ['Gol', 'Parata', 'Barriera', 'Fuori']) expect(esiti.con).toContain(esito)
    expect(esiti.senza).not.toContain('Parata')
  })

  it('l\'arrivo calcolato una volta sola non cambia il risultato', () => {
    for (const { partenza } of PARTENZE)
      for (const c of TIRI) {
        const arrivoPrevisto = prevediArrivoTiro(creaScenario('punizioni', 0, partenza), c)
        for (const seed of [1, 2, 3]) {
          const scenario = creaScenario('punizioni', seed, partenza)
          expect(simulaTiro(scenario, c, { arrivoPrevisto })).toEqual(simulaTiro(scenario, c))
        }
      }
  })
})

describe('S4.9 il tiro non ha errore casuale', () => {
  it.each(PARTENZE)('da $zona, senza ostacoli, il volo è identico a ogni passo con 50 seed diversi', ({ partenza }) => {
    const volo = (seed: number, c: Comando) => {
      const tiro = creaTiro(creaScenario('punizioni', seed, partenza), c, { portiere: false, barriera: false })
      const passi = [tiro.istantanea()]
      while (!tiro.finito()) {
        tiro.passo()
        passi.push(tiro.istantanea())
      }
      return JSON.stringify(passi)
    }
    for (const c of TIRI) {
      const atteso = volo(0, c)
      for (const seed of SEED.slice(1, 50)) if (volo(seed, c) !== atteso) throw new Error(`seed ${seed}, ${JSON.stringify(c)}`)
    }
  })

  it('con portiere e barriera il volo resta lo stesso fino al primo tocco', () => {
    let confrontati = 0
    for (const { partenza } of PARTENZE)
      for (const c of TIRI)
        for (const seed of SEED.slice(0, 10)) {
          const scenario = creaScenario('punizioni', seed, partenza)
          const con = creaTiro(scenario, c)
          const senza = creaTiro(scenario, c, { portiere: false, barriera: false })
          while (!con.finito()) {
            con.passo()
            senza.passo()
            const [a, b] = [con.istantanea(), senza.istantanea()]
            if (a.ultimoContatto !== null) break
            expect(a.pallone).toEqual(b.pallone)
            confrontati++
          }
        }
    expect(confrontati).toBeGreaterThan(10_000)
  })
})

describe('S7.2 pallone appoggiato a un giocatore della barriera', () => {
  it('in aria e quasi fermo contro un giocatore: "Barriera" nel passo del tocco', () => {
    const { barriera } = creaScenario('punizioni', 0, PARTENZE[1]!.partenza)
    const ferma = { ...barriera, ritardo: 10 }
    const { normale: n } = barriera
    for (const g of barriera.giocatori) {
      // A 1 cm dal contatto, spinto piano verso il giocatore dal lato di chi calcia.
      const tiro = creaTiroDaPallone(
        {
          posizione: { x: g.x - n.x * 0.37, y: 1, z: g.z - n.z * 0.37 },
          velocita: { x: n.x * 0.4, y: 0, z: n.z * 0.4 },
          effetto: { x: 0, y: 0, z: 0 },
        },
        null,
        ferma,
      )
      while (tiro.istantanea().ultimoContatto === null && tiro.istantanea().tempo < 0.2) tiro.passo()
      const { esito, uscita, pallone } = tiro.istantanea()
      expect({ esito, uscita }).toEqual({ esito: 'Barriera', uscita: null })
      expect(pallone.posizione.y).toBeGreaterThan(0.9)
    }
  })
})
