import { describe, expect, it } from 'vitest'
import { estraiPortiere, pianificaPortiere, portiereAl, type SceltePortiere } from '../../src/avversari/portiere'
import { creaCasuale } from '../../src/comune/casuale'
import type { Comando, Vec3 } from '../../src/comune/tipi'
import { lancia } from '../../src/fisica/lancio'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, simulaTiro, type Istantanea } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'

const SEED = Array.from({ length: 300 }, (_, i) => i)
/** Un tiro ogni 7 della griglia: 110 tiri che coprono tutte le potenze e tutte le direzioni. */
const TIRI = comandiGriglia().filter((_, i) => i % 7 === 0)
const CENTRALE: Comando = { u: 0, v: 0, potenza: 0.5 }

const distanza = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

/** Tutte le istantanee del tiro, dalla partenza alla fine o a `durata` secondi. */
function osserva(seed: number, c: Comando, durata = Infinity): Istantanea[] {
  const tiro = creaTiro(creaScenario('rigori', seed), c)
  const viste = [tiro.istantanea()]
  while (viste.at(-1)!.esito === null && viste.at(-1)!.tempo < durata) {
    tiro.passo()
    viste.push(tiro.istantanea())
  }
  return viste
}

/** Il tiro 0,3 s dopo la partenza, quando il portiere si è già mosso. */
function dopoLaScelta(seed: number, c: Comando): Istantanea {
  const tiro = creaTiro(creaScenario('rigori', seed), c)
  for (let i = 0; i < 72; i++) tiro.passo()
  return tiro.istantanea()
}

/** Zona scelta, ricavata dal corpo: chi resta al centro è verticale, chi si tuffa si inclina. */
function zonaVista({ portiere }: Istantanea): 'sinistra' | 'centro' | 'destra' {
  const { da, a } = portiere!.capsula
  if (Math.abs(a.x - da.x) < 0.1) return 'centro'
  return a.x < da.x ? 'sinistra' : 'destra'
}

describe('S5.1 posizione iniziale', () => {
  it('su 300 seed il portiere è sulla linea, al centro della porta, in piedi', () => {
    for (const seed of SEED) {
      const { posizione } = creaScenario('rigori', seed).portiere
      expect(Math.abs(posizione.x)).toBeLessThanOrEqual(0.1)
      expect(Math.abs(posizione.z)).toBeLessThanOrEqual(0.1)
      const { portiere, tempo } = osserva(seed, CENTRALE, 0)[0]!
      expect(tempo).toBe(0)
      expect(portiere!.centro).toEqual(posizione)
      expect(portiere!.capsula.da.x).toBe(portiere!.capsula.a.x)
      expect(portiere!.capsula.da.y).toBeCloseTo(0.15, 9)
      expect(portiere!.capsula.a.y).toBeCloseTo(1.9, 9)
    }
  })
})

describe('S5.2 inizio del movimento', () => {
  it('il centro del corpo si sposta entro 0,3 s, qualunque siano seed, tiro e zona scelta', () => {
    const zone = new Set<string>()
    for (const c of TIRI)
      for (const seed of SEED.slice(0, 30)) {
        const viste = osserva(seed, c, 0.3)
        const spostamento = distanza(viste.at(-1)!.portiere!.centro, viste[0]!.portiere!.centro)
        expect(spostamento, `seed ${seed}, ${JSON.stringify(c)}`).toBeGreaterThan(0.05)
        zone.add(zonaVista(viste.at(-1)!))
      }
    expect(zone.size).toBe(3)
  })

  it('non anticipa il tiro: per i primi 0,02 s, e fino alla fine del ritardo, resta dov\'era', () => {
    for (const seed of SEED) {
      const { ritardo } = creaScenario('rigori', seed).portiere
      expect(ritardo).toBeGreaterThanOrEqual(0.02)
      const viste = osserva(seed, CENTRALE, 0.1)
      const fermi = viste.filter(({ tempo }) => tempo <= ritardo)
      // Quattro passi da 1/240 s stanno in 0,02 s
      expect(fermi.length).toBeGreaterThanOrEqual(5)
      for (const { portiere } of fermi) expect(portiere).toEqual(viste[0]!.portiere)
      expect(viste.at(-1)!.portiere).not.toEqual(viste[0]!.portiere)
    }
  })
})

describe('S5.3 zona scelta', () => {
  it('su 300 seed ogni zona esce almeno il 10% delle volte, per ogni tiro provato', () => {
    for (const c of [CENTRALE, ...TIRI]) {
      const conta = { sinistra: 0, centro: 0, destra: 0 }
      for (const seed of SEED) conta[zonaVista(dopoLaScelta(seed, c))]++
      for (const [zona, volte] of Object.entries(conta))
        expect(volte, `${zona} con ${JSON.stringify(c)}`).toBeGreaterThanOrEqual(30)
    }
  })

  it('su tutti i 770 tiri della griglia ogni zona esce almeno 30 volte su 300 seed', () => {
    const scelte = SEED.map((seed) => creaScenario('rigori', seed).portiere).sort((a, b) => a.lettura - b.lettura)
    for (const c of comandiGriglia()) {
      const { partenza } = creaScenario('rigori', 0)
      const pallone = lancia('rigori', partenza, c)
      const zona = (s: SceltePortiere) => pianificaPortiere('rigori', s, pallone).zona
      // Con lettura 0 e 1 si ricavano la zona letta e quella a caso; poi basta trovare, per bisezione
      // sulle letture ordinate, quanti seed leggono il tiro: simularli tutti richiederebbe molto di più.
      const lette = zona({ ...scelte[0]!, lettura: 0, zonaCasuale: 'centro' })
      const altra = lette === 'sinistra' ? 'destra' : 'sinistra'
      let [leggono, fine] = [0, scelte.length]
      while (leggono < fine) {
        const meta = (leggono + fine) >> 1
        if (zona({ ...scelte[meta]!, zonaCasuale: altra }) === lette) leggono = meta + 1
        else fine = meta
      }
      const conta = { sinistra: 0, centro: 0, destra: 0 }
      scelte.forEach((s, i) => conta[i < leggono ? lette : s.zonaCasuale]++)
      for (const [nome, volte] of Object.entries(conta))
        expect(volte, `${nome} con ${JSON.stringify(c)}`).toBeGreaterThanOrEqual(30)
    }
  })

  it('un tiro lento viene letto più spesso di uno forte', () => {
    const letti = (potenza: number) =>
      SEED.filter((seed) => zonaVista(dopoLaScelta(seed, { u: 0, v: 0, potenza })) === 'centro').length
    expect(letti(0.2)).toBeGreaterThan(letti(1) + 30)
  })
})

describe('S5.4 velocità', () => {
  it('il centro del corpo non supera mai 6 m/s, a ogni passo', () => {
    let massima = 0
    for (const c of TIRI)
      for (const seed of SEED.slice(0, 30)) {
        const viste = osserva(seed, c)
        for (let i = 1; i < viste.length; i++) {
          const [prima, dopo] = [viste[i - 1]!, viste[i]!]
          const v = distanza(prima.portiere!.centro, dopo.portiere!.centro) / (dopo.tempo - prima.tempo)
          massima = Math.max(massima, v)
        }
      }
    // 1e-6 per l'arrotondamento.
    expect(massima).toBeLessThanOrEqual(6 + 1e-6)
    expect(massima).toBeGreaterThan(5)
  })

  it('non affonda nel terreno', () => {
    for (const c of TIRI)
      for (const seed of SEED.slice(0, 10)) {
        const { centro, capsula } = osserva(seed, c).at(-1)!.portiere!
        expect(centro.y).toBeGreaterThanOrEqual(0.2)
        expect(Math.min(capsula.da.y, capsula.a.y)).toBeGreaterThanOrEqual(0.1)
      }
  })
})

describe('Seed ed estrazioni', () => {
  it('il portiere estrae sempre lo stesso numero di valori, anche con valori estremi', () => {
    for (const valore of [0, 0.3, 0.5, 0.999999999]) {
      let chiamate = 0
      const scelte = estraiPortiere(() => (chiamate++, valore))
      expect(chiamate).toBe(5)
      for (const n of [scelte.lettura, scelte.errore.x, scelte.errore.y, scelte.ritardo]) expect(Number.isFinite(n)).toBe(true)
      expect(['sinistra', 'centro', 'destra']).toContain(scelte.zonaCasuale)
    }
  })

  it('l\'ordine è lettura, zona casuale, due valori per l\'errore di mira, ritardo', () => {
    for (const seed of SEED) {
      const casuale = creaCasuale(seed)
      const [lettura, zona, a, b, r] = [casuale(), casuale(), casuale(), casuale(), casuale()]
      const ampiezza = 0.15 * Math.sqrt(-2 * Math.log(1 - a))
      const scelte = creaScenario('rigori', seed).portiere
      expect(scelte.lettura).toBe(lettura)
      expect(scelte.zonaCasuale).toBe(['sinistra', 'centro', 'destra'][Math.floor(zona * 3)])
      expect(scelte.errore.x).toBeCloseTo(ampiezza * Math.cos(2 * Math.PI * b), 12)
      expect(scelte.errore.y).toBeCloseTo(ampiezza * Math.sin(2 * Math.PI * b), 12)
      expect(scelte.ritardo).toBeCloseTo(0.02 + 0.04 * r, 12)
    }
  })

  it('lo scenario è completo prima del tiro: simulare comandi diversi non lo cambia', () => {
    for (const seed of SEED.slice(0, 20)) {
      const scenario = creaScenario('rigori', seed)
      const copia = structuredClone(scenario)
      const primo = simulaTiro(scenario, CENTRALE)
      for (const c of TIRI) simulaTiro(scenario, c)
      expect(scenario).toEqual(copia)
      expect(simulaTiro(scenario, CENTRALE)).toEqual(primo)
      expect(creaScenario('rigori', seed)).toEqual(copia)
    }
  })

  it('a parità di seed il ritardo non dipende dal comando', () => {
    const partenza = (seed: number, c: Comando) => {
      const viste = osserva(seed, c, 0.3)
      return viste.find((v) => distanza(v.portiere!.centro, viste[0]!.portiere!.centro) > 1e-9)!.tempo
    }
    for (const seed of SEED.slice(0, 20)) expect(new Set(TIRI.map((c) => partenza(seed, c))).size).toBe(1)
  })

  it('seed consecutivi danno portieri diversi', () => {
    expect(new Set(SEED.map((seed) => creaScenario('rigori', seed).portiere.lettura)).size).toBe(300)
  })

  it('S4.8 stesso seed e stesso comando danno la stessa sequenza, portiere compreso', () => {
    for (const seed of [0, 1, 7, 4294967295])
      for (const c of TIRI) expect(osserva(seed, c)).toEqual(osserva(seed, c))
  })

  it('il seed cambia l\'esito dello stesso tiro', () => {
    const esiti = new Set(SEED.map((seed) => simulaTiro(creaScenario('rigori', seed), CENTRALE).esito))
    expect(esiti).toContain('Gol')
    expect(esiti).toContain('Parata')
  })
})

describe('Parametri dell\'architettura §5', () => {
  const scelte: SceltePortiere = {
    posizione: { x: 0, y: 0.95, z: 0 },
    lettura: 0.99,
    zonaCasuale: 'destra',
    errore: { x: 0, y: 0 },
    ritardo: 0.04,
  }
  /** Pallone all'altezza del corpo che arriva a `x` in circa `tempo` secondi. */
  const verso = (x: number, tempo: number) => ({
    posizione: { x, y: 0.95, z: 11 },
    velocita: { x: 0, y: (9.81 * tempo) / 2, z: -11 / tempo },
    effetto: { x: 0, y: 0, z: 0 },
  })

  it('il centro si ferma a 1,26 m dal bersaglio e le mani lo superano di 0,14 m', () => {
    const piano = pianificaPortiere('rigori', scelte, verso(3, 0.4))
    const { centro, capsula } = portiereAl(piano, 2)
    expect(centro.x).toBeCloseTo(3 - 1.26, 1)
    expect(Math.hypot(capsula.a.x - centro.x, capsula.a.y - centro.y)).toBeCloseTo(1.4, 9)
    expect(Math.hypot(capsula.da.x - centro.x, capsula.da.y - centro.y)).toBeCloseTo(0.8, 9)
    expect(capsula.raggio).toBe(0.2)
  })

  it('su un tiro alto anche il centro sale verso il bersaglio', () => {
    const { centro } = portiereAl(pianificaPortiere('rigori', { ...scelte, errore: { x: 0, y: 1.2 } }, verso(3, 0.4)), 2)
    expect(centro.y).toBeGreaterThan(1.4)
    expect(Math.abs(Math.hypot(centro.x - 3, centro.y - 2.15) - 1.26)).toBeLessThan(0.1)
  })

  it('dal lato sbagliato si tuffa verso (2,0; 0,9)', () => {
    const { a, inclinazione } = pianificaPortiere('rigori', scelte, verso(-3, 0.4))
    expect(a.x).toBeCloseTo(0.74, 2)
    expect(0.95 + 2 / Math.tan(inclinazione)).toBeCloseTo(0.9, 9)
  })

  it('accelera a 80 m/s² dopo il ritardo e completa la posa in 0,2 s', () => {
    const piano = pianificaPortiere('rigori', scelte, verso(3, 0.4))
    const spazio = (t: number) => distanza(portiereAl(piano, t).centro, scelte.posizione)
    expect(spazio(0.04)).toBe(0)
    expect(spazio(0.09)).toBeCloseTo(0.1, 9)
    // 6 m/s dopo 0,075 s, in 0,225 m; poi velocità costante
    expect(spazio(0.215)).toBeCloseTo(0.225 + 0.1 * 6, 9)
    const lunghezza = (t: number) => distanza(portiereAl(piano, t).capsula.a, portiereAl(piano, t).centro)
    expect(lunghezza(0.23)).toBeLessThan(1.39)
    expect(lunghezza(0.24)).toBeCloseTo(1.4, 9)
  })

  it('al centro alza le braccia: capsula verticale di raggio 0,30 m, da 0,1 a 2,3 m', () => {
    const piano = pianificaPortiere('rigori', { ...scelte, zonaCasuale: 'centro' }, verso(0.6, 0.4))
    const { capsula } = portiereAl(piano, 2)
    expect(capsula.raggio).toBeCloseTo(0.3, 9)
    expect(capsula.da.x).toBeCloseTo(0.6, 9)
    expect(capsula.a.x).toBeCloseTo(0.6, 9)
    expect([capsula.da.y, capsula.a.y]).toEqual([expect.closeTo(0.1, 9), expect.closeTo(2.3, 9)])
  })

  it('la probabilità di lettura sale da 0 a 0,55 tra 0,42 e 0,72 s di volo', () => {
    // La lettura riesce se il valore estratto è sotto la probabilità; la zona casuale è l'altra.
    const legge = (lettura: number, tempo: number) =>
      pianificaPortiere('rigori', { ...scelte, lettura }, verso(-3, tempo)).zona === 'sinistra'
    expect(legge(0, 0.38)).toBe(false)
    expect(legge(0.54, 0.8)).toBe(true)
    expect(legge(0.56, 0.8)).toBe(false)
    // A metà intervallo circa metà del massimo; l'aria allunga il volo di circa il 5%.
    expect(legge(0.22, 0.56)).toBe(true)
    expect(legge(0.4, 0.56)).toBe(false)
  })

  it('l\'errore di mira ha deviazione standard 0,15 m per asse e il ritardo va da 0,02 a 0,06 s', () => {
    const portieri = Array.from({ length: 4000 }, (_, seed) => creaScenario('rigori', seed).portiere)
    for (const asse of ['x', 'y'] as const) {
      const media = portieri.reduce((s, p) => s + p.errore[asse], 0) / 4000
      const deviazione = Math.sqrt(portieri.reduce((s, p) => s + (p.errore[asse] - media) ** 2, 0) / 4000)
      expect(Math.abs(media)).toBeLessThan(0.01)
      expect(Math.abs(deviazione - 0.15)).toBeLessThan(0.007)
    }
    const ritardi = portieri.map((p) => p.ritardo)
    expect(Math.min(...ritardi)).toBeGreaterThanOrEqual(0.02)
    expect(Math.min(...ritardi)).toBeLessThan(0.0204)
    expect(Math.max(...ritardi)).toBeLessThanOrEqual(0.06)
    expect(Math.max(...ritardi)).toBeGreaterThan(0.0596)
  })
})
