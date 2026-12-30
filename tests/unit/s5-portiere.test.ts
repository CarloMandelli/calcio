import { describe, expect, it } from 'vitest'
import { estraiPortiere, mira, pianificaPortiere, portiereAl, type SceltePortiere } from '../../src/avversari/portiere'
import { creaCasuale } from '../../src/comune/casuale'
import type { Comando, Vec3 } from '../../src/comune/tipi'
import { lancia } from '../../src/fisica/lancio'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, simulaTiro, type Istantanea } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'
import { pianoPer, zonaScelta } from '../supporto/portiere'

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

/** Zona scelta con quel seed. */
const zonaCon = (seed: number, c: Comando) => zonaScelta(pianoPer(creaScenario('rigori', seed), c))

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
        // Il massimo, non quello a 0,3 s: chi resta al centro si abbassa e poi sale, e ripassa da dov'era
        const spostamento = Math.max(...viste.map(({ portiere }) => distanza(portiere!.centro, viste[0]!.portiere!.centro)))
        expect(spostamento, `seed ${seed}, ${JSON.stringify(c)}`).toBeGreaterThan(0.05)
        zone.add(zonaCon(seed, c))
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
      for (const seed of SEED) conta[zonaCon(seed, c)]++
      for (const [zona, volte] of Object.entries(conta))
        expect(volte, `${zona} con ${JSON.stringify(c)}`).toBeGreaterThanOrEqual(30)
    }
  })

  it('su tutti i 770 tiri della griglia ogni zona esce almeno 30 volte su 300 seed', () => {
    const scelte = SEED.map((seed) => creaScenario('rigori', seed).portiere).sort((a, b) => a.lettura - b.lettura)
    for (const c of comandiGriglia()) {
      const { partenza } = creaScenario('rigori', 0)
      const pallone = lancia('rigori', partenza, c)
      const zona = (s: SceltePortiere) => zonaScelta(pianificaPortiere('rigori', s, pallone))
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
      SEED.filter((seed) => zonaCon(seed, { u: 0, v: 0, potenza }) === 'centro').length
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
      expect(chiamate).toBe(6)
      for (const n of [scelte.lettura, scelte.errore.x, scelte.errore.y, scelte.ritardo, scelte.tempismo]) expect(Number.isFinite(n)).toBe(true)
      expect(['sinistra', 'centro', 'destra']).toContain(scelte.zonaCasuale)
    }
  })

  it('l\'ordine è lettura, zona casuale, due valori per l\'errore di mira, ritardo, tempismo', () => {
    for (const seed of SEED) {
      const casuale = creaCasuale(seed)
      const [lettura, zona, a, b, r, tempismo] = [casuale(), casuale(), casuale(), casuale(), casuale(), casuale()]
      const ampiezza = Math.sqrt(-2 * Math.log(1 - a))
      const scelte = creaScenario('rigori', seed).portiere
      expect(scelte.lettura).toBe(lettura)
      expect(scelte.zonaCasuale).toBe(['sinistra', 'centro', 'destra'][Math.floor(zona * 3)])
      expect(scelte.errore.x).toBeCloseTo(ampiezza * Math.cos(2 * Math.PI * b), 12)
      expect(scelte.errore.y).toBeCloseTo(ampiezza * Math.sin(2 * Math.PI * b), 12)
      expect(scelte.ritardo).toBeCloseTo(0.02 + 0.04 * r, 12)
      expect(scelte.tempismo).toBe(tempismo)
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
    tempismo: 0.15,
  }
  /** Pallone che parte dall'altezza del corpo e arriva a `x` e `y` in circa `tempo` secondi. */
  const verso = (x: number, tempo: number, y = 0.95) => ({
    posizione: { x, y: 0.95, z: 11 },
    velocita: { x: 0, y: (9.81 * tempo) / 2 + (y - 0.95) / tempo, z: -11 / tempo },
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
    const { centro } = portiereAl(pianificaPortiere('rigori', scelte, verso(3, 0.4, 2.15)), 2)
    expect(centro.y).toBeGreaterThan(1.4)
    expect(Math.abs(Math.hypot(centro.x - 3, centro.y - 2.15) - 1.26)).toBeLessThan(0.1)
  })

  it('dal lato sbagliato si tuffa verso (2,0; 0,9)', () => {
    const { a, inclinazione } = pianificaPortiere('rigori', scelte, verso(-3, 0.4))
    expect(a.x).toBeCloseTo(0.74, 2)
    expect(0.95 + 2 / Math.tan(inclinazione)).toBeCloseTo(0.9, 9)
  })

  it.each([0.4, 0.8])('con %f s di volo accelera a 80 m/s² dall\'inizio del tuffo e completa la posa in 0,2 s', (tempo) => {
    const piano = pianificaPortiere('rigori', scelte, verso(3, tempo))
    // Secondi dall'inizio del tuffo
    const visto = (t: number) => portiereAl(piano, piano.inizioTuffo + t)
    const spazio = (t: number) => distanza(visto(t).centro, visto(0).centro)
    expect(spazio(0)).toBe(0)
    expect(spazio(0.05)).toBeCloseTo(0.1, 9)
    // 6 m/s dopo 0,075 s, in 0,225 m; poi velocità costante
    expect(spazio(0.175)).toBeCloseTo(0.225 + 0.1 * 6, 9)
    const lunghezza = (t: number) => distanza(visto(t).capsula.a, visto(t).centro)
    expect(lunghezza(0.19)).toBeLessThan(1.39)
    expect(lunghezza(0.2)).toBeCloseTo(1.4, 9)
  })

  it('la preparazione abbassa il centro di 0,12 m in 0,15 s, a base ferma, e poi aspetta', () => {
    const piano = pianificaPortiere('rigori', scelte, verso(3, 1.2))
    expect(piano.inizioTuffo).toBeGreaterThan(0.5)
    // Legge q² (3 − 2q): a un terzo 7/27, a metà 1/2
    for (const [t, quota] of [[0.04, 0], [0.09, 7 / 27], [0.115, 0.5], [0.19, 1], [0.3, 1], [piano.inizioTuffo, 1]] as const) {
      const { centro, capsula, posa, preparazione } = portiereAl(piano, t)
      expect(preparazione).toBeCloseTo(quota, 9)
      expect(posa).toBe(0)
      expect(centro).toEqual({ x: 0, y: expect.closeTo(0.95 - 0.12 * quota, 9), z: 0 })
      expect(capsula).toEqual({
        da: { x: 0, y: expect.closeTo(0.15, 9), z: 0 },
        a: { x: 0, y: expect.closeTo(1.9 - 0.24 * quota, 9), z: 0 },
        raggio: 0.2,
      })
    }
  })

  it('il tuffo parte dalla piega raggiunta, anche parziale, e la preparazione torna a 0 con la posa', () => {
    // Volo di 0,40 s: il tuffo comincia prima di essersi piegato del tutto
    const piano = pianificaPortiere('rigori', scelte, verso(3, 0.4))
    const raggiunta = portiereAl(piano, piano.inizioTuffo).preparazione
    expect(raggiunta).toBeGreaterThan(0.1)
    expect(raggiunta).toBeLessThan(0.9)
    for (const posa of [0.25, 0.5, 1]) {
      const visto = portiereAl(piano, piano.inizioTuffo + 0.2 * posa + 1e-12)
      expect(visto.posa).toBeCloseTo(posa, 9)
      expect(visto.preparazione).toBeCloseTo(raggiunta * (1 - posa), 9)
    }
  })

  /** Piano verso un punto e un istante di arrivo esatti. */
  const pianoEsatto = (tempo: number, altre: Partial<SceltePortiere>, x = 3) =>
    pianificaPortiere('rigori', { ...scelte, ...altre }, verso(x, tempo), { punto: { x, y: 0.95, z: 0 }, tempo })

  it.each([
    // Mai in ritardo da 0,15 in su: prima dell'arrivo, uniforme tra 0 e 0,12 s
    { tempismo: 0.15, volo: 1, scarto: 0 },
    { tempismo: 0.575, volo: 1, scarto: -0.06 },
    { tempismo: 1, volo: 1, scarto: -0.12 },
    // Sotto, dopo l'arrivo, tra 0,05 e 0,06 s
    { tempismo: 0, volo: 1, scarto: 0.05 },
    { tempismo: 0.075, volo: 1, scarto: 0.055 },
    { tempismo: 0.1499999, volo: 0.6, scarto: 0.06 },
    // Sui tiri forti il ritardo sale da 0 a 0,42 s di volo al valore pieno a 0,60
    { tempismo: 0, volo: 0.51, scarto: 0.025 },
    { tempismo: 0, volo: 0.42, scarto: 0 },
  ])('tempismo $tempismo, volo $volo s: il tuffo finisce $scarto s dopo l\'arrivo', ({ tempismo, volo, scarto }) => {
    const { inizioTuffo, da, a } = pianoEsatto(volo, { tempismo })
    // Dalla posizione piegata a quella finale: 0,075 s per i primi 0,225 m, poi 6 m/s
    const durata = 0.075 + (Math.hypot(a.x - da.x, a.y - da.y + 0.12) - 0.225) / 6
    expect(durata).toBeGreaterThan(0.2)
    expect(inizioTuffo + durata - volo).toBeCloseTo(scarto, 6)
  })

  it('un tuffo corto dura comunque 0,2 s, il tempo di completare la posa', () => {
    expect(pianoEsatto(1, { zonaCasuale: 'centro' }, 0).inizioTuffo).toBeCloseTo(0.8, 9)
  })

  it('il tuffo non comincia prima del ritardo, e da 0,70 a 0,80 s di volo nemmeno prima della preparazione', () => {
    // Un bersaglio irraggiungibile in tempo: conta solo il primo istante possibile
    const lontano = { posizione: { x: -6, y: 0.95, z: 0 } }
    for (const [volo, minimo] of [[0.5, 0], [0.7, 0], [0.75, 0.075], [0.8, 0.15], [1, 0.15]] as const)
      expect(pianoEsatto(volo, lontano).inizioTuffo).toBeCloseTo(0.04 + minimo, 9)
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

  it('l\'errore di mira vale 0,16 m per deviazione standard, in orizzontale fino a 0,28 m oltre 2,5 m', () => {
    const scarto = (x: number, errore: { x: number; y: number }) => {
      const punto = mira({ x, y: 1.2, z: 0 }, errore)
      return { x: expect.closeTo(punto.x - x, 9), y: expect.closeTo(punto.y - 1.2, 9) }
    }
    for (const lato of [-1, 1]) {
      expect({ x: 0.16, y: -0.16 }).toEqual(scarto(0, { x: 1, y: -1 }))
      expect({ x: 0.16, y: 0.16 }).toEqual(scarto(lato, { x: 1, y: 1 }))
      expect({ x: -0.22, y: 0.08 }).toEqual(scarto(1.75 * lato, { x: -1, y: 0.5 }))
      expect({ x: 0.28, y: 0 }).toEqual(scarto(2.5 * lato, { x: 1, y: 0 }))
      expect({ x: 0.28, y: 0 }).toEqual(scarto(3.2 * lato, { x: 1, y: 0 }))
    }
    // Più lungo di 0,50 m si accorcia senza cambiare direzione
    expect({ x: 0.3, y: 0.4 }).toEqual(scarto(0, { x: 0.6 / 0.16, y: 0.8 / 0.16 }))
  })

  it('la mira che supera i limiti rientra di altrettanto', () => {
    const vicino = (x: number, y: number) => ({ x: expect.closeTo(x, 9), y: expect.closeTo(y, 9) })
    for (const lato of [-1, 1]) expect(mira({ x: 3.7 * lato, y: 1, z: 0 }, { x: lato, y: 0 })).toEqual(vicino(3.62 * lato, 1))
    expect(mira({ x: 0, y: 0.11, z: 0 }, { x: 0, y: -1 })).toEqual(vicino(0, 0.35))
    expect(mira({ x: 0, y: 2.4, z: 0 }, { x: 0, y: 1 })).toEqual(vicino(0, 2.44))
    // Anche per un arrivo lontanissimo il punto resta nei limiti, vicino al palo dalla parte del pallone (S5.15)
    for (const lato of [-1, 1])
      for (const lontano of [4, 6.3, 8, 12])
        for (const errore of [-3, 0, 3]) {
          const punto = mira({ x: lontano * lato, y: 6, z: 0 }, { x: errore, y: 0 })
          expect(punto.x * lato).toBeGreaterThanOrEqual(3.3 - 1e-9)
          expect(punto.x * lato).toBeLessThanOrEqual(3.8)
          expect(punto.y).toBeGreaterThanOrEqual(0.15)
          expect(punto.y).toBeLessThanOrEqual(2.5)
        }
  })

  it('l\'errore di mira ha deviazione standard 1 per asse, il tempismo è uniforme e il ritardo va da 0,02 a 0,06 s', () => {
    const portieri = Array.from({ length: 4000 }, (_, seed) => creaScenario('rigori', seed).portiere)
    for (const asse of ['x', 'y'] as const) {
      const media = portieri.reduce((s, p) => s + p.errore[asse], 0) / 4000
      const deviazione = Math.sqrt(portieri.reduce((s, p) => s + (p.errore[asse] - media) ** 2, 0) / 4000)
      expect(Math.abs(media)).toBeLessThan(0.01 / 0.15)
      expect(Math.abs(deviazione - 1)).toBeLessThan(0.007 / 0.15)
    }
    // 400 attesi per decimo, deviazione standard 19
    for (let d = 0; d < 10; d++)
      expect(Math.abs(portieri.filter((p) => Math.floor(p.tempismo * 10) === d).length - 400)).toBeLessThan(80)
    const ritardi = portieri.map((p) => p.ritardo)
    expect(Math.min(...ritardi)).toBeGreaterThanOrEqual(0.02)
    expect(Math.min(...ritardi)).toBeLessThan(0.0204)
    expect(Math.max(...ritardi)).toBeLessThanOrEqual(0.06)
    expect(Math.max(...ritardi)).toBeGreaterThan(0.0596)
  })
})
