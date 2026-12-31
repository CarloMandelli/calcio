import { describe, expect, it } from 'vitest'
import { portiereAl, portiereFermo, type PianoPortiere } from '../../src/avversari/portiere'
import type { Comando, Modalita, Vec3 } from '../../src/comune/tipi'
import { GIOCATORI, LUCE } from '../../src/rendering/aspetto-figure'
import { creaGiocatori } from '../../src/rendering/disegno-figure'
import { figuraBarriera, scheletroGiocatore } from '../../src/rendering/figura-barriera'
import { figuraPortiere, misuraFigura, type PortiereVisto } from '../../src/rendering/figura-portiere'
import { vesti, type PezzoIn } from '../../src/rendering/figura-umana'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { comandiGriglia } from '../supporto/griglia'
import { tiroMostrato, type TiroMostrato } from '../supporto/movimento'
import { PARTENZE } from '../supporto/punizioni'
import { copertura, dalContorno, dentroIlContorno, FILA, GIOCATORE, POSE, sporgenza, varchi, type Punto } from '../supporto/sagome'

const IN_PIEDI: PortiereVisto = portiereFermo(creaScenario('rigori', 0).portiere)
const contorni = (figura: readonly { contorno: Punto[] }[]) => figura.map(({ contorno }) => contorno)
const pezzo = <P>(figura: PezzoIn<P>[], nome: string) => figura.find(({ parte }) => parte === nome)!
const area = (c: readonly Punto[]) =>
  Math.abs(c.reduce((s, a, i) => s + a.x * c[(i + 1) % c.length]!.y - c[(i + 1) % c.length]!.x * a.y, 0)) / 2
const estremi = (punti: readonly Punto[], asse: 'x' | 'y') => {
  const valori = punti.map((q) => q[asse])
  return { da: Math.min(...valori), a: Math.max(...valori), centro: (Math.min(...valori) + Math.max(...valori)) / 2 }
}
/** I quattro giocatori visti di fronte, uno ogni mezzo metro. */
const FIGURE = figuraBarriera(FILA.map(({ piedi }) => piedi))
const TUTTE = [
  { nome: 'portiere', figura: figuraPortiere(IN_PIEDI) as PezzoIn<Punto>[], altezza: 2.1 },
  ...FIGURE.map((figura, i) => ({ nome: `giocatore ${i + 1}`, figura: figura as PezzoIn<Punto>[], altezza: [1.8, 1.76, 1.79, 1.75][i]! })),
]

describe('S17.1 S17.2 proporzioni e divisa', () => {
  it.each(TUTTE)('$nome: testa, spalle e mani di un uomo adulto', ({ figura, altezza }) => {
    const testa = estremi(pezzo(figura, 'viso').contorno, 'y')
    expect(testa.a).toBeCloseTo(altezza, 9)
    const quota = (testa.a - testa.da) / altezza
    expect(quota).toBeGreaterThanOrEqual(1 / 8)
    expect(quota).toBeLessThanOrEqual(1 / 6.5)
    // Dentro la testa, in alto
    const capelli = estremi(pezzo(figura, 'capelli').contorno, 'y')
    expect(capelli.a).toBeCloseTo(altezza, 9)
    expect(capelli.da).toBeGreaterThan(testa.da)

    const busto = pezzo(figura, 'busto').contorno
    const { da, a } = estremi(busto, 'y')
    const larghezza = (basso: number, alto: number) => {
      const x = estremi(busto.filter((q) => q.y >= da + basso * (a - da) && q.y <= da + alto * (a - da)), 'x')
      return x.a - x.da
    }
    expect(larghezza(0.6, 1)).toBeGreaterThan(larghezza(0, 0.05))
    // Tra bacino e metà coscia
    const bacino = estremi(pezzo(figura, 'bacino').contorno, 'y')
    const coscia = estremi(pezzo(figura, 'pantaloncino destra').contorno, 'y')
    for (const lato of ['sinistra', 'destra']) {
      const mano = estremi(pezzo(figura, `mano ${lato}`).contorno, 'y').centro
      expect(mano).toBeLessThanOrEqual(bacino.a)
      expect(mano).toBeGreaterThanOrEqual(coscia.centro)
    }
    const materiali = new Set(figura.map(({ materiale }) => materiale))
    for (const materiale of ['pelle', 'capelli', 'maglia', 'pantaloncini', 'calzettoni', 'scarpe'] as const) expect(materiali).toContain(materiale)
    expect(new Set(figura.map(({ parte }) => parte)).size, 'nomi unici').toBe(figura.length)
  })

  it.each(TUTTE)('$nome: tra pantaloncini e calzettoni si vede il ginocchio, e la scarpa non è coperta', ({ figura }) => {
    for (const lato of ['sinistra', 'destra']) {
      const orlo = estremi(pezzo(figura, `pantaloncino ${lato}`).contorno, 'y').da
      const calzettone = estremi(pezzo(figura, `calzettone ${lato}`).contorno, 'y')
      expect(orlo - calzettone.a).toBeGreaterThan(0.05)
      expect(calzettone.da).toBeGreaterThanOrEqual(estremi(pezzo(figura, `scarpa ${lato}`).contorno, 'y').a - 0.01)
    }
  })
})

describe('S17.3 S17.10 parte in ombra', () => {
  it.each(TUTTE)('$nome in piedi: a destra in ogni pezzo verticale, su meno di metà della maglia', ({ figura }) => {
    for (const { parte, contorno, ombra } of figura) {
      expect(ombra, parte).not.toBeNull()
      expect(area(ombra!) / area(contorno), parte).toBeLessThan(0.5)
      // Scarpe e avambracci dei giocatori sono di traverso
      if (/^(scarpa|avambraccio)/.test(parte)) continue
      expect(estremi(ombra!, 'x').centro, parte).toBeGreaterThan(estremi(contorno, 'x').centro)
      expect(estremi(ombra!, 'x').a, parte).toBeCloseTo(estremi(contorno, 'x').a, 9)
    }
  })

  it('mentre il corpo ruota la fascia si stringe e cambia lato senza scatti, e non supera mai metà della maglia', () => {
    const k = scheletroGiocatore(GIOCATORI[0])
    const quote = (gradi: number) => {
      const t = (gradi * Math.PI) / 180
      // La luce vista dal corpo inclinato
      const luce = { s: LUCE.x * Math.sin(t) + LUCE.y * Math.cos(t), lato: LUCE.x * Math.cos(t) - LUCE.y * Math.sin(t) }
      return vesti(k, GIOCATORI[0].corpo, luce).map(({ contorno, ombra }) => {
        const piano = (c: typeof contorno) => c.map(({ s, lato }) => ({ x: lato, y: s }))
        return ombra ? area(piano(ombra)) / area(piano(contorno)) : 0
      })
    }
    let prima = quote(-180)
    let minima = 1
    for (let gradi = -179.5; gradi <= 180; gradi += 0.5) {
      const ora = quote(gradi)
      ora.forEach((quota, i) => {
        expect(Math.abs(quota - prima[i]!)).toBeLessThan(0.01)
        expect(quota).toBeLessThan(0.45)
        minima = Math.min(minima, quota)
      })
      prima = ora
    }
    expect(minima).toBeLessThan(0.005)
  })
})

describe('S17.5 giocatori diversi, sempre gli stessi al loro posto', () => {
  it('ogni coppia differisce in almeno due aspetti tra capelli, carnagione e altezza', () => {
    GIOCATORI.forEach((a, i) =>
      GIOCATORI.slice(i + 1).forEach((b) => {
        const diversi = [
          a.tinte.capelli[0] !== b.tinte.capelli[0] || a.corpo.taglio !== b.corpo.taglio,
          a.tinte.pelle[0] !== b.tinte.pelle[0],
          Math.abs(a.altezza - b.altezza) >= 0.03 - 1e-9,
        ]
        expect(diversi.filter(Boolean).length).toBeGreaterThanOrEqual(2)
        for (const materiale of ['maglia', 'pantaloncini', 'calzettoni', 'scarpe'] as const) expect(a.tinte[materiale]).toEqual(b.tinte[materiale])
      }),
    )
    for (const { altezza } of GIOCATORI) {
      expect(altezza).toBeGreaterThanOrEqual(1.75)
      expect(altezza).toBeLessThanOrEqual(1.8)
    }
  })

  it.each(PARTENZE)('il posto decide il giocatore, da ogni partenza e nel salto: $zona', ({ partenza }) => {
    for (let seed = 0; seed < 10; seed++) {
      const { giocatori } = creaScenario('punizioni', seed, partenza).barriera
      const cime = figuraBarriera(giocatori.map((g) => ({ ...g, y: 0.3 }))).map((figura) => estremi(pezzo(figura, 'viso').contorno, 'y').a - 0.3)
      cime.forEach((cima, posto) => expect(cima).toBeCloseTo([1.8, 1.76, 1.79, 1.75][posto]!, 9))
    }
  })
})

describe('S17.6 S17.7 figura e sagoma', () => {
  it.each(POSE)('portiere $nome: copre almeno il $minima% della sagoma, senza varchi per un pallone', (posa) => {
    const figura = contorni(figuraPortiere(posa))
    expect(copertura(posa.capsula, figura)).toBeGreaterThanOrEqual(posa.minima)
    expect(sporgenza(posa.capsula, figura)).toBeLessThanOrEqual(0.1)
    expect(varchi([posa.capsula], figura)).toEqual([])
  })

  // Quote coperte dalla figura della 1.0.12 nei tuffi con `posa` 0; 0,2; 0,4; 0,6; 0,8; 1
  it.each([
    { piega: 0, prima: [96.9, 92.8, 91.2, 98.3, 96.9, 95.6] },
    { piega: 0.5, prima: [93.3, 89.7, 89, 96.9, 96.2, 95.6] },
    { piega: 1, prima: [90.7, 87.3, 87.2, 95.7, 95.5, 95.6] },
  ])('anche tra una posa e l\'altra del tuffo perde al massimo 5 punti: piega $piega', ({ piega, prima }) => {
    const punto = (x: number, y: number) => ({ x, y, z: 0 })
    const piano: PianoPortiere = { zona: 'destra', ritardo: 0, inizioTuffo: 0.15 * piega, da: punto(0, 0.95), a: punto(1.7, 1.3), inclinazione: 1.1 }
    prima.forEach((quota, i) => {
      const p = portiereAl(piano, piano.inizioTuffo + 0.04 * i + 1e-9)
      expect(copertura(p.capsula, contorni(figuraPortiere(p))), `posa ${p.posa}`).toBeGreaterThanOrEqual(quota - 5)
    })
  })

  it('in piedi sporge al massimo di 0,07 m: il movimento sul posto avrà spazio', () => {
    expect(sporgenza(POSE[0]!.capsula, contorni(figuraPortiere(POSE[0]!)))).toBeLessThanOrEqual(0.07)
  })

  it('ogni giocatore copre la sua sagoma e tra due vicini non passa un pallone', () => {
    const figure = FIGURE.map(contorni)
    figure.forEach((figura, i) => {
      const { sagoma } = FILA[i]!
      expect(copertura(sagoma, figura), `giocatore ${i + 1}`).toBeGreaterThanOrEqual(GIOCATORE.minima)
      expect(sporgenza(sagoma, figura)).toBeLessThanOrEqual(0.1)
    })
    expect(varchi(FILA.map(({ sagoma }) => sagoma), figure.flat())).toEqual([])
  })

  it('i varchi si vedono: senza un braccio e metà busto un pallone passerebbe', () => {
    const posa = POSE.find(({ nome }) => nome === 'al centro a braccia alzate')!
    const senza = contorni(figuraPortiere(posa).filter(({ parte }) => !/destra|busto/.test(parte)))
    expect(varchi([posa.capsula], senza).length).toBeGreaterThan(20)
  })

  it('mentre le braccia salgono i guanti passano accanto al viso, non davanti', () => {
    for (const verso of [-1, 1])
      for (let i = 0; i <= 100; i++) {
        const posa = i / 200
        const inclinazione = verso * 1.1 * posa
        const capsula = { da: { x: -0.8 * Math.sin(inclinazione), y: 1.2 - 0.8 * Math.cos(inclinazione), z: 0 }, a: { x: 0, y: 0, z: 0 }, raggio: 0.2 }
        const lungo = 0.95 + 0.45 * posa
        capsula.a = { x: lungo * Math.sin(inclinazione), y: 1.2 + lungo * Math.cos(inclinazione), z: 0 }
        const figura = figuraPortiere({ capsula, posa, preparazione: 0 })
        const viso = pezzo(figura, 'viso').contorno
        const guanti = figura.filter(({ materiale }) => materiale === 'guanti').flatMap(({ contorno }) => contorno)
        for (const [punti, altro] of [[guanti, [viso]], [viso, contorni(figura.filter(({ materiale }) => materiale === 'guanti'))]] as const)
          for (const q of punti)
            for (const c of altro) if (dentroIlContorno(q, c)) expect(dalContorno(q, c), `posa ${posa}`).toBeLessThanOrEqual(0.01)
      }
  })
})

describe('S17.6-S17.8 tiri veri, in tutte le pose di S16', () => {
  const comandi = comandiGriglia().filter((_, i) => i % 31 === 0)
  const tiri: { caso: string; tiro: TiroMostrato }[] = []
  const aggiungi = (modalita: Modalita, partenza: Vec3 | undefined, comando: Comando, seed: number) =>
    tiri.push({
      caso: `${modalita} ${partenza?.x} ${JSON.stringify(comando)} seed ${seed}`,
      tiro: tiroMostrato(creaScenario(modalita as 'punizioni', seed, partenza), comando),
    })
  for (const comando of comandi)
    for (let seed = 0; seed < 4; seed++) {
      aggiungi('rigori', undefined, comando, seed)
      aggiungi('punizioni', PARTENZE[seed % 3]!.partenza, comando, seed)
    }

  it('fino allo stacco sporge al massimo di 0,10 m, non va sotto terra e non ha varchi', () => {
    let massima = 0
    tiri.forEach(({ caso, tiro: { corpo, portiere: m } }, n) => {
      for (let t = 0, i = 0; t < m.stacco; t += 1 / 60, i++) {
        const p = corpo(t)
        const figura = contorni(figuraPortiere(p))
        const sporge = sporgenza(p.capsula, figura)
        massima = Math.max(massima, sporge)
        expect(sporge, `${caso}, ${t} s`).toBeLessThanOrEqual(0.1)
        expect(Math.min(...figura.flat().map(({ y }) => y)), `${caso}, ${t} s`).toBeGreaterThanOrEqual(-1e-9)
        // La griglia è lenta: un istante ogni tanto
        if ((n + i) % 37 !== 0) continue
        expect(varchi([p.capsula], figura), `${caso}, ${t} s`).toEqual([])
      }
    })
    expect(massima).toBeGreaterThan(0.05)
  })

  it('stessi pezzi in ogni posa e nessuno scatto di contorni e ombre, nemmeno allo stacco e quando le mani si liberano', () => {
    const nomi = figuraPortiere(IN_PIEDI).map(({ parte, materiale }) => `${parte} ${materiale}`).sort()
    const viste = { tuffo: 0, raccolta: 0, chinato: 0, presa: 0, davanti: 0 }
    /** In così poco tempo si muove di 5 mm, cioè 0,2 px nel rigore, solo ciò che scatta. */
    const BREVE = 1e-5
    const SCATTO = 0.005
    for (const { caso, tiro: { portiere: m } } of tiri) {
      const istanti = [m.stacco - BREVE / 2, m.inizioRialzata ?? 0]
      for (let t = 0; t < m.fine + 0.1; t += 1 / 30) istanti.push(t)
      for (const t of istanti.filter((s) => s >= 0)) {
        const [prima, dopo] = [m.portiere(t), m.portiere(t + BREVE)]
        if (prima.raccolta) viste.raccolta++
        if (prima.chinato) viste.chinato++
        if (prima.bracciaDavanti) viste.davanti++
        if (prima.posa === 1) viste.tuffo++
        if (m.presa && t > m.stacco) viste.presa++
        const [a, b] = [figuraPortiere(prima), figuraPortiere(dopo)]
        expect(a.map(({ parte, materiale }) => `${parte} ${materiale}`).sort()).toEqual(nomi)
        for (const x of a) {
          const y = pezzo(b, x.parte)
          const dove = `${caso}, ${t} s, ${x.parte}`
          // A terra il taglio cambia i vertici: conta la distanza dal contorno
          const scarto = (da: Punto[], a: Punto[]) => Math.max(...da.map((q) => dalContorno(q, a)))
          expect(Math.max(scarto(x.contorno, y.contorno), scarto(y.contorno, x.contorno)), dove).toBeLessThan(SCATTO)
          expect(Math.abs(area(x.contorno) - area(y.contorno)), dove).toBeLessThan(1e-4)
          expect(Math.abs(area(x.ombra ?? []) - area(y.ombra ?? [])), `ombra, ${dove}`).toBeLessThan(1e-4)
        }
      }
    }
    for (const [posa, quante] of Object.entries(viste)) expect(quante, posa).toBeGreaterThan(10)
  })

  it('chi si rialza poggia le scarpe intere sul prato', () => {
    const intera = area(pezzo(figuraPortiere(IN_PIEDI), 'scarpa destra').contorno)
    let visti = 0
    for (const { caso, tiro: { portiere: m } } of tiri) {
      if (m.inizioRialzata === null) continue
      for (let t = m.inizioRialzata; t <= m.fine; t += 1 / 60) {
        const p = m.portiere(t)
        if (p.raccolta < 0.25) continue
        visti++
        for (const lato of ['sinistra', 'destra']) {
          const scarpa = pezzo(figuraPortiere(p), `scarpa ${lato}`).contorno
          expect(area(scarpa), `${caso}, ${t} s`).toBeCloseTo(intera, 6)
        }
      }
    }
    expect(visti).toBeGreaterThan(500)
  })

  it('chinato: cima a 1,08 m, testa davanti al busto, piedi larghi 0,52 m con un varco di 0,18', () => {
    const chinati = tiri.filter(({ tiro }) => tiro.portiere.presa?.raccoglie)
    expect(chinati.length).toBeGreaterThan(3)
    for (const { tiro: { portiere: m } } of chinati) {
      const p = m.portiere(m.stacco + 0.25)
      expect(p.chinato).toBeCloseTo(1, 9)
      const figura = figuraPortiere(p)
      const { base } = misuraFigura(p)
      expect(estremi(pezzo(figura, 'viso').contorno, 'y').a).toBeCloseTo(1.08, 2)
      expect(figura.findIndex(({ parte }) => parte === 'viso')).toBeGreaterThan(figura.findIndex(({ parte }) => parte === 'busto'))
      const [sinistra, destra] = ['sinistra', 'destra'].map((lato) => estremi(pezzo(figura, `scarpa ${lato}`).contorno, 'x'))
      expect(destra!.a - sinistra!.da).toBeCloseTo(0.52, 1)
      expect(destra!.da - sinistra!.a).toBeGreaterThan(0.17)
      expect(Math.abs(base.x - (destra!.a + sinistra!.da) / 2)).toBeLessThan(0.01)
    }
  })
})

it('S17.24 la figura fino allo stacco dipende solo da capsula, posa e preparazione', () => {
  const p = portiereAl(tiroMostrato(creaScenario('rigori', 3), { u: 0.5, v: 0, potenza: 0.6 }).svolto.piano!, 0.45)
  const { capsula, posa, preparazione } = p
  expect(figuraPortiere({ capsula, posa, preparazione })).toEqual(figuraPortiere(p))
})

describe('S17.25 i giocatori sono immagini pronte', () => {
  /** Un canvas che conta quante volte lo si prepara e dove lo si copia. */
  function prova() {
    const scala = { a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 }
    const copie: { x: number; y: number }[] = []
    let preparazioni = 0
    const contesto = (metodi: object) => new Proxy({ ...metodi }, { get: (o, nome) => Reflect.get(o, nome) ?? (() => {}) }) as unknown as CanvasRenderingContext2D
    const giocatori = creaGiocatori(
      () => ({ width: 0, height: 0, getContext: () => (preparazioni++, contesto({})) }) as unknown as HTMLCanvasElement,
    )
    const ctx = contesto({ getTransform: () => scala, drawImage: (_: unknown, x: number, y: number) => copie.push({ x, y }) })
    return { giocatori, ctx, copie, quante: () => preparazioni }
  }
  const { partenza, barriera } = creaScenario('punizioni', 1, PARTENZE[1]!.partenza)
  const p = creaProiezione('punizioni', partenza, 390, 540)
  const alti = (y: number) => barriera.giocatori.map((g) => ({ ...g, y }))

  it('una preparazione per posto e per inquadratura; nel salto solo copie, più in alto e a pixel interi', () => {
    const { giocatori, ctx, copie, quante } = prova()
    for (const y of [0, 0.1, 0.45]) alti(y).forEach((_, posto) => giocatori.copia(ctx, p, alti(y), posto, 'a'))
    expect(quante()).toBe(4)
    expect(copie).toHaveLength(12)
    alti(0).forEach((g, posto) => {
      const [aTerra, , inAria] = [copie[posto]!, copie[4 + posto]!, copie[8 + posto]!]
      expect(inAria.x).toBe(aTerra.x)
      expect(Number.isInteger(inAria.y)).toBe(true)
      expect(Math.abs(inAria.y - aTerra.y - 2 * (p.proietta({ ...g, y: 0.45 }).y - p.proietta(g).y))).toBeLessThanOrEqual(0.5)
    })
    giocatori.copia(ctx, p, alti(0), 0, 'b')
    expect(quante(), 'altra inquadratura').toBe(5)
    giocatori.copia(ctx, p, alti(0).map((g) => ({ ...g, x: g.x + 1 })), 0, 'b')
    expect(quante(), 'altra barriera dallo stesso punto').toBe(6)
  })

  it('il bordo di "Barriera" è un\'altra immagine, preparata solo quando serve', () => {
    const { giocatori, ctx, quante } = prova()
    giocatori.copia(ctx, p, alti(0), 0, 'a')
    for (let i = 0; i < 3; i++) giocatori.copia(ctx, p, alti(0), 0, 'a', true)
    giocatori.copia(ctx, p, alti(0), 0, 'a')
    expect(quante()).toBe(2)
  })
})
