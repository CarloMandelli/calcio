import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mescola } from '../../src/comune/casuale'
import type { Comando, Modalita, Vec3 } from '../../src/comune/tipi'
import { potenzaDopo } from '../../src/gioco/potenza'
import { nastro, type PuntoNastro } from '../../src/rendering/nastro-scia'
import { creaProiezione, type Punto } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, type Contatto } from '../../src/simulazione/tiro'
import { ALTEZZA, disegnaPerFinta, LARGHEZZA } from '../supporto/canvas-finto'
import { fotogrammiScia, type FotogrammaScia } from '../supporto/scia-tiro'

const distanza = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y)
const mezzo = (a: Punto, b: Punto): Punto => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const vicini = (a: Punto, b: Punto) => distanza(a, b) < 1e-9

/** Un tratto letto dai vertici disegnati: i centri dei due capi e i vertici, da una parte e dall'altra. */
function leggi(contorni: Punto[][]) {
  const [[p1, q1, q2, p2], cuneo] = contorni as [[Punto, Punto, Punto, Punto], Punto[]?]
  const [da, a] = [mezzo(p1, p2), mezzo(q1, q2)]
  return { inizio: [p1, p2] as const, fine: [q1, q2] as const, da, a, angolo: Math.atan2(a.y - da.y, a.x - da.x), cuneo }
}
type Tratto = ReturnType<typeof leggi>

/** Gradi da `a` a `b`, positivi se sullo schermo si gira in senso orario. */
function svolta(a: Tratto, b: Tratto) {
  const gradi = ((b.angolo - a.angolo) * 180) / Math.PI
  return gradi > 180 ? gradi - 360 : gradi <= -180 ? gradi + 360 : gradi
}

/** Controlla la giunzione tra due tratti consecutivi e dice se è un rimbalzo. */
function controllaGiunzione(prima: Tratto, dopo: Tratto, caso: string): boolean {
  const gradi = svolta(prima, dopo)
  // Sul limite decide l'arrotondamento
  if (Math.abs(Math.abs(gradi) - 60) < 1e-6) return false
  if (Math.abs(gradi) < 60) {
    expect(prima.fine.every((v, i) => vicini(v, dopo.inizio[i]!)), `vertici in comune, ${caso}`).toBe(true)
    expect(dopo.cuneo, caso).toBeUndefined()
    return false
  }
  // Se gira in senso orario l'esterno è a sinistra di chi avanza: il secondo vertice
  const [punto, v1, v2, ...altri] = dopo.cuneo ?? []
  // Tornando esattamente indietro il cuneo è un segmento e i due lati si equivalgono
  const inversione = Math.abs(gradi) > 180 - 1e-6
  const esterno = (inversione ? v1 && vicini(v1, prima.fine[1]) : gradi > 0) ? 1 : 0
  expect(altri, caso).toEqual([])
  expect(punto && vicini(punto, dopo.da), `cuneo dal punto, ${caso}`).toBe(true)
  expect(vicini(v1!, prima.fine[esterno]), `cuneo fino al tratto vecchio, ${caso}`).toBe(true)
  expect(vicini(v2!, dopo.inizio[esterno]), `cuneo fino al tratto nuovo, ${caso}`).toBe(true)
  return true
}

/** Punti a partire da (100, 100): ogni passo ha direzione in gradi e lunghezza. */
function percorso(...passi: [gradi: number, lunghezza: number][]): PuntoNastro[] {
  const punti = [{ x: 100, y: 100, meta: 2 }]
  for (const [gradi, lunghezza] of passi) {
    const { x, y } = punti.at(-1)!
    const angolo = (gradi * Math.PI) / 180
    punti.push({ x: x + lunghezza * Math.cos(angolo), y: y + lunghezza * Math.sin(angolo), meta: 2 + punti.length })
  }
  return punti
}

describe('design §4 nastro della scia', () => {
  it('dritto: un rettangolo per tratto, largo quanto chiesto in ogni punto', () => {
    const punti = [
      { x: 0, y: 0, meta: 1 },
      { x: 10, y: 0, meta: 2 },
      { x: 20, y: 0, meta: 3 },
    ]
    expect(nastro(punti)).toEqual([
      { da: 0, a: 1, contorni: [[{ x: 0, y: 1 }, { x: 10, y: 2 }, { x: 10, y: -2 }, { x: 0, y: -1 }]] },
      { da: 1, a: 2, contorni: [[{ x: 10, y: 2 }, { x: 20, y: 3 }, { x: 20, y: -3 }, { x: 10, y: -2 }]] },
    ])
  })

  it.each([-59.9, -30, 30, 59.9])('svolta di %f°: due vertici in comune, di traverso alla direzione media', (gradi) => {
    const punti = percorso([0, 10], [gradi, 10])
    const [prima, dopo] = nastro(punti).map((t) => leggi(t.contorni))
    expect(controllaGiunzione(prima!, dopo!, `${gradi}°`)).toBe(false)
    const [v1, v2] = prima!.fine
    expect(distanza(v1, v2)).toBeCloseTo(2 * punti[1]!.meta, 9)
    const media = (gradi * Math.PI) / 360
    expect((v1.x - v2.x) * Math.cos(media) + (v1.y - v2.y) * Math.sin(media)).toBeCloseTo(0, 9)
  })

  it.each([-179, -120, -60.1, 60.1, 120, 179])('svolta di %f°: ogni tratto ha la propria perpendicolare e il cuneo esterno è chiuso', (gradi) => {
    const punti = percorso([20, 10], [20 + gradi, 10])
    const tratti = nastro(punti)
    const [prima, dopo] = tratti.map((t) => leggi(t.contorni))
    expect(tratti[0]!.contorni).toHaveLength(1)
    expect(controllaGiunzione(prima!, dopo!, `${gradi}°`)).toBe(true)
    for (const [tratto, [v1, v2]] of [[prima!, prima!.fine], [dopo!, dopo!.inizio]] as const) {
      expect(distanza(v1, v2)).toBeCloseTo(2 * punti[1]!.meta, 9)
      expect((v1.x - v2.x) * Math.cos(tratto.angolo) + (v1.y - v2.y) * Math.sin(tratto.angolo)).toBeCloseTo(0, 9)
    }
    // Il cuneo sta fuori dalla curva: dietro a chi riparte e davanti a chi arriva
    const verso = ({ x, y }: Punto, angolo: number) => (x - punti[1]!.x) * Math.cos(angolo) + (y - punti[1]!.y) * Math.sin(angolo)
    expect(verso(dopo!.cuneo![1]!, dopo!.angolo)).toBeLessThan(0)
    expect(verso(dopo!.cuneo![2]!, prima!.angolo)).toBeGreaterThan(0)
  })

  it('inversione esatta: nessun valore non valido', () => {
    const tratti = nastro([{ x: 0, y: 0, meta: 2 }, { x: 10, y: 0, meta: 3 }, { x: 0, y: 0, meta: 4 }])
    expect(tratti).toHaveLength(2)
    expect(tratti.flatMap((t) => t.contorni.flat()).every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))).toBe(true)
  })

  it('salta i punti a meno di 1 px dall\'ultimo tenuto, anche il più recente', () => {
    const a = (x: number) => ({ x, y: 0, meta: 2 })
    const indici = (...xs: number[]) => nastro(xs.map(a)).map(({ da, a }) => [da, a])
    // La distanza si misura dall'ultimo tenuto, non dal punto precedente
    expect(indici(0, 0.6, 1.2, 1.9, 5, 5.9)).toEqual([[0, 2], [2, 4]])
    expect(indici(0, 1, 2)).toEqual([[0, 1], [1, 2]])
    expect(indici(0, 0.4, 0.9)).toEqual([])
    expect(indici(3, 3)).toEqual([])
    expect(indici(3)).toEqual([])
    expect(indici()).toEqual([])
  })
})

type Rimbalzo = 'terra' | Contatto
type Caso = { rimbalzo: Rimbalzo; modalita: Modalita; seed: number; comando: Comando }

const CASI: Caso[] = [
  { rimbalzo: 'terra', modalita: 'rigori', seed: 0, comando: { u: -0.6, v: -0.4, potenza: 0.2 } },
  { rimbalzo: 'palo', modalita: 'rigori', seed: 9, comando: { u: -0.7, v: -0.1, potenza: 0.6 } },
  { rimbalzo: 'terra', modalita: 'punizioni', seed: 0, comando: { u: -0.6, v: -0.4, potenza: 0.2 } },
  { rimbalzo: 'palo', modalita: 'punizioni', seed: 0, comando: { u: 0.6, v: 0.3, potenza: 1 } },
  { rimbalzo: 'barriera', modalita: 'punizioni', seed: 0, comando: { u: 0.3, v: 0, potenza: 1 } },
]

/** Gli istanti in cui il pallone rimbalza contro qualcosa. */
function istantiRimbalzo(tiro: ReturnType<typeof creaTiro>, contro: Rimbalzo): number[] {
  const istanti: number[] = []
  let prima = tiro.istantanea()
  while (prima.esito === null) {
    tiro.passo()
    const dopo = tiro.istantanea()
    const toccato =
      dopo.ultimoContatto !== prima.ultimoContatto
        ? dopo.ultimoContatto
        : prima.pallone.velocita.y < 0 && dopo.pallone.velocita.y > 0 && dopo.pallone.posizione.y < 0.2 && 'terra'
    if (toccato === contro) istanti.push(dopo.tempo)
    prima = dopo
  }
  return istanti
}

describe('design §4 scia disegnata', () => {
  beforeEach(() => vi.stubGlobal('window', { devicePixelRatio: 1 }))
  afterEach(() => vi.unstubAllGlobals())

  /** I tratti della scia, dal più vecchio al più recente: a schermo sono in ordine di profondità. */
  function tratti(scenario: ReturnType<typeof creaScenario>, { istantanea, scia, tempoFine }: FotogrammaScia) {
    const forme = disegnaPerFinta(scenario, istantanea, { scia, tempoFine }).forme.filter(
      (f) => f.tipo === 'fondo' && f.colore === '#FFFFFF' && f.opacita < 1,
    )
    const letti = forme.map((f) => ({ ...leggi(f.contorni), opacita: f.opacita }))
    // Più è recente, più è opaco
    return letti.sort((a, b) => a.opacita - b.opacita)
  }

  it.each(CASI)('rimbalzo su $rimbalzo, $modalita: nastro continuo in ogni fotogramma', ({ rimbalzo, modalita, seed, comando }) => {
    const scenario = creaScenario(modalita, seed)
    const istanti = istantiRimbalzo(creaTiro(scenario, comando), rimbalzo)
    expect(istanti.length).toBeGreaterThan(0)
    const p = creaProiezione(modalita, scenario.partenza, LARGHEZZA, ALTEZZA)
    const raggio = (q: Vec3) => 0.11 * p.scala(q)
    let rimbalzi = 0
    let interi = 0
    for (const [n, fotogramma] of fotogrammiScia(scenario, comando).entries()) {
      const { scia, istantanea } = fotogramma
      const nastri = tratti(scenario, fotogramma)
      const caso = `fotogramma ${n}`
      const centri = scia.map((q) => ({ ...p.proietta(q.posizione), meta: (1 - q.eta / 0.4) * raggio(q.posizione), eta: q.eta }))
      for (const [i, tratto] of nastri.entries()) {
        expect(distanza(tratto.da, tratto.a), `lunghezza, ${caso}`).toBeGreaterThanOrEqual(1 - 1e-9)
        // Larghezza e opacità sono quelle dei punti uniti
        const [da, a] = [tratto.da, tratto.a].map((c) => centri.filter((q) => vicini(q, c)))
        const uniti = da!.flatMap((x) => a!.map((y) => [x, y] as const)).find(
          ([x, y]) => Math.abs(tratto.opacita - 0.3 * (2 - (x.eta + y.eta) / 0.4)) < 1e-9,
        )
        expect(uniti, `punti del tratto, ${caso}`).toBeDefined()
        expect(distanza(...tratto.inizio)).toBeCloseTo(2 * uniti![0].meta, 6)
        expect(distanza(...tratto.fine)).toBeCloseTo(2 * uniti![1].meta, 6)
        const prima = nastri[i - 1]
        // In volo non ci sono interruzioni; dopo, solo dove il pallone non si disegna
        if (istantanea.esito === null && prima) expect(vicini(prima.a, tratto.da), `continuo, ${caso}`).toBe(true)
        if (!prima || !vicini(prima.a, tratto.da)) continue
        const rimbalzato = controllaGiunzione(prima, tratto, caso)
        const eta = uniti![0].eta
        if (rimbalzato && istantanea.esito === null && istanti.some((t) => Math.abs(istantanea.tempo - eta - t) < 0.07)) rimbalzi++
      }
      if (istantanea.esito === null && centri.length > 2) {
        // Dal punto più vecchio fino a meno di 1 px dal pallone
        if (distanza(centri[0]!, centri.at(-1)!) < 1) continue
        interi++
        expect(vicini(nastri[0]!.da, centri[0]!), caso).toBe(true)
        expect(distanza(nastri.at(-1)!.a, centri.at(-1)!), caso).toBeLessThan(1)
      }
    }
    expect(interi).toBeGreaterThan(5)
    // La prova riguarda davvero un cambio di direzione oltre 60°
    expect(rimbalzi).toBeGreaterThan(0)
  })

  it('dove il pallone non è disegnato si interrompe, e i tratti ai lati non si uniscono', () => {
    // Fuori sopra la traversa: dietro la porta il pallone si vede solo fuori dal suo rettangolo
    const scenario = creaScenario('rigori', mescola(0, 0))
    const finale = fotogrammiScia(scenario, { u: 0.4, v: -0.5, potenza: potenzaDopo(900) }).at(-1)!.istantanea
    expect(finale.esito).toBe('Fuori')
    const posizioni = [
      { x: 2, y: 1, z: 2 },
      { x: 2.5, y: 1, z: 1 },
      { x: 3, y: 1.2, z: 0.2 },
      { x: 3.2, y: 1.2, z: -1 },
      { x: 5.5, y: 1, z: -2 },
      { x: 6, y: 1.2, z: -2.2 },
      { x: 6.5, y: 1.5, z: -2.4 },
    ]
    const scia = posizioni.map((posizione, i) => ({ posizione, eta: 0.35 - i * 0.05 }))
    const p = creaProiezione('rigori', scenario.partenza, LARGHEZZA, ALTEZZA)
    const c = posizioni.map((q) => p.proietta(q))
    const disegnati = tratti(scenario, { istantanea: finale, scia, tempoFine: 0 })
    // Manca il quarto punto, e con lui i due tratti che lo toccano
    const attesi = [[0, 1], [1, 2], [4, 5], [5, 6]] as const
    expect(disegnati).toHaveLength(attesi.length)
    attesi.forEach(([da, a], i) => {
      expect(vicini(disegnati[i]!.da, c[da]!)).toBe(true)
      expect(vicini(disegnati[i]!.a, c[a]!)).toBe(true)
    })
    expect(controllaGiunzione(disegnati[0]!, disegnati[1]!, 'prima')).toBe(false)
    expect(controllaGiunzione(disegnati[2]!, disegnati[3]!, 'dopo')).toBe(false)
    // Ai lati dell'interruzione ogni capo segue solo il proprio tratto
    for (const [{ angolo }, [v1, v2]] of [
      [disegnati[1]!, disegnati[1]!.fine],
      [disegnati[2]!, disegnati[2]!.inizio],
    ] as const) {
      expect((v1.x - v2.x) * Math.cos(angolo) + (v1.y - v2.y) * Math.sin(angolo)).toBeCloseTo(0, 9)
    }
    expect(disegnati[2]!.cuneo).toBeUndefined()
  })
})
