import { describe, expect, it } from 'vitest'
import { mescola } from '../../src/comune/casuale'
import type { Modalita, Vec3 } from '../../src/comune/tipi'
import { modulo, sommaScalata } from '../../src/comune/vettori'
import { creaFineTiro, type FineTiro } from '../../src/rendering/fine-tiro'
import { creaProiezione, type Proiezione } from '../../src/rendering/proiezione'
import { creaRete, type Tocco } from '../../src/rendering/rete'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, type Istantanea } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'
import { MISURE } from '../supporto/misure'
import { P, quote, spaziNellaRete, X, Y } from '../supporto/rete'

const rete = creaRete(MISURE)
const RAGGIO = 0.11

/** Punti fitti della scatola diritta, per lato. */
const DIRITTI = {
  tetto: quote(-X, X).flatMap((x) => quote(0, -P).map((z) => ({ x, y: Y, z }))),
  fondo: quote(-X, X).flatMap((x) => quote(0, Y).map((y) => ({ x, y, z: -P }))),
  fianco: [-X, X].flatMap((x) => quote(0, Y).flatMap((y) => quote(0, -P).map((z) => ({ x, y, z })))),
}
type Lato = keyof typeof DIRITTI
const PUNTI = (Object.keys(DIRITTI) as Lato[]).flatMap((lato) => DIRITTI[lato].map((q) => ({ lato, q: rete.riposo(q) })))

const distanza = (a: Vec3, b: Vec3) => modulo(sommaScalata(a, b, -1))
const spostato = (q: Vec3, tocchi: readonly Tocco[], t: number) => sommaScalata(q, rete.spostamento(q, tocchi, t), 1)

type Gol = { modalita: Modalita; partenza: Vec3; finale: Istantanea; fine: FineTiro; potenza: number; nome: string }
function golDellaGriglia(modalita: Modalita, seed: number, potenza?: number): Gol[] {
  const scenario = creaScenario(modalita, mescola(seed, 0))
  const gol: Gol[] = []
  for (const comando of comandiGriglia()) {
    if (potenza !== undefined && comando.potenza !== potenza) continue
    const tiro = creaTiro(scenario, comando)
    while (!tiro.finito()) tiro.passo()
    const finale = tiro.istantanea()
    if (finale.esito !== 'Gol') continue
    const nome = JSON.stringify({ modalita, seed, comando })
    gol.push({ modalita, partenza: scenario.partenza, finale, fine: creaFineTiro(finale, MISURE), potenza: comando.potenza, nome })
  }
  return gol
}
const GOL = [...[0, 1, 2].flatMap((s) => golDellaGriglia('rigori', s)), ...[0, 1, 2, 3, 4, 5].flatMap((s) => golDellaGriglia('punizioni', s))]
/** Le verifiche su tutti i punti della rete costano di più: un gol ogni cinque, più quelli con due tocchi o vicini ai pali. */
const CAMPIONE = GOL.filter(({ fine }, i) => i % 5 === 0 || fine.tocchi.length > 1 || fine.tocchi.some((t) => t.gia > 0.005))

describe('Rete a riposo', () => {
  it('S14.6 è fissata a pali, traversa, terra e spigoli alti dietro', () => {
    const fissi = [
      ...quote(0, Y).flatMap((y) => [-X, X].map((x) => ({ x, y, z: 0 }))),
      ...quote(-X, X).map((x) => ({ x, y: Y, z: 0 })),
      ...[-X, X].map((x) => ({ x, y: Y, z: -P })),
    ]
    for (const q of fissi) expect(distanza(rete.riposo(q), q)).toBeLessThan(1e-9)
    for (const q of [...DIRITTI.fondo, ...DIRITTI.fianco].filter(({ y }) => y === 0)) expect(rete.riposo(q).y).toBeCloseTo(0, 9)
  })

  it('S14.6 non esce mai dalla scatola diritta e non entra nella porta davanti alla linea', () => {
    for (const { q } of PUNTI) {
      expect(Math.abs(q.x)).toBeLessThanOrEqual(X + 1e-9)
      expect(q.y).toBeGreaterThanOrEqual(-1e-9)
      expect(q.y).toBeLessThanOrEqual(Y + 1e-9)
      expect(q.z).toBeGreaterThanOrEqual(-P - 1e-9)
      expect(q.z).toBeLessThanOrEqual(1e-9)
    }
  })

  it('S14.5 pende: al centro il tetto e il fondo si scostano dalla scatola, i fianchi rientrano', () => {
    expect(Y - rete.tetto(0, -1.3)).toBeGreaterThan(0.2)
    expect(rete.fondo(0, 1.2) + P).toBeGreaterThan(0.1)
    expect(X - rete.fianco(1.2, -0.75)).toBeGreaterThan(0.05)
  })

  it('fondo, tetto e fianco danno la stessa forma dei punti spostati', () => {
    for (const { lato, q } of PUNTI) {
      const letto = { fondo: rete.fondo(q.x, q.y) - q.z, tetto: rete.tetto(q.x, q.z) - q.y, fianco: rete.fianco(q.y, q.z) - Math.abs(q.x) }
      expect(Math.abs(letto[lato]), `${lato} ${JSON.stringify(q)}`).toBeLessThan(0.025)
    }
  })

  it('i fili coprono la rete con un vertice per maglia, tutti sulla forma a riposo', () => {
    expect(rete.fili).toHaveLength(26 + 9 + 6)
    for (const filo of rete.fili) {
      filo.slice(1).forEach((q, i) => expect(distanza(q, filo[i]!)).toBeLessThan(0.4))
      for (const q of filo) expect(Math.min(...PUNTI.map((r) => distanza(r.q, q)))).toBeLessThan(0.1)
    }
  })
})

describe('Rigonfiamento', () => {
  it('i gol di prova toccano tutti i lati, anche due alla volta', () => {
    const versi = GOL.flatMap(({ fine }) => fine.tocchi.map(({ verso }) => (verso.z ? 'fondo' : verso.y ? 'tetto' : 'fianco')))
    expect(GOL.length).toBeGreaterThan(1000)
    for (const [lato, minimo] of [['fondo', 1000], ['fianco', 50], ['tetto', 3]] as const) expect(versi.filter((v) => v === lato).length).toBeGreaterThan(minimo)
    expect(GOL.filter(({ fine }) => fine.tocchi.length > 1).length).toBeGreaterThan(50)
  })

  it('S14.10 comincia nell\'istante del tocco, non prima, entro 50 ms si disegna; S14.12 finisce entro 0,8 s e a 1,5 s dall\'esito è a riposo', () => {
    for (const { fine, nome } of GOL) {
      for (const tocco of fine.tocchi) {
        const { tempo } = tocco
        expect(rete.spinta(tocco, tempo - 1e-6), nome).toBe(0)
        expect(rete.attivi([tocco], tempo + 0.05), `${nome} ${JSON.stringify(tocco)}`).toEqual([tocco])
        for (const t of [tempo + 0.8, 1.5, 1.9]) expect(rete.spinta(tocco, t)).toBeCloseTo(0, 9)
      }
      expect(rete.attivi(fine.tocchi, 1.5)).toEqual([])
      expect(fine.durata).toBe(1.5)
    }
  })

  it('S14.9 si gonfia verso l\'esterno, con il massimo a non più di 0,3 m dal punto toccato, per ogni tocco e per la somma', () => {
    const massimo = (tocchi: readonly Tocco[], t: number) => {
      let [quanto, dove, d] = [0, PUNTI[0]!.q, PUNTI[0]!.q]
      for (const { q } of PUNTI) {
        const s = rete.spostamento(q, tocchi, t)
        if (modulo(s) > quanto) [quanto, dove, d] = [modulo(s), q, s]
      }
      return { quanto, dove, d }
    }
    let provati = 0
    for (const { fine, nome } of CAMPIONE) {
      for (const tocco of fine.tocchi) {
        const { quanto, dove, d } = massimo([tocco], tocco.tempo + 0.06)
        if (quanto < 0.02) continue
        provati++
        expect(distanza(dove, tocco.punto), nome).toBeLessThanOrEqual(0.3)
        const { x, y, z } = tocco.verso
        expect(d.x * x + d.y * y + d.z * z, `${nome}: verso l'esterno`).toBeGreaterThan(0.9 * quanto)
      }
      if (fine.tocchi.length < 2) continue
      // Quando la rete è più lontana dal riposo, il punto è vicino a uno di quelli toccati
      const istanti = Array.from({ length: 60 }, (_, i) => massimo(fine.tocchi, i / 40))
      const { dove, quanto } = istanti.reduce((a, b) => (b.quanto > a.quanto ? b : a))
      if (quanto > 0.05) expect(Math.min(...fine.tocchi.map(({ punto }) => distanza(dove, punto))), nome).toBeLessThanOrEqual(0.3)
    }
    expect(provati).toBeGreaterThan(200)
  })

  it('resta attaccata a pali, traversa e terra', () => {
    for (const { fine, nome } of CAMPIONE.slice(0, 60)) {
      for (const t of [0.05, 0.15, 0.3]) {
        for (const { q } of PUNTI) {
          if (q.z === 0) expect(modulo(rete.spostamento(q, fine.tocchi, t)), nome).toBeLessThan(1e-9)
          // Un tocco sul tetto a terra arriva quasi spento: meno di 5 mm
          if (q.y < 1e-9) expect(Math.abs(rete.spostamento(q, fine.tocchi, t).y), nome).toBeLessThan(0.005)
        }
      }
    }
  })

  /** Quanto il centro del pallone si avvicina, al minimo, alla rete che si muove: negativo se ne esce. */
  function spazioMinimo(fine: FineTiro, nome: string): number {
    let minimo = Infinity
    let prima = fine.posizione(0)
    for (let i = 0; i <= 90; i++) {
      const t = i / 60
      const q = fine.posizione(t)
      // Il più veloce entra in porta a circa 30 m/s, cioè 0,5 m per fotogramma
      expect(distanza(q, prima), nome).toBeLessThan(0.5)
      prima = q
      // A rete ferma il pallone cade soltanto: bastano pochi istanti
      if (t > (fine.toccoRete?.tempo ?? 0) + 1 && i % 15 !== 0) continue
      minimo = Math.min(minimo, ...Object.values(spaziNellaRete(q, fine.tocchi, t)))
    }
    return minimo
  }

  it('la misura dello spazio vede un pallone fuori dalla rete, anche oltre lo spigolo tra fianco e fondo', () => {
    expect(spaziNellaRete({ x: 0, y: 1, z: -1 }, [], 0)).toMatchObject({ fondo: expect.closeTo(0.5 - 0.17, 1) })
    for (const lato of [-1, 1]) {
      expect(spaziNellaRete({ x: 3.6 * lato, y: 1, z: -1.4 }, [], 0).fianco).toBeGreaterThan(0)
      expect(spaziNellaRete({ x: 3.71 * lato, y: 1, z: -1 }, [], 0).fianco, 'oltre il fianco').toBeLessThan(0)
      const angolo = spaziNellaRete({ x: 3.7 * lato, y: 1, z: -1.52 }, [], 0)
      expect(Math.min(...Object.values(angolo)), 'oltre lo spigolo').toBeLessThanOrEqual(0)
    }
    expect(spaziNellaRete({ x: 0, y: 2.45, z: -1 }, [], 0).tetto, 'sopra il tetto').toBeLessThan(0)
  })

  it.each([
    ['punizioni', 3, -0.3, 0],
    ['rigori', 2, 0.7, 0.2],
  ] as const)('S14.11 %s, seed %i: tocca il fianco e poi il fondo senza uscire dalla rete nell\'angolo', (modalita, seed, u, v) => {
    const tiro = creaTiro(creaScenario(modalita, mescola(seed, 0)), { u, v, potenza: 0.75 })
    while (!tiro.finito()) tiro.passo()
    const finale = tiro.istantanea()
    expect(finale.esito).toBe('Gol')
    const fine = creaFineTiro(finale, MISURE)
    expect(fine.tocchi.map(({ verso }) => Math.abs(verso.x))).toEqual([1, 0])
    expect(spazioMinimo(fine, modalita)).toBeGreaterThan(0)
  })

  it('S14.11 con due tocchi il centro del pallone resta sempre dal lato interno, senza scatti', () => {
    const doppi = GOL.filter(({ fine }) => fine.tocchi.length > 1)
    const coppie = doppi.map(({ fine }) => fine.tocchi.map(({ verso }) => (verso.z ? 'fondo' : verso.y ? 'tetto' : 'fianco')).join(' e '))
    expect(new Set(coppie)).toEqual(new Set(['fianco e fondo', 'tetto e fondo']))
    for (const { fine, nome } of doppi) expect(spazioMinimo(fine, nome), nome).toBeGreaterThan(0)
  })

  it('S14.11 con un solo tocco, o nessuno, il pallone resta dal lato interno, senza scatti', () => {
    const minimi = CAMPIONE.filter(({ fine }) => fine.tocchi.length < 2).map(({ fine, nome }) => {
      const minimo = spazioMinimo(fine, nome)
      expect(minimo, nome).toBeGreaterThan(0)
      return minimo
    })
    // Il controllo vede davvero la rete accanto al pallone
    expect(Math.min(...minimi)).toBeLessThan(RAGGIO + 0.01)
  })

  it('S14.11 S14.15 con il movimento ridotto il pallone resta dal lato interno della rete ferma', () => {
    for (const { finale, nome } of CAMPIONE.filter(({ fine }, i) => fine.tocchi.length > 1 || i % 3 === 0)) {
      expect(spazioMinimo(creaFineTiro(finale, MISURE, false), nome), nome).toBeGreaterThan(0)
    }
  })

  it('S14.11 torna indietro con la rete: a 1,5 s è a terra dentro la porta, appoggiato o davanti alla rete a riposo', () => {
    for (const { fine, nome } of GOL) {
      const q = fine.posizione(1.5)
      expect(q.y, nome).toBeCloseTo(RAGGIO, 9)
      expect(q.z, nome).toBeGreaterThanOrEqual(rete.fondo(q.x, q.y) + RAGGIO - 1e-9)
      expect(q.z, nome).toBeLessThanOrEqual(-RAGGIO)
      expect(Math.abs(q.x), nome).toBeLessThanOrEqual(rete.fianco(q.y, q.z) - RAGGIO + 1e-3)
      expect(fine.posizione(1.9)).toEqual(q)
    }
  })
})

describe('S14.10 sullo schermo', () => {
  const FORMATI: [number, number][] = [
    [320, 320],
    [360, 368],
    [390, 540],
    [430, 628],
  ]

  /** Quanti px si sposta al massimo la rete, sul più piccolo dei formati e sugli altri. */
  function spostamentoMassimo({ fine, partenza, modalita }: Gol): number[] {
    const proiezioni: Proiezione[] = FORMATI.map((f) => creaProiezione(modalita, partenza, ...f))
    const massimi = proiezioni.map(() => 0)
    const { tempo } = fine.tocchi[0]!
    const vicini = PUNTI.filter(({ q }) => distanza(q, fine.tocchi.at(-1)!.punto) < 1)
    for (let t = tempo + 1 / 60; t < tempo + 0.3; t += 1 / 60) {
      for (const { q } of vicini) {
        const m = spostato(q, fine.tocchi, t)
        proiezioni.forEach((p, i) => {
          const [a, b] = [p.proietta(q), p.proietta(m)]
          massimi[i] = Math.max(massimi[i]!, Math.hypot(a.x - b.x, a.y - b.y))
        })
      }
    }
    return massimi
  }

  it.each([
    ['rigori', 6, 60],
    ['punizioni', 24, 200],
  ] as const)('%s al 50%%, arrivati al fondo senza deviazioni: almeno 4 px in ogni formato', (modalita, seed, minimo) => {
    const gol = Array.from({ length: seed }, (_, s) => golDellaGriglia(modalita, s, 0.5)).flat()
    const diretti = gol.filter(({ finale, fine }) => finale.ultimoContatto === null && fine.tocchi.some(({ verso }) => verso.z))
    expect(diretti.length).toBeGreaterThan(minimo)
    for (const g of diretti) expect(Math.min(...spostamentoMassimo(g)), g.nome).toBeGreaterThanOrEqual(4)
  })
})
