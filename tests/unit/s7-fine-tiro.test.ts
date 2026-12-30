import { describe, expect, it } from 'vitest'
import type { Esito, Vec3 } from '../../src/comune/tipi'
import { DT, PARTENZA_RIGORE } from '../../src/fisica/costanti'
import { creaFineTiro, siDisegna, situazioneFinale, visibili } from '../../src/rendering/fine-tiro'
import { ondeggia } from '../../src/rendering/onda-rete'
import { creaProiezione } from '../../src/rendering/proiezione'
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
    for (const i of FINALI) {
      const { posizione } = creaFineTiro(i, MISURE)
      for (const t of ISTANTI) expect(posizione(t).y).toBeGreaterThanOrEqual(0.11 - 1e-9)
      expect(posizione(9)).toEqual(posizione(1.5))
    }
  })

  it('comincia dalla posizione e dalla velocità dell\'ultima istantanea, senza scatti', () => {
    for (const i of FINALI) {
      const { situazione, posizione, toccoRete } = creaFineTiro(i, MISURE)
      const { posizione: p, velocita: w } = i.pallone
      vicini(posizione(0), p)
      // Contro la rete o a terra la velocità cambia: lì si ferma per regola
      if (situazione === 'D' || p.y < 0.2 || (toccoRete && toccoRete.tempo < DT)) continue
      const dopo = posizione(DT)
      for (const asse of ['x', 'y', 'z'] as const) {
        expect(Math.abs((dopo[asse] - p[asse]) / DT - w[asse])).toBeLessThan(0.15)
      }
    }
  })

  it('D: non si muove', () => {
    const { posizione, durata, toccoRete } = fine('Parata', v(1, 1.4, 0.3), v(2, 3, -4))
    for (const t of ISTANTI) expect(posizione(t)).toEqual(v(1, 1.4, 0.3))
    expect({ durata, toccoRete }).toEqual({ durata: 0, toccoRete: null })
  })

  it.each([
    ['fermo', v(0, 0, 0)],
    ['che scende', v(0.1, -0.2, -0.1)],
    // La spinta verso l'alto non conta: non deve risalire
    ['che sale', v(0.1, 0.2, 0.1)],
  ])('D: un pallone %s in aria con z > 2 cade in verticale fino a terra', (_, w) => {
    const p = v(3, 2.2, 12)
    const { situazione, posizione, durata, toccoRete } = fine('Barriera', p, { ...w, z: Math.min(0, w.z) })
    expect({ situazione, toccoRete }).toEqual({ situazione: 'D', toccoRete: null })
    vicini(posizione(0), p)
    let prima = p.y
    for (const t of ISTANTI) {
      const { x, y, z } = posizione(t)
      expect([x, z]).toEqual([3, 12])
      expect(y).toBeCloseTo(Math.max(0.11, 2.2 + Math.min(0, w.y) * t - (9.81 * t * t) / 2), 9)
      expect(y).toBeLessThanOrEqual(prima)
      prima = y
    }
    expect(posizione(durata).y).toBeCloseTo(0.11, 9)
    expect(posizione(durata - 0.02).y).toBeGreaterThan(0.12)
    expect(durata).toBeLessThan(0.7)
  })

  it.each([
    ['vicino alla porta', v(1, 1.4, 2)],
    ['a terra', v(1, 0.11, 12)],
  ])('D: %s non si muove', (_, p) => {
    const { situazione, posizione, durata } = fine('Barriera', p, v(0, -0.1, 0))
    expect({ situazione, durata }).toEqual({ situazione: 'D', durata: 0 })
    for (const t of ISTANTI) expect(posizione(t)).toEqual(p)
  })
})

describe('S7.1 A: gol', () => {
  it('resta nella rete e a 1,5 s è a terra dentro la porta', () => {
    let gol = 0
    for (const i of FINALI) {
      if (i.esito !== 'Gol') continue
      gol++
      const { posizione } = creaFineTiro(i, MISURE)
      const p = i.pallone.posizione
      for (const t of ISTANTI) {
        const q = posizione(t)
        expect(q.z).toBeGreaterThanOrEqual(-1.39 - 1e-9)
        expect(q.z).toBeLessThanOrEqual(-0.11)
        expect(Math.abs(q.x)).toBeLessThanOrEqual(Math.max(3.61, Math.abs(p.x)) + 1e-9)
        expect(q.y).toBeLessThanOrEqual(Math.max(2.39, p.y) + 1e-9)
      }
      expect(posizione(1.5).y).toBeCloseTo(0.11, 9)
    }
    expect(gol).toBeGreaterThan(1000)
  })

  it('al fondo si fermano x e z, e il pallone cade', () => {
    const { posizione, toccoRete } = fine('Gol', v(1, 1.5, -0.11), v(2, 0, -20))
    // 1,28 m a 20 m/s che calano: t − t²/3 = 0,064
    expect(toccoRete!.tempo).toBeCloseTo(0.0654, 3)
    vicini(toccoRete!.punto, posizione(toccoRete!.tempo))
    expect(toccoRete!.punto.z).toBeCloseTo(-1.39, 9)
    const [a, b] = [posizione(0.2), posizione(1.5)]
    expect(a.x).toBeCloseTo(1 + 2 * 0.064, 9)
    vicini({ ...b, y: 0 }, { ...a, y: 0 })
    expect(a.y).toBeCloseTo(1.5 - (9.81 * 0.04) / 2, 9)
    expect(b.y).toBe(0.11)
  })

  it.each([1, -1])('a un fianco si ferma solo x (lato %i)', (lato) => {
    const { posizione, toccoRete } = fine('Gol', v(3.5 * lato, 0.5, -0.11), v(4 * lato, 0, -2))
    const { tempo, punto } = toccoRete!
    expect(punto.x).toBeCloseTo(3.61 * lato, 9)
    expect(punto.z).toBeGreaterThan(-1.39)
    expect(posizione(tempo + 0.3).x).toBeCloseTo(3.61 * lato, 9)
    expect(posizione(tempo + 0.3).z).toBeLessThan(punto.z - 0.1)
  })

  it('al tetto la velocità verticale si annulla e il pallone ricade', () => {
    const { posizione, toccoRete } = fine('Gol', v(0, 2, -0.11), v(0, 6, -1))
    const { tempo, punto } = toccoRete!
    expect(punto.y).toBeCloseTo(2.39, 9)
    expect(posizione(tempo - 0.01).y).toBeLessThan(2.39)
    expect(posizione(tempo + 0.2).y).toBeCloseTo(2.39 - (9.81 * 0.04) / 2, 9)
  })

  it('se parte già oltre un fianco o il tetto, il limite è la posizione di partenza', () => {
    const { posizione, toccoRete } = fine('Gol', v(-3.65, 2.43, -0.11), v(-3, 2, -4))
    expect(toccoRete).toMatchObject({ tempo: 0, punto: { x: -3.65, y: 2.43 } })
    for (const t of ISTANTI) expect(posizione(t).x).toBe(-3.65)
    expect(posizione(0.1).y).toBeCloseTo(2.43 - (9.81 * 0.01) / 2, 9)
  })

  it('un pallone lento non arriva alla rete', () => {
    expect(fine('Gol', v(0, 0.11, -0.11), v(0, 0, -1.7)).toccoRete).toBeNull()
    expect(fine('Gol', v(0, 0.11, -0.11), v(0, 0, -1.72)).toccoRete).not.toBeNull()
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
    const casi = [...FINALI.map((i) => creaFineTiro(i, MISURE)), ...laterali].filter((f) => f.situazione === 'B')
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
    for (const f of FINALI.map((i) => creaFineTiro(i, MISURE)).filter((f) => f.situazione === 'C')) {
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
    // La rete non ondeggia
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
          const { posizione, toccoRete } = creaFineTiro(i, MISURE)
          expect(toccoRete).toBeNull()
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

describe('Onda della rete', () => {
  const tocco = v(1, 1.2, -1.39)
  it('è ferma prima, a 400 ms e dopo; in mezzo si muove', () => {
    const q = v(1.6, 1.5, -1.5)
    for (const t of [-0.1, 0, 0.4, 0.5]) expect(ondeggia(q, tocco, t)).toEqual(q)
    expect(ondeggia(q, tocco, 0.05)).not.toEqual(q)
    vicini(ondeggia(q, tocco, 0.0001), q, 2)
    vicini(ondeggia(q, tocco, 0.3999), q, 2)
  })
  it('non stacca la rete dai pali, dalla traversa e da terra', () => {
    for (const q of [v(3.72, 1, 0), v(1, 2.5, 0), v(1, 0, -1.5)]) vicini(ondeggia(q, tocco, 0.05), q)
  })
})
