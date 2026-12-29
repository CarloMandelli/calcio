import { describe, expect, it } from 'vitest'
import type { Barriera } from '../../src/avversari/barriera'
import { creaCasuale } from '../../src/comune/casuale'
import type { Comando, Vec3 } from '../../src/comune/tipi'
import type { Pallone } from '../../src/fisica/pallone'
import { contenutoEsito } from '../../src/rendering/esito'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, creaTiroDaPallone, creaVolo, istantaneaIniziale, simulaTiro, type Istantanea, type Tiro } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'

const PASSO = 1 / 240
const SEED = Array.from({ length: 300 }, (_, i) => i)
const SENZA_PORTIERE = { portiere: false }
const NULLO: Vec3 = { x: 0, y: 0, z: 0 }

/** Le tre partenze di S8.2, con il numero di giocatori atteso. */
const PARTENZE = [
  { zona: 'sinistra', partenza: { x: -9, y: 0.11, z: 22 }, quanti: 3 },
  { zona: 'centro', partenza: { x: 0, y: 0.11, z: 22 }, quanti: 4 },
  { zona: 'destra', partenza: { x: 9, y: 0.11, z: 22 }, quanti: 3 },
]

/** Coordinate di un punto rispetto al centro della barriera: `avanti` verso la porta, `lato` lungo la fila. */
function rispettoAllaBarriera({ giocatori, normale: n }: Barriera, p: Vec3) {
  const media = (asse: 'x' | 'z') => giocatori.reduce((s, g) => s + g[asse], 0) / giocatori.length
  const [dx, dz] = [p.x - media('x'), p.z - media('z')]
  return { avanti: dx * n.x + dz * n.z, lato: dz * n.x - dx * n.z }
}

/** Di quanto il pallone è dentro il giocatore più vicino. Misure scritte qui: alto 1,80 m, raggio 0,25 m. */
function dentroLaBarriera({ pallone: { posizione: p }, barriera }: Istantanea): number {
  return Math.max(
    ...barriera!.map((piedi) => {
      const y = Math.min(piedi.y + 1.55, Math.max(piedi.y + 0.25, p.y))
      return 0.36 - Math.hypot(p.x - piedi.x, p.y - y, p.z - piedi.z)
    }),
  )
}

const energia = ({ posizione, velocita: v }: Pallone) => (v.x ** 2 + v.y ** 2 + v.z ** 2) / 2 + 9.81 * posizione.y

/** Porta a termine il tiro controllando ogni passo. */
function osserva(tiro: Tiro, barriera: Barriera, caso: string) {
  let prima = tiro.istantanea()
  let lenti = 0
  let immobili = 0
  const visto = { sospeso: 0, immobile: 0, toccata: false, passaggio: null as { quota: number; piedi: number; lato: number } | null }
  while (prima.esito === null) {
    tiro.passo()
    const dopo = tiro.istantanea()
    const [a, b] = [prima.pallone.posizione, dopo.pallone.posizione]
    if (energia(dopo.pallone) > energia(prima.pallone) + 1e-9) throw new Error(`l'energia aumenta: ${caso}`)
    if (dentroLaBarriera(dopo) > 1e-9) throw new Error(`il pallone entra in un giocatore: ${caso}`)
    if (b.y < 0.11 - 1e-9) throw new Error(`il pallone entra nel terreno: ${caso}`)

    const spostamento = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
    const inAria = b.y > 0.11 + 1e-4
    lenti = inAria && spostamento / PASSO < 0.3 ? lenti + 1 : 0
    immobili = inAria && spostamento < 1e-6 ? immobili + 1 : 0
    visto.sospeso = Math.max(visto.sospeso, lenti * PASSO)
    visto.immobile = Math.max(visto.immobile, immobili)

    if (dopo.ultimoContatto === 'barriera') visto.toccata = true
    const dove = rispettoAllaBarriera(barriera, b)
    if (visto.passaggio === null && rispettoAllaBarriera(barriera, a).avanti < 0 && dove.avanti >= 0)
      visto.passaggio = { quota: b.y, piedi: dopo.barriera![0]!.y, lato: Math.abs(dove.lato) }
    prima = dopo
  }
  return { ...visto, fine: prima }
}

describe('S6.3 posizione della barriera', () => {
  function controlla(partenza: Vec3, { giocatori, normale, palo }: Barriera) {
    const centro = {
      x: giocatori.reduce((s, g) => s + g.x, 0) / giocatori.length,
      z: giocatori.reduce((s, g) => s + g.z, 0) / giocatori.length,
    }
    const [dx, dz] = [centro.x - partenza.x, centro.z - partenza.z]
    expect(Math.hypot(dx, dz)).toBeCloseTo(9.15, 9)
    // Il centro è sulla linea tra il pallone e il palo, e la fila le è perpendicolare.
    const [px, pz] = [palo * 3.66 - partenza.x, -partenza.z]
    expect((dx * pz - dz * px) / Math.hypot(px, pz)).toBeCloseTo(0, 9)
    expect(dx * px + dz * pz).toBeGreaterThan(0)
    expect(Math.hypot(normale.x, normale.y, normale.z)).toBeCloseTo(1, 12)
    giocatori.slice(1).forEach((g, i) => {
      const [fx, fz] = [g.x - giocatori[i]!.x, g.z - giocatori[i]!.z]
      expect(Math.hypot(fx, fz)).toBeCloseTo(0.5, 9)
      expect(fx * px + fz * pz).toBeCloseTo(0, 9)
    })
    for (const { y } of giocatori) expect(y).toBe(0)
  }

  it('dalle partenze estratte: 9,15 m, palo più vicino, 3 giocatori ai lati e 4 al centro', () => {
    const paliAlCentro = { '-1': 0, '1': 0 }
    for (const seed of SEED) {
      const { partenza, barriera } = creaScenario('punizioni', seed)
      controlla(partenza, barriera)
      const centrale = Math.abs(partenza.x) <= 3
      expect(barriera.giocatori).toHaveLength(centrale ? 4 : 3)
      if (centrale) paliAlCentro[barriera.palo]++
      else expect(barriera.palo).toBe(Math.sign(partenza.x))
    }
    // Al centro il palo dipende dal seed
    expect(paliAlCentro['-1']).toBeGreaterThan(25)
    expect(paliAlCentro['1']).toBeGreaterThan(25)
  })

  it.each([
    { x: -12, quanti: 3, palo: -1 },
    { x: -3.001, quanti: 3, palo: -1 },
    { x: -3, quanti: 4, palo: null },
    { x: 0, quanti: 4, palo: null },
    { x: 3, quanti: 4, palo: null },
    { x: 3.001, quanti: 3, palo: 1 },
    { x: 9, quanti: 3, palo: 1 },
  ])('con una partenza fissa in x = $x conta la partenza, non la zona estratta', ({ x, quanti, palo }) => {
    const partenza = { x, y: 0.11, z: 22 }
    const pali = new Set<number>()
    for (const seed of SEED) {
      const { barriera } = creaScenario('punizioni', seed, partenza)
      controlla(partenza, barriera)
      expect(barriera.giocatori).toHaveLength(quanti)
      pali.add(barriera.palo)
    }
    expect([...pali].sort()).toEqual(palo === null ? [-1, 1] : [palo])
  })

  it('i giocatori sono alti 1,80 m e larghi 0,50 m: un pallone teso passa solo oltre 0,11 m dal bordo', () => {
    const { barriera } = creaScenario('punizioni', 0, PARTENZE[1]!.partenza)
    const n = barriera.normale
    const tocca = (g: Vec3, y: number, lato: number) => {
      const posizione = { x: g.x - n.x * 0.5 - n.z * lato, y, z: g.z - n.z * 0.5 + n.x * lato }
      const tiro = creaTiroDaPallone({ posizione, velocita: { x: n.x * 30, y: 0, z: n.z * 30 }, effetto: NULLO }, null, {
        ...barriera,
        ritardo: 10,
      })
      for (let i = 0; i < 8; i++) tiro.passo()
      return tiro.istantanea().ultimoContatto === 'barriera'
    }
    // In 0,5 m, a 30 m/s, il pallone scende di 1,4 mm.
    for (const g of barriera.giocatori) {
      expect(tocca(g, 1.905, 0)).toBe(true)
      expect(tocca(g, 1.915, 0)).toBe(false)
    }
    expect(tocca(barriera.giocatori[0]!, 1, -0.355)).toBe(true)
    expect(tocca(barriera.giocatori[0]!, 1, -0.365)).toBe(false)
    expect(tocca(barriera.giocatori[3]!, 1, 0.355)).toBe(true)
    expect(tocca(barriera.giocatori[3]!, 1, 0.365)).toBe(false)
  })
})

describe('Estrazioni dello scenario', () => {
  it('palo, ritardo e altezza sono sempre i valori 4-6, anche con partenza fissa o zona laterale', () => {
    for (const seed of SEED) {
      const casuale = creaCasuale(seed)
      const [, , , palo, ritardo, altezza] = Array.from({ length: 6 }, casuale) as [number, number, number, number, number, number]
      for (const partenza of [undefined, ...PARTENZE.map((p) => p.partenza)]) {
        const { barriera } = creaScenario('punizioni', seed, partenza)
        expect(barriera.ritardo).toBeCloseTo(0.3 * ritardo, 12)
        expect(barriera.altezza).toBeCloseTo(0.3 + 0.2 * altezza, 12)
        if (barriera.giocatori.length === 4) expect(barriera.palo).toBe(palo < 0.5 ? -1 : 1)
      }
    }
  })

  it('le partenze sono quelle della #12', () => {
    const attese = [
      { x: -0.41287848399952054, y: 0.11, z: 20.48611643584445 },
      { x: 2.2734948322176933, y: 0.11, z: 24.343983734957874 },
      { x: -2.4066496761515737, y: 0.11, z: 20.11205329350196 },
      { x: -9.635933429002762, y: 0.11, z: 20.737110818037763 },
      { x: 7.738052175845951, y: 0.11, z: 23.39802407240495 },
    ]
    attese.forEach((attesa, seed) => {
      const { partenza } = creaScenario('punizioni', seed)
      for (const asse of ['x', 'y', 'z'] as const) expect(partenza[asse], `seed ${seed}, ${asse}`).toBeCloseTo(attesa[asse], 12)
    })
  })

  it('lo scenario non conserva la zona', () => {
    expect(Object.keys(creaScenario('punizioni', 0)).sort()).toEqual(['barriera', 'modalita', 'partenza', 'portiere', 'seed'])
    expect(Object.keys(creaScenario('punizioni', 0).barriera).sort()).toEqual(['altezza', 'giocatori', 'normale', 'palo', 'ritardo'])
  })
})

describe('S6.5 S6.6 barriera ferma, poi il salto', () => {
  const comando: Comando = { u: 0, v: 0, potenza: 0.1 }

  it('prima del tiro i piedi sono a terra al loro posto; nei rigori la barriera è null', () => {
    for (const seed of SEED) {
      const scenario = creaScenario('punizioni', seed)
      expect(istantaneaIniziale(scenario).barriera).toEqual(scenario.barriera.giocatori)
      expect(creaTiro(scenario, comando, SENZA_PORTIERE).istantanea().barriera).toEqual(scenario.barriera.giocatori)
    }
    const rigore = creaScenario('rigori', 0)
    expect(istantaneaIniziale(rigore).barriera).toBeNull()
    expect(creaTiro(rigore, comando).istantanea().barriera).toBeNull()
  })

  it('salta una volta sola entro 0,3 s, sale di 0,3-0,5 m, poi resta a terra; i giocatori non si spostano di lato', () => {
    const altezze: number[] = []
    const ritardi: number[] = []
    for (const seed of SEED) {
      const scenario = creaScenario('punizioni', seed)
      // Un pallone altissimo e lontano: il tiro dura abbastanza da vedere tutto il salto.
      const tiro = creaTiroDaPallone({ posizione: { x: 0, y: 1, z: 1 }, velocita: { x: 0, y: 20, z: 0 }, effetto: NULLO }, null, scenario.barriera)
      const quote: number[] = []
      for (let i = 0; i < 300; i++) {
        tiro.passo()
        const piedi = tiro.istantanea().barriera!
        for (const [k, { x, y, z }] of piedi.entries()) {
          const g = scenario.barriera.giocatori[k]!
          expect([x, z]).toEqual([g.x, g.z])
          expect(y).toBe(piedi[0]!.y)
        }
        quote.push(piedi[0]!.y)
      }
      const primo = quote.findIndex((y) => y > 0)
      const cima = Math.max(...quote)
      const ricaduta = quote.findIndex((y, i) => i > primo && y === 0)
      expect(primo * PASSO).toBeLessThanOrEqual(0.3)
      expect(cima).toBeGreaterThan(0.3 - 1e-3)
      expect(cima).toBeLessThanOrEqual(0.5)
      // Moto balistico: in aria per 2 · √(2h/g)
      expect(Math.abs((ricaduta - primo) * PASSO - 2 * Math.sqrt((2 * scenario.barriera.altezza) / 9.81))).toBeLessThan(2 * PASSO)
      expect(quote.slice(ricaduta).every((y) => y === 0)).toBe(true)
      altezze.push(cima)
      ritardi.push(primo * PASSO)
    }
    expect(Math.min(...altezze)).toBeLessThan(0.31)
    expect(Math.max(...altezze)).toBeGreaterThan(0.49)
    expect(Math.min(...ritardi)).toBeLessThan(0.02)
    expect(Math.max(...ritardi)).toBeGreaterThan(0.28)
  })

  it('tra un passo e l\'altro i piedi sono sul segmento che unisce le due posizioni', () => {
    const scenario = creaScenario('punizioni', 3)
    const crea = () => creaTiro(scenario, comando, SENZA_PORTIERE)
    const tiro = crea()
    const passi: Istantanea[] = []
    for (let i = 0; i <= 160; i++) {
      passi.push(tiro.istantanea())
      tiro.passo()
    }
    const volo = creaVolo(crea())
    const secondi = 0.0071
    let inAria = 0
    for (let i = 1; i <= 80; i++) {
      const { barriera } = volo.avanza(secondi)
      // Il disegno segue la simulazione con un passo di ritardo
      const passo = (i * secondi) / PASSO - 1
      const [a, b] = [passi[Math.floor(passo)]!.barriera!, passi[Math.floor(passo) + 1]!.barriera!]
      expect(barriera).toHaveLength(a.length)
      barriera!.forEach((piedi, k) => {
        for (const asse of ['x', 'y', 'z'] as const)
          expect(piedi[asse]).toBeCloseTo(a[k]![asse] + (b[k]![asse] - a[k]![asse]) * (passo - Math.floor(passo)), 9)
      })
      if (barriera![0]!.y > 0) inAria++
    }
    expect(inAria).toBeGreaterThan(20)
  })
})

describe('Opzioni portiere e barriera', () => {
  const scenario = creaScenario('punizioni', 0, PARTENZE[1]!.partenza)
  const contro = comandiGriglia().find((c) => simulaTiro(scenario, c, SENZA_PORTIERE).ultimoContatto === 'barriera')!

  it('barriera omessa vale true; con false sparisce dal tiro e lo scenario resta uguale', () => {
    const copia = structuredClone(scenario)
    expect(simulaTiro(scenario, contro, { portiere: false, barriera: true })).toEqual(simulaTiro(scenario, contro, SENZA_PORTIERE))
    expect(simulaTiro(scenario, contro, { portiere: false, barriera: undefined })).toEqual(simulaTiro(scenario, contro, SENZA_PORTIERE))
    expect(creaTiro(scenario, contro, { portiere: false, barriera: false }).istantanea().barriera).toBeNull()
    expect(simulaTiro(scenario, contro, { portiere: false, barriera: false }).ultimoContatto).not.toBe('barriera')
    expect(scenario).toEqual(copia)
  })

  it('togliere la barriera non toglie il portiere: nelle punizioni resta l\'errore della #14', () => {
    expect(() => creaTiro(scenario, contro, { barriera: false })).toThrow('#14')
    expect(() => creaTiro(scenario, contro, {})).toThrow('#14')
  })

  it('nei rigori portiere omesso vale true e la barriera non ha effetto', () => {
    for (let seed = 0; seed < 20; seed++) {
      const rigore = creaScenario('rigori', seed)
      const c = { u: 0.4, v: -0.2, potenza: 0.6 }
      const atteso = simulaTiro(rigore, c)
      for (const opzioni of [{}, { portiere: true }, { barriera: false }, { barriera: true }])
        expect(simulaTiro(rigore, c, opzioni)).toEqual(atteso)
      expect(creaTiro(rigore, c, { barriera: false }).istantanea().portiere).not.toBeNull()
      expect(creaTiro(rigore, c, { portiere: false }).istantanea().portiere).toBeNull()
    }
  })
})

describe.each(PARTENZE)('Griglia di S8 con la barriera, seed 0-9, partenza $zona', ({ zona, partenza, quanti }) => {
  const tiri = () =>
    Array.from({ length: 10 }, (_, seed) => {
      const scenario = creaScenario('punizioni', seed, partenza)
      return comandiGriglia().map((c) => ({
        seed,
        ...osserva(creaTiro(scenario, c, SENZA_PORTIERE), scenario.barriera, `seed ${seed}, ${JSON.stringify(c)}`),
      }))
    }).flat()

  it('S4.7 S6.6 S6.8 S7.1 S7.2 contatti, passaggi ed esiti', () => {
    const visti = tiri()
    const puliti = visti.filter((t) => t.passaggio !== null && !t.toccata)
    // Il passaggio è davanti ai giocatori, non di fianco.
    const nellaFila = puliti.filter(({ passaggio }) => passaggio!.lato < quanti * 0.25)

    // S6.6 sotto i piedi
    expect(nellaFila.filter(({ passaggio: p }) => p!.quota + 0.11 <= p!.piedi).length).toBeGreaterThan(0)
    // S6.8 con ogni seed almeno un gol senza toccarla, e in tutto almeno uno sopra le teste
    for (let seed = 0; seed < 10; seed++)
      expect(puliti.filter((t) => t.seed === seed && t.fine.esito === 'Gol').length, `seed ${seed}`).toBeGreaterThan(0)
    expect(nellaFila.filter(({ passaggio: p, fine }) => fine.esito === 'Gol' && p!.quota > p!.piedi + 1.8).length).toBeGreaterThan(0)

    // S7.1 e S7.2
    for (const { fine } of visti)
      if (fine.esito !== 'Gol') expect(fine.ultimoContatto).toBe({ Parata: 'portiere', Barriera: 'barriera', Palo: 'palo', Fuori: null }[fine.esito!])
    expect(visti.filter(({ fine }) => fine.esito === 'Barriera').length).toBeGreaterThan(100)
    if (zona === 'centro')
      expect(visti.filter(({ fine }) => fine.esito === 'Gol' && fine.ultimoContatto === 'barriera').length).toBeGreaterThan(0)

    // S7.3 e nessun pallone bloccato
    expect(Math.max(...visti.map(({ fine }) => fine.tempo))).toBeLessThanOrEqual(6)
    expect(Math.max(...visti.map((t) => t.sospeso))).toBeLessThanOrEqual(0.1)
    expect(Math.max(...visti.map((t) => t.immobile))).toBeLessThanOrEqual(5)
  })
})

/** Avanza fino al primo tocco e dice quanti passi sono serviti; un pallone che non tocca nulla è un errore. */
function avanzaFinoAlTocco(tiro: Tiro): number {
  for (let passi = 1; passi <= 240; passi++) {
    tiro.passo()
    if (tiro.istantanea().ultimoContatto !== null) return passi
  }
  throw new Error('Il pallone non tocca nulla in un secondo')
}

describe('Contatti con un pallone preparato', () => {
  const { barriera } = creaScenario('punizioni', 0, PARTENZE[1]!.partenza)
  const n = barriera.normale
  /** Barriera che resta a terra o che salta subito. */
  const ferma: Barriera = { ...barriera, ritardo: 10 }
  const salta: Barriera = { ...barriera, ritardo: 0, altezza: 0.5 }
  /** Il salto dura 0,64 s: qui è già in discesa. */
  const ricade: Barriera = { ...salta, ritardo: -0.5 }
  /** Punto a `avanti` metri dal piano dei giocatori, verso la porta, e a `lato` dal giocatore `k`. */
  const presso = (k: number, avanti: number, y: number, lato = 0): Vec3 => {
    const g = barriera.giocatori[k]!
    return { x: g.x + n.x * avanti - n.z * lato, y, z: g.z + n.z * avanti + n.x * lato }
  }
  const verso = (avanti: number, y: number, lato = 0): Vec3 => ({ x: n.x * avanti - n.z * lato, y, z: n.z * avanti + n.x * lato })

  it('S4.7 in pieno petto: restituzione 0,30, tangente × 0,3, effetto azzerato', () => {
    const tiro = creaTiroDaPallone({ posizione: presso(1, -0.42, 1), velocita: verso(20, 0, 4), effetto: { x: 1, y: 30, z: 2 } }, null, ferma)
    avanzaFinoAlTocco(tiro)
    const { velocita: v, effetto, posizione } = tiro.istantanea().pallone
    expect(effetto).toEqual(NULLO)
    // La normale è quella del corpo tondo nel punto del tocco.
    const g = barriera.giocatori[1]!
    const [nx, nz] = [(posizione.x - g.x) / 0.36, (posizione.z - g.z) / 0.36]
    const prima = verso(20, 0, 4)
    const vn = prima.x * nx + prima.z * nz
    expect(v.x * nx + v.z * nz).toBeCloseTo(-0.3 * vn, 1)
    expect(v.z * nx - v.x * nz).toBeCloseTo(0.3 * (prima.z * nx - prima.x * nz), 1)
  })

  it.each([
    { lato: 0.2, verso: 'il vicino', segno: 1 },
    { lato: 0.3, verso: 'il giocatore', segno: -1 },
  ])('se in un passo ne tocca due vale il primo: a $lato m dal primo della coppia rimbalza verso $verso', ({ lato, segno }) => {
    // Il più vicino si tocca a 0,30 m dal piano, l'altro a 0,20 m: il passo li attraversa entrambi.
    const tiro = creaTiroDaPallone({ posizione: presso(1, -0.31, 1, lato), velocita: verso(30, 0), effetto: NULLO }, null, ferma)
    tiro.passo()
    const { pallone, ultimoContatto } = tiro.istantanea()
    expect(ultimoContatto).toBe('barriera')
    expect((pallone.velocita.z * n.x - pallone.velocita.x * n.z) * segno).toBeGreaterThan(1)
    expect(dentroLaBarriera(tiro.istantanea())).toBeLessThanOrEqual(1e-9)
  })

  it('S7.2 tra due giocatori il pallone non passa e non finisce in quello vicino', () => {
    for (const lato of [0.1, 0.2, 0.25, 0.3, 0.4]) {
      const pallone = { posizione: presso(1, -0.6, 1, lato), velocita: verso(25, 0), effetto: NULLO }
      const { fine } = osserva(creaTiroDaPallone(pallone, null, ferma), ferma, `lato ${lato}`)
      expect(fine).toMatchObject({ esito: 'Barriera', ultimoContatto: 'barriera', uscita: null })
    }
  })

  it.each([
    { caso: 'sale sotto il pallone', b: salta, posizione: presso(1, 0.02, 1.92), velocita: verso(0, 0.5), atteso: 1 },
    { caso: 'sale sotto il pallone, dal lato del tiratore', b: salta, posizione: presso(1, -0.02, 1.92), velocita: verso(0, 0.5), atteso: -1 },
    { caso: 'ricade sul pallone a terra', b: ricade, posizione: presso(1, 0.03, 0.11, 0.2), velocita: verso(0.6, 0), atteso: 1 },
  ])('S4.7 un giocatore che $caso lo sposta solo in orizzontale, dal suo lato', ({ b, posizione, velocita, atteso }) => {
    const con = creaTiroDaPallone({ posizione, velocita, effetto: NULLO }, null, b)
    const senza = creaTiroDaPallone({ posizione, velocita, effetto: NULLO })
    expect(dentroLaBarriera(con.istantanea())).toBeLessThan(0)
    const passi = avanzaFinoAlTocco(con)
    for (let i = 0; i < passi; i++) senza.passo()
    const [a, z] = [con.istantanea(), senza.istantanea()]
    expect(a.pallone.posizione.y).toBe(z.pallone.posizione.y)
    expect(a.pallone.velocita).toEqual(z.pallone.velocita)
    const spinta = [a.pallone.posizione.x - z.pallone.posizione.x, a.pallone.posizione.z - z.pallone.posizione.z] as const
    expect((spinta[0] * n.x + spinta[1] * n.z) * atteso).toBeGreaterThan(0)
    expect(spinta[1] * n.x - spinta[0] * n.z).toBeCloseTo(0, 9)
    expect(dentroLaBarriera(a)).toBeLessThanOrEqual(1e-9)
  })

  it('S4.7 e S7.3 palloni lenti e veloci attorno ai giocatori: mai dentro, mai più energia, mai sospesi', () => {
    const casuale = creaCasuale(13)
    const tra = (minimo: number, massimo: number) => minimo + (massimo - minimo) * casuale()
    let toccati = 0
    for (let i = 0; i < 6000; i++) {
      const s = i % 2 ? 2 : 20
      const b: Barriera = { ...barriera, ritardo: tra(-0.7, 0.3), altezza: tra(0.3, 0.5) }
      const pallone = {
        posizione: presso(i % 4, tra(-0.6, 0.6), tra(0.11, 2.6), tra(-0.45, 0.45)),
        velocita: { x: tra(-s, s), y: tra(-s, s) / 2, z: tra(-s, s) },
        effetto: { x: tra(-40, 40), y: tra(-40, 40), z: tra(-40, 40) },
      }
      const tiro = creaTiroDaPallone(pallone, null, b)
      if (dentroLaBarriera(tiro.istantanea()) > 0) continue
      const caso = JSON.stringify({ pallone, ritardo: b.ritardo, altezza: b.altezza })
      const { sospeso, immobile, toccata } = osserva(tiro, b, caso)
      expect(sospeso, caso).toBeLessThanOrEqual(0.1)
      expect(immobile, caso).toBeLessThanOrEqual(5)
      if (toccata) toccati++
    }
    expect(toccati).toBeGreaterThan(500)
  })
})

it('S7.2 riquadro di "Barriera" (design §7): titolo, frase e icona con tre sagome', () => {
  const contenuto = contenutoEsito('Barriera', null)
  expect(contenuto).toContain('<p class="titolo">Barriera</p><p class="frase">La barriera ha deviato il pallone.</p>')
  expect(contenuto.match(/<circle /g)).toHaveLength(3)
})
