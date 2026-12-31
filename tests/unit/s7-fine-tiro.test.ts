import { describe, expect, it } from 'vitest'
import type { Esito, Vec3 } from '../../src/comune/tipi'
import { DT, PARTENZA_RIGORE } from '../../src/fisica/costanti'
import { creaFineTiro, siDisegna, situazioneFinale, visibili } from '../../src/rendering/fine-tiro'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaRete } from '../../src/rendering/rete'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, type Istantanea } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'
import { MISURE } from '../supporto/misure'
import { PARTENZE } from '../supporto/punizioni'

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })

function finale(esito: Esito, posizione: Vec3, velocita: Vec3): Istantanea {
  const pallone = { posizione, velocita, effetto: v(0, 0, 0) }
  // Il movimento finale non guarda `uscita`
  return { tempo: 1, pallone, portiere: null, barriera: null, ultimoContatto: null, esito, arrivo: posizione, uscita: null }
}
const fine = (esito: Esito, posizione: Vec3, velocita: Vec3) => creaFineTiro(finale(esito, posizione, velocita), MISURE)

function vicini(a: Vec3, b: Vec3, cifre = 9) {
  for (const asse of ['x', 'y', 'z'] as const) expect(a[asse], asse).toBeCloseTo(b[asse], cifre)
}

const FORMATI = [
  { larghezza: 360, altezza: 368 },
  { larghezza: 390, altezza: 540 },
]
const proiezioni = FORMATI.map((f) => creaProiezione('rigori', PARTENZA_RIGORE, f.larghezza, f.altezza))
/** Da 0 a 2 s, a 60 fotogrammi al secondo. */
const ISTANTI = Array.from({ length: 121 }, (_, i) => i / 60)

/** Le ultime istantanee dei rigori della griglia, su più seed. */
const FINALI: Istantanea[] = []
for (const comando of comandiGriglia()) {
  for (let seed = 0; seed < 12; seed++) {
    const tiro = creaTiro(creaScenario('rigori', seed), comando)
    while (tiro.istantanea().esito === null) tiro.passo()
    FINALI.push(tiro.istantanea())
  }
}
/** I loro movimenti: calcolarli per ogni test costerebbe secondi. */
const MOVIMENTI = FINALI.map((finale) => ({ finale, movimento: creaFineTiro(finale, MISURE) }))

describe('Situazione finale: tabella di design §4', () => {
  it.each([
    ['A', 'Gol', v(0, 1, -0.11), v(0, 0, -10)],
    ['A', 'Gol', v(0, 1, -0.2), v(0, 0, 0)],
    ['B', 'Fuori', v(5, 1, -0.11), v(0, 0, -10)],
    ['B', 'Palo', v(0, 3, -0.2), v(0, 0, -1)],
    ['B', 'Parata', v(0, 3, -0.2), v(0, 0, -1)],
    ['C', 'Palo', v(0, 1, 2.01), v(0, 0, 5)],
    ['C', 'Parata', v(0, 1, 2.01), v(0, 0, 0.01)],
    ['D', 'Parata', v(0, 1, 2), v(0, 0, 5)],
    ['D', 'Parata', v(0, 1, 6), v(0, 0, 0)],
    ['D', 'Fuori', v(0, 0.11, 6), v(0, 0, -1)],
    ['D', 'Palo', v(0, 1, -0.109), v(0, 0, -0.1)],
  ] as const)('%s con esito %s, posizione %o e velocità %o', (situazione, esito, posizione, velocita) => {
    expect(situazioneFinale(finale(esito, posizione, velocita), MISURE)).toBe(situazione)
  })

  it('i rigori della griglia coprono tutte le situazioni', () => {
    expect(new Set(FINALI.map((i) => situazioneFinale(i, MISURE)))).toEqual(new Set(['A', 'B', 'C', 'D']))
  })
})

describe('Movimento', () => {
  it('B e C seguono le formule del design e si fermano a 1,5 s', () => {
    for (const [esito, p, w] of [
      ['Fuori', v(4, 1, -0.15), v(3, 2, -15)],
      ['Parata', v(-1, 0.5, 2.1), v(-0.5, 4, 6)],
    ] as const) {
      const { posizione, durata } = fine(esito, p, w)
      for (const t of [0, 0.1, 0.4, 0.75, 1.2, 1.5]) {
        const s = t - (t * t) / 3
        vicini(posizione(t), v(p.x + w.x * s, Math.max(0.11, p.y + w.y * t - (9.81 * t * t) / 2), p.z + w.z * s))
      }
      expect(posizione(3)).toEqual(posizione(1.5))
      expect(durata).toBe(1.5)
    }
  })

  it('il pallone non scende mai sotto 0,11 m e dopo 1,5 s non si muove', () => {
    for (const { movimento } of MOVIMENTI) {
      const { posizione } = movimento
      for (const t of ISTANTI) expect(posizione(t).y).toBeGreaterThanOrEqual(0.11 - 1e-9)
      expect(posizione(9)).toEqual(posizione(1.5))
    }
  })

  it('comincia dalla posizione e dalla velocità dell\'ultima istantanea, senza scatti', () => {
    for (const { finale, movimento } of MOVIMENTI) {
      const { situazione, posizione, toccoRete } = movimento
      const { posizione: p, velocita: w } = finale.pallone
      vicini(posizione(0), p)
      // Contro la rete o a terra la velocità cambia: lì si ferma per regola
      if (situazione === 'D' || p.y < 0.2 || (toccoRete && toccoRete.tempo < DT)) continue
      const dopo = posizione(DT)
      for (const asse of ['x', 'y', 'z'] as const) {
        expect(Math.abs((dopo[asse] - p[asse]) / DT - w[asse])).toBeLessThan(0.15)
      }
    }
  })

  it('D: a terra non si muove, qualunque sia la velocità', () => {
    const { posizione, durata, toccoRete } = fine('Parata', v(1, 0.11, 0.3), v(2, 3, -4))
    for (const t of ISTANTI) expect(posizione(t)).toEqual(v(1, 0.11, 0.3))
    expect({ durata, toccoRete }).toEqual({ durata: 0, toccoRete: null })
  })

  it.each(([
    ['fermo', v(0, 0, 0)],
    ['che scende', v(0.1, -0.2, -0.1)],
    // La spinta verso l'alto non conta: non deve risalire
    ['che sale', v(0.1, 0.2, 0.1)],
  ] as const).flatMap(([come, w]) => [0.3, 2, 12].map((z) => [come, z, w] as const)))('S16.8 D: un pallone %s in aria a z = %d cade in verticale fino a terra', (_, distanza, w) => {
    const p = v(3, 2.2, distanza)
    const { situazione, posizione, durata, toccoRete } = fine('Barriera', p, { ...w, z: Math.min(0, w.z) })
    expect({ situazione, toccoRete }).toEqual({ situazione: 'D', toccoRete: null })
    vicini(posizione(0), p)
    let prima = p.y
    for (const t of ISTANTI) {
      const { x, y, z } = posizione(t)
      expect([x, z]).toEqual([3, distanza])
      expect(y).toBeCloseTo(Math.max(0.11, 2.2 + Math.min(0, w.y) * t - (9.81 * t * t) / 2), 9)
      expect(y).toBeLessThanOrEqual(prima)
      prima = y
    }
    expect(posizione(durata).y).toBeCloseTo(0.11, 9)
    expect(posizione(durata - 0.02).y).toBeGreaterThan(0.12)
    expect(durata).toBeLessThan(0.7)
  })

  it.each([
    ['vicino alla porta', v(1, 0.11, 2)],
    ['accanto alla barriera', v(1, 0.11, 12)],
  ])('D: a terra %s non si muove', (_, p) => {
    const { situazione, posizione, durata } = fine('Barriera', p, v(0, -0.1, 0))
    expect({ situazione, durata }).toEqual({ situazione: 'D', durata: 0 })
    for (const t of ISTANTI) expect(posizione(t)).toEqual(p)
  })

  // Asse della traversa a 2,50 m e contatto a 0,17 m: scritti qui
  it('S16.8 D: dalla traversa rotola davanti e cade a terra, senza attraversarla e senza salti', () => {
    for (let gradi = -35; gradi <= 85; gradi += 5) {
      for (const x of [-3.5, 0, 2]) {
        const angolo = (gradi * Math.PI) / 180
        const p = v(x, 2.5 + 0.17 * Math.cos(angolo), 0.17 * Math.sin(angolo))
        const { situazione, posizione, durata, tocchi } = fine('Palo', p, v(0, 0, 0))
        const caso = `${gradi}° a ${x} m`
        expect({ situazione, tocchi }, caso).toEqual({ situazione: 'D', tocchi: [] })
        vicini(posizione(0), p)
        let prima = p
        for (let t = DT; t <= durata + 0.1; t += DT) {
          const q = posizione(t)
          expect(q.x, caso).toBe(x)
          expect(Math.hypot(q.y - 2.5, q.z), caso).toBeGreaterThanOrEqual(0.17 - 1e-9)
          // Cade: mai oltre la velocità di una caduta libera da lì, più quella con cui lascia la traversa
          expect(Math.hypot(q.y - prima.y, q.z - prima.z) / DT, caso).toBeLessThan(9)
          expect(q.z, caso).toBeGreaterThanOrEqual(prima.z - 1e-9)
          prima = q
        }
        expect(posizione(durata), caso).toEqual(v(x, 0.11, expect.any(Number) as number))
        expect(posizione(durata).z, 'davanti alla porta').toBeGreaterThan(0.17)
        expect(durata, 'entro 1,9 s dall\'esito').toBeLessThanOrEqual(1.5)
      }
    }
  })

  it('S16.9 D: un pallone rimasto in aria contro il portiere, che è caduto, cadendo si scosta verso il campo', () => {
    const p = v(1, 1.4, 0.3)
    const { posizione, durata } = fine('Parata', p, v(0.1, 0.1, 0.1))
    vicini(posizione(0), p)
    for (const t of ISTANTI) {
      const s = Math.min(t, 1.5)
      vicini(posizione(t), v(1, Math.max(0.11, 1.4 - (9.81 * t * t) / 2), 0.3 + s - (s * s) / 3))
    }
    expect(durata).toBe(1.5)
    // Più lontano non lo può toccare: in verticale
    expect(fine('Parata', v(1, 1.4, 0.46), v(0, 0, 0)).posizione(1).z).toBe(0.46)
  })

  it('D: un pallone in aria sotto la traversa, o appena più lontano, cade in verticale', () => {
    for (const p of [v(0, 2.33, 0.02), v(0, 2.75, 0.1), v(4.2, 2.6, 0)]) {
      const { posizione } = fine('Palo', p, v(0, 0, 0))
      expect(posizione(0.2)).toEqual({ ...p, y: p.y - (9.81 * 0.04) / 2 })
    }
  })
})

describe('S7.1 A: gol', () => {
  const rete = creaRete(MISURE)
  const RAGGIO = 0.11

  const GOL = MOVIMENTI.filter(({ finale }) => finale.esito === 'Gol')
  it('i gol di prova sono più di mille', () => expect(GOL.length).toBeGreaterThan(1000))

  /** Di quanto, al massimo, il pallone supera un limite: un solo confronto per tiro, perché gli istanti sono centinaia di migliaia. */
  const oltre = (posizione: (t: number) => Vec3, scarti: (q: Vec3, t: number) => number[]) =>
    Math.max(...ISTANTI.flatMap((t) => scarti(posizione(t), t)))
  function finisceATerra(fermo: Vec3) {
    expect(fermo.y).toBeCloseTo(0.11, 9)
    // La vecchia scatola diritta
    expect(fermo.z).toBeGreaterThanOrEqual(-1.39 - 1e-9)
    expect(Math.abs(fermo.x)).toBeLessThanOrEqual(3.61 + 1e-9)
  }

  it('S14.11 resta nella rete e a 1,5 s è a terra dentro la porta', () => {
    for (const { finale, movimento } of GOL) {
      const { posizione, tocchi } = movimento
      const p = finale.pallone.posizione
      const scarti = (q: Vec3, t: number) => {
        // La rete cede al massimo quanto la spinta di ogni tocco
        const cede = tocchi.reduce((s, tocco) => s + rete.spinta(tocco, t), 0)
        return [
          rete.fondo(q.x, q.y) + RAGGIO - cede - 0.05 - q.z,
          q.z + 0.11,
          Math.abs(q.x) - Math.max(3.61, Math.abs(p.x)) - cede,
          q.y - Math.max(2.39, p.y) - cede,
        ]
      }
      expect(oltre(posizione, scarti), JSON.stringify(finale.pallone)).toBeLessThanOrEqual(1e-9)
      finisceATerra(posizione(1.5))
    }
  })

  it('S14.15 con il movimento ridotto si ferma alla rete a riposo', () => {
    for (const { finale } of GOL) {
      const { posizione, tocchi } = creaFineTiro(finale, MISURE, false)
      expect(tocchi).toEqual([])
      // A meno di 1 mm, anche nell'angolo tra due lati. All'esito, vicino a pali e traversa, può essere già
      // oltre i fianchi o il tetto: rientra nel fotogramma dopo
      const scarti = (q: Vec3, t: number) => {
        const fondo = rete.fondo(q.x, q.y) + RAGGIO - q.z
        return t === 0 ? [fondo] : [fondo, Math.abs(q.x) + RAGGIO - rete.fianco(q.y, q.z), q.y + RAGGIO - rete.tetto(q.x, q.z)]
      }
      expect(oltre(posizione, scarti), JSON.stringify(finale.pallone)).toBeLessThanOrEqual(0.001)
      finisceATerra(posizione(1.5))
    }
  })

  it('al fondo si ferma x, il pallone affonda con la rete, torna con lei e cade', () => {
    const { posizione, toccoRete, tocchi } = fine('Gol', v(1, 1.5, -0.11), v(2, 0, -20))
    const { tempo, punto } = toccoRete!
    expect(tocchi).toHaveLength(1)
    expect(tocchi[0]).toMatchObject({ tempo, verso: { x: 0, y: 0, z: -1 } })
    vicini(punto, posizione(tempo))
    expect(punto.z).toBeCloseTo(rete.fondo(punto.x, punto.y) + RAGGIO, 5)
    // Il volo è ancora quello libero
    const s = tempo - tempo ** 2 / 3
    vicini(punto, v(1 + 2 * s, 1.5 - (9.81 * tempo ** 2) / 2, -0.11 - 20 * s))
    const y = (t: number) => Math.max(0.11, 1.5 - (9.81 * t * t) / 2)
    for (const t of [tempo + 0.05, tempo + 0.1, 0.3]) {
      const q = posizione(t)
      expect(q.x).toBeCloseTo(punto.x, 9)
      expect(q.y).toBeCloseTo(y(t), 9)
      expect(q.z, `affonda a ${t}`).toBeLessThan(punto.z - 0.1)
    }
    const b = posizione(1.5)
    expect(b.y).toBe(0.11)
    expect(b.z).toBeCloseTo(rete.fondo(b.x, b.y) + RAGGIO, 9)
  })

  it.each([1, -1])('a un fianco si ferma solo x (lato %i)', (lato) => {
    const { posizione, toccoRete, tocchi } = fine('Gol', v(3.5 * lato, 0.5, -0.11), v(4 * lato, 0, -2))
    const { tempo, punto } = toccoRete!
    expect(tocchi[0]).toMatchObject({ tempo, verso: v(lato, 0, 0) })
    expect(Math.abs(punto.x)).toBeCloseTo(rete.fianco(punto.y, punto.z) - RAGGIO, 5)
    expect(punto.z).toBeGreaterThan(-1.39)
    const dopo = posizione(tempo + 0.3)
    expect(dopo.z).toBeLessThan(punto.z - 0.1)
    const [a, b] = [posizione(1.4), posizione(1.5)]
    expect(b.x * lato).toBeCloseTo(rete.fianco(b.y, b.z) - RAGGIO, 3)
    expect(Math.abs(a.x - b.x)).toBeLessThan(0.01)
  })

  it('al tetto la velocità verticale si annulla e il pallone ricade', () => {
    const { posizione, toccoRete, tocchi } = fine('Gol', v(0, 2, -0.11), v(0, 6, -1))
    const { tempo, punto } = toccoRete!
    expect(tocchi[0]!.verso).toEqual(v(0, 1, 0))
    expect(punto.y).toBeCloseTo(rete.tetto(punto.x, punto.z) - RAGGIO, 5)
    expect(posizione(tempo - 0.01).y).toBeLessThan(punto.y)
    expect(posizione(tempo + 0.2).y).toBeCloseTo(punto.y - (9.81 * 0.04) / 2, 9)
  })

  it('se parte già oltre un fianco o il tetto comincia da lì, e la rete è già spinta', () => {
    const { posizione, toccoRete, tocchi } = fine('Gol', v(-3.65, 2.43, -0.11), v(-3, 2, -4))
    expect(toccoRete).toMatchObject({ tempo: 0, punto: { x: -3.65, y: 2.43 } })
    for (const tocco of tocchi.filter((t) => t.tempo === 0)) expect(tocco.gia).toBeGreaterThan(0)
    expect(tocchi.filter((t) => t.tempo === 0).map((t) => t.verso)).toEqual([v(-1, 0, 0), v(0, 1, 0)])
    vicini(posizione(0), v(-3.65, 2.43, -0.11))
    // Un fotogramma dopo non è rientrato di scatto
    expect(posizione(1 / 60).x).toBeLessThan(-3.64)
    expect(posizione(1 / 60).y).toBeGreaterThan(2.4)
  })

  it('S14.13 un pallone lento non arriva alla rete, che resta a riposo', () => {
    // A terra la rete sta a 1,5 m: servono 1,28 m circa, cioè 1,7 m/s per 0,75 s
    const corto = fine('Gol', v(0, 0.11, -0.11), v(0, 0, -1.6))
    expect(corto.toccoRete).toBeNull()
    expect(corto.tocchi).toEqual([])
    expect(corto.posizione(1.5).z).toBeCloseTo(-0.11 - 1.6 * 0.75, 9)
    expect(fine('Gol', v(0, 0.11, -0.11), v(0, 0, -1.72)).tocchi).toHaveLength(1)
  })

  it('S14.14 in ogni altro esito nessun tocco gonfia la rete', () => {
    const altri = MOVIMENTI.filter(({ finale }) => finale.esito !== 'Gol')
    expect(new Set(altri.map(({ finale }) => finale.esito))).toEqual(new Set(['Parata', 'Palo', 'Fuori']))
    for (const { movimento } of altri) expect(movimento).toMatchObject({ tocchi: [], toccoRete: null })
  })
})

describe('S7.2 B e C: quando il pallone si disegna', () => {
  it('B: centro del pallone e dell\'ombra mai nel rettangolo della porta, a 360 × 640 e 390 × 844', () => {
    let nascosti = 0
    let disegnati = 0
    const laterali = [-6, -4.5, -3.9, 3.9, 4.5, 6].flatMap((x) => [
      fine('Fuori', v(x, 1, -0.15), v(x / 2, 1, -14)),
      // Deviato verso l'interno: contro il fianco della rete o dietro
      fine('Palo', v(x, 1, -0.15), v(-x, 1, -4)),
    ])
    const casi = [...MOVIMENTI.map((m) => m.movimento), ...laterali].filter((f) => f.situazione === 'B')
    for (const p of proiezioni) {
      // Bordi esterni ricavati qui dalle misure: 3,66 + 0,12 e 2,44 + 0,12
      const alto = p.proietta(v(-3.78, 2.56, 0))
      const basso = p.proietta(v(3.78, 0, 0))
      const dentro = (q: Vec3) => {
        const { x, y } = p.proietta(q)
        return x >= alto.x && x <= basso.x && y >= alto.y && y <= basso.y
      }
      for (const f of casi) {
        for (const t of ISTANTI) {
          const q = f.posizione(t)
          const visto = visibili(f, t, p, MISURE)
          const sparito = q.z < -12 || (t >= 1.5 && q.y > 0.1101)
          expect(visto).toEqual({ pallone: !sparito && !dentro(q), ombra: !sparito && !dentro({ ...q, y: 0 }) })
          if (visto.pallone) disegnati++
          else nascosti++
        }
      }
    }
    expect(nascosti).toBeGreaterThan(100)
    expect(disegnati).toBeGreaterThan(100)
  })

  it('B: la scia del volo resta, quella dentro il rettangolo no', () => {
    const p = proiezioni[0]!
    expect(siDisegna('B', v(0, 1, 3), p, MISURE)).toBe(true)
    expect(siDisegna('B', v(0, 1, -3), p, MISURE)).toBe(false)
    expect(siDisegna('A', v(0, 1, -1), p, MISURE)).toBe(true)
  })

  it('C: va verso chi calcia e sparisce a meno di 1 m di profondità dalla visuale', () => {
    // La visuale è a z = 16
    const f = fine('Palo', v(0, 1, 2.1), v(0, 3, 20))
    for (const p of proiezioni) {
      let prima = 0
      const visti = new Set<boolean>()
      for (const t of ISTANTI) {
        const { z } = f.posizione(t)
        expect(z).toBeGreaterThanOrEqual(prima)
        prima = z
        expect(visibili(f, t, p, MISURE)).toEqual({ pallone: z <= 15, ombra: z <= 15 })
        visti.add(z <= 15)
      }
      expect(visti.size).toBe(2)
    }
  })

  const VISTI = { pallone: true, ombra: true }
  const SPARITI = { pallone: false, ombra: false }

  it('C, D16: un pallone in aria si vede fino a 1,5 s, poi sparisce con l\'ombra', () => {
    const f = fine('Palo', v(0, 3.5, 2.1), v(0, 6, 13))
    expect(f.situazione).toBe('C')
    expect(f.posizione(1.5).y).toBeGreaterThan(1)
    expect(f.posizione(1.5).z).toBeLessThan(15)
    for (const p of proiezioni) {
      for (const t of [0, 0.75, 1.4, 1.499]) expect(visibili(f, t, p, MISURE), `a ${t} s`).toEqual(VISTI)
      for (const t of [1.5, 1.501, 2, 9]) expect(visibili(f, t, p, MISURE), `a ${t} s`).toEqual(SPARITI)
    }
  })

  it('C, D16: un pallone a terra a 1,5 s resta visibile con l\'ombra, se non è a meno di 1 m dalla visuale', () => {
    const lontano = fine('Parata', v(1, 1, 2.1), v(0, 1, 6))
    const vicino = fine('Parata', v(1, 1, 2.1), v(0, 1, 20))
    for (const f of [lontano, vicino]) expect(f.posizione(1.5).y).toBe(0.11)
    for (const p of proiezioni) {
      for (const t of [1.499, 1.5, 2, 9]) {
        expect(visibili(lontano, t, p, MISURE), `a ${t} s`).toEqual(VISTI)
        expect(visibili(vicino, t, p, MISURE), `a ${t} s`).toEqual(SPARITI)
      }
    }
  })

  it('C, D16: nei rigori della griglia da 1,5 s nessun pallone resta sospeso', () => {
    let inAria = 0
    let aTerra = 0
    for (const f of MOVIMENTI.map((m) => m.movimento).filter((f) => f.situazione === 'C')) {
      const { y, z } = f.posizione(1.5)
      const sospeso = y > 0.11
      if (sospeso) inAria++
      else aTerra++
      for (const p of proiezioni) {
        expect(visibili(f, 1.5, p, MISURE)).toEqual(!sospeso && z <= 15 ? VISTI : SPARITI)
        expect(visibili(f, 1.499, p, MISURE)).toEqual(f.posizione(1.499).z <= 15 ? VISTI : SPARITI)
      }
    }
    expect(inAria).toBeGreaterThan(10)
    expect(aTerra).toBeGreaterThan(1000)
  })
})

describe('S6.9 B: rete esterna', () => {
  it.each([-1, 1])('un pallone uscito di lato che torna verso la porta si ferma a 3,83 m e cade a terra (lato %i)', (lato) => {
    const { posizione, toccoRete, durata } = fine('Fuori', v(4.2 * lato, 1.2, -0.15), v(-5 * lato, 0, -10))
    // 0,37 m a 5 m/s che calano: t − t²/3 = 0,074
    const arresto = 1.5 * (1 - Math.sqrt(1 - (2 * 0.37) / 7.5))
    vicini(posizione(arresto - 0.02), v(lato * (4.2 - 5 * (arresto - 0.02 - (arresto - 0.02) ** 2 / 3)), 1.2 - (9.81 * (arresto - 0.02) ** 2) / 2, -0.15 - 10 * (arresto - 0.02 - (arresto - 0.02) ** 2 / 3)))
    for (const t of [arresto, 0.2, 0.4, 1, 1.5, 3]) {
      const s = Math.min(t, 1.5)
      vicini(posizione(t), v(3.83 * lato, Math.max(0.11, 1.2 - (9.81 * s * s) / 2), -0.89))
    }
    expect(posizione(1.5).y).toBe(0.11)
    // La rete non si gonfia
    expect({ toccoRete, durata }).toEqual({ toccoRete: null, durata: 1.5 })
  })

  it.each([-1, 1])('se è già più vicino e si avvicina si ferma subito, se si allontana no (lato %i)', (lato) => {
    const vicino = fine('Palo', v(3.7 * lato, 0.8, -0.2), v(-2 * lato, 1, -3))
    for (const t of ISTANTI) expect([vicino.posizione(t).x, vicino.posizione(t).z]).toEqual([3.7 * lato, -0.2])
    expect(vicino.posizione(1.5).y).toBe(0.11)
    const lontano = fine('Palo', v(3.7 * lato, 0.8, -0.2), v(2 * lato, 1, -3))
    vicini({ ...lontano.posizione(1.5), y: 0 }, v((3.7 + 2 * 0.75) * lato, 0, -0.2 - 3 * 0.75))
  })

  it.each([-1, 1])('se arriva appena sopra la rete e le ricadrebbe dentro si ferma e cade all\'esterno (lato %i)', (lato) => {
    const { posizione } = fine('Fuori', v(4 * lato, 2.7, -0.15), v(-3 * lato, 0, -4))
    // A 2,50 m ci arriva dopo 0,2 s, a z = -0,91 e 0,4 m più in dentro
    for (const t of [0.1, 0.2, 0.5, 1.5]) expect(posizione(t).x).toBeCloseTo(3.83 * lato, 9)
    expect(posizione(1.5).y).toBe(0.11)
  })

  it.each([
    ['passa dietro la rete', v(4.5, 1, -0.15), v(-3, 0, -20)],
    ['passa sopra la rete', v(4.2, 3.5, -0.15), v(-10, 0, -20)],
    ['è uscito sopra la porta', v(3.5, 3, -0.15), v(-1, 0, -2)],
  ])('se %s prosegue', (_, p, w) => {
    const { posizione } = fine('Fuori', p, w)
    for (const t of [0.05, 0.1, 0.5, 1.5]) {
      const s = t - (t * t) / 3
      vicini({ ...posizione(t), y: 0 }, v(p.x + w.x * s, 0, p.z + w.z * s))
    }
  })

  it('nelle punizioni della griglia nessun pallone uscito di lato attraversa il fianco, da entrambi i lati', () => {
    const fermati = { '-1': 0, '1': 0 }
    let usciti = 0
    for (const { partenza } of [...PARTENZE, { partenza: v(-12, 0.11, 25) }, { partenza: v(12, 0.11, 25) }]) {
      for (const seed of [0, 1]) {
        const scenario = creaScenario('punizioni', seed, partenza)
        for (const comando of comandiGriglia()) {
          const tiro = creaTiro(scenario, comando)
          while (!tiro.finito()) tiro.passo()
          const i = tiro.istantanea()
          const p = i.pallone.posizione
          if (situazioneFinale(i, MISURE) !== 'B' || Math.abs(p.x) < 3.66) continue
          usciti++
          const { posizione, toccoRete, tocchi } = creaFineTiro(i, MISURE)
          expect({ toccoRete, tocchi }).toEqual({ toccoRete: null, tocchi: [] })
          const lato = Math.sign(p.x) as -1 | 1
          for (const t of ISTANTI) {
            const q = posizione(t)
            if (q.z >= -1.5 && q.y <= 2.5) expect(q.x * lato, `${JSON.stringify({ partenza, seed, comando })} a ${t} s`).toBeGreaterThanOrEqual(Math.min(3.83, Math.abs(p.x)) - 1e-9)
          }
          const fermo = posizione(1.5)
          if (Math.abs(fermo.x * lato - 3.83) < 1e-9) {
            fermati[lato]++
            expect(fermo.y).toBe(0.11)
          }
        }
      }
    }
    expect(usciti).toBeGreaterThan(1000)
    expect(Math.min(...Object.values(fermati))).toBeGreaterThan(5)
  })
})
