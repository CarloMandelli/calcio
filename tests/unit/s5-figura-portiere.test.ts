import { describe, expect, it } from 'vitest'
import { pianificaPortiere, portiereAl, portiereFermo, type PianoPortiere, type Portiere, type SceltePortiere } from '../../src/avversari/portiere'
import { PARTENZA_RIGORE } from '../../src/fisica/costanti'
import { lancia } from '../../src/fisica/lancio'
import { figuraPortiere, misuraFigura, type Parte } from '../../src/rendering/figura-portiere'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'
import { pianoPer, zonaScelta } from '../supporto/portiere'

const TIRI = comandiGriglia().filter((_, i) => i % 7 === 0)
type Capsula = Portiere['capsula']

/** Il portiere a tuffo finito, con il primo seed che dà la zona cercata. Dal piano: il tiro può finire prima del tuffo. */
function finale(zona: 'lato' | 'centro'): Portiere {
  for (let seed = 0; ; seed++) {
    const portiere = portiereAl(pianoPer(creaScenario('rigori', seed), { u: 0, v: 0, potenza: 0.5 }), 10)
    const { da, a } = portiere.capsula
    // Un tuffo intero: vicino a terra la capsula si accorcia
    const intero = Math.hypot(a.x - da.x, a.y - da.y) > 2.2 - 1e-9
    if (intero && (a.x === da.x) === (zona === 'centro')) return portiere
  }
}

const parti = (figura: Parte[], nome: Parte['nome']) => figura.filter((p) => p.nome === nome)

/** Estensione lungo l'asse, dai piedi, e larghezza di una parte: misurate dai contorni, in m. */
function misura(portiere: Portiere, nome: Parte['nome']) {
  const { da, a } = portiere.capsula
  const lunghezza = Math.hypot(a.x - da.x, a.y - da.y)
  const asse = { x: (a.x - da.x) / lunghezza, y: (a.y - da.y) / lunghezza }
  const figura = figuraPortiere(portiere)
  const lungo = ({ x, y }: { x: number; y: number }) => (x - da.x) * asse.x + (y - da.y) * asse.y
  const traverso = ({ x, y }: { x: number; y: number }) => (x - da.x) * asse.y - (y - da.y) * asse.x
  const piedi = Math.min(...parti(figura, 'gambe').flatMap((p) => p.contorno.map(lungo)))
  const contorni = parti(figura, nome).map(({ contorno }) => {
    const s = contorno.map(lungo)
    const l = contorno.map(traverso)
    return {
      da: Math.min(...s) - piedi,
      a: Math.max(...s) - piedi,
      sinistra: Math.min(...l),
      destra: Math.max(...l),
    }
  })
  return contorni.sort((p, q) => p.sinistra - q.sinistra)
}

/** Distanza tra i due piedi a terra, in m. */
function varcoAiPiedi(portiere: Portiere): number {
  const [sinistra, destra] = parti(figuraPortiere(portiere), 'gambe').map(({ contorno }) => {
    const { asse, base } = misuraFigura(portiere)
    return contorno
      .filter(({ x, y }) => Math.abs((x - base.x) * asse.x + (y - base.y) * asse.y) < 1e-9)
      .map(({ x, y }) => (x - base.x) * asse.y - (y - base.y) * asse.x)
  })
  return Math.min(...destra!) - Math.max(...sinistra!)
}

const vicino = (n: number) => expect.closeTo(n, 9)

describe('S5 posa', () => {
  it('è 0 fino all\'inizio del tuffo, 1 da 0,2 s dopo, e nel mezzo cresce in proporzione al tempo', () => {
    for (let seed = 0; seed < 60; seed++) {
      const scenario = creaScenario('rigori', seed)
      expect(portiereFermo(scenario.portiere).posa).toBe(0)
      const { inizioTuffo } = pianoPer(scenario, TIRI[seed]!)
      const tiro = creaTiro(scenario, TIRI[seed]!)
      while (tiro.istantanea().esito === null) {
        const { portiere, tempo } = tiro.istantanea()
        const atteso = Math.min(1, Math.max(0, (tempo - inizioTuffo) / 0.2))
        expect(portiere!.posa).toBeCloseTo(atteso, 9)
        tiro.passo()
      }
    }
  })
})

describe('S5.2 figura con ritardo minimo e massimo (design §11)', () => {
  /** Contorni della figura rispetto al centro del corpo: la forma, senza lo spostamento. */
  const forma = (p: Portiere) =>
    figuraPortiere(p).map(({ nome, contorno }) => ({
      nome,
      contorno: contorno.map(({ x, y }) => ({ x: x - p.centro.x, y: y - p.centro.y })),
    }))
  /** Lo stesso valore a meno dell'arrotondamento. */
  const circa = (figura: ReturnType<typeof forma>) =>
    figura.map(({ nome, contorno }) => ({ nome, contorno: contorno.map(({ x, y }) => ({ x: vicino(x), y: vicino(y) })) }))

  it.each(
    [0.5, 1].flatMap((potenza) =>
      [0.02, 0.06].flatMap((ritardo) => (['sinistra', 'centro', 'destra'] as const).map((zona) => ({ potenza, ritardo, zona }))),
    ),
  )('potenza $potenza, ritardo $ritardo s, $zona: in piedi fino alla fine del ritardo, piegato dopo 0,15 s, in posizione finale 0,2 s dopo l\'inizio del tuffo', ({ potenza, ritardo, zona }) => {
    const scelte: SceltePortiere = {
      posizione: { x: 0, y: 0.95, z: 0 },
      lettura: 0.99,
      zonaCasuale: zona,
      errore: { x: 0, y: 0 },
      ritardo,
      tempismo: 0.5,
    }
    const piano = pianificaPortiere('rigori', scelte, lancia('rigori', PARTENZA_RIGORE, { u: 0, v: 0, potenza }))
    const { inizioTuffo } = piano
    expect(zonaScelta(piano)).toBe(zona)
    const inPiedi = circa(forma(portiereFermo(scelte)))
    for (const t of [0, ritardo / 2, ritardo]) {
      expect(portiereAl(piano, t).posa).toBe(0)
      expect(portiereAl(piano, t).centro).toEqual(scelte.posizione)
      expect(forma(portiereAl(piano, t))).toEqual(inPiedi)
    }
    expect(forma(portiereAl(piano, ritardo + 0.01))).not.toEqual(inPiedi)
    // Con il tiro forte il tuffo comincia prima
    expect(inizioTuffo > ritardo + 0.15).toBe(potenza === 0.5)
    const piegato = portiereAl(piano, Math.min(inizioTuffo, ritardo + 0.15))
    expect(piegato.posa).toBe(0)
    if (potenza === 0.5) expect(piegato.preparazione).toBeCloseTo(1, 9)
    else expect(piegato.preparazione).toBeLessThan(1)
    // Una volta piegato non si muove più, e all'inizio del tuffo non c'è uno scatto
    expect(circa(forma(piegato))).toEqual(forma(portiereAl(piano, inizioTuffo)))
    expect(portiereAl(piano, inizioTuffo + 0.19).posa).toBeLessThan(1)
    const finale = portiereAl(piano, inizioTuffo + 0.2 + 1e-9)
    expect(finale.posa).toBe(1)
    expect(forma(finale)).toEqual(circa(forma(portiereAl(piano, 5))))
  })
})

describe('S5 misure della figura, tabella di design §4', () => {
  const inPiedi = portiereFermo(creaScenario('rigori', 0).portiere)
  /** 0,4 s dopo il calcio, con un volo di circa 1 s: ha finito di piegarsi e aspetta. */
  const piegato = portiereAl(pianoPer(creaScenario('rigori', 0), { u: 0, v: 0, potenza: 0.2 }), 0.4)

  it.each([
    { nome: 'in piedi', portiere: inPiedi, L: 2.1, H: 2.1, larghezza: 0.4 },
    { nome: 'tuffo laterale', portiere: finale('lato'), L: 2.6, H: 2.15, larghezza: 0.4 },
    { nome: 'al centro', portiere: finale('centro'), L: 2.6, H: 2.15, larghezza: 0.6 },
  ])('$nome: L, H, larghezza e parti del corpo', ({ portiere, L, H, larghezza }) => {
    expect(misuraFigura(portiere)).toMatchObject({ lunghezza: vicino(L), altezza: vicino(H) })
    const tutta = { sinistra: vicino(-larghezza / 2), destra: vicino(larghezza / 2) }
    // Due parti che si toccano sull'asse: nessun varco
    expect(misura(portiere, 'gambe')).toEqual([
      { da: vicino(0), a: vicino(0.3 * H), sinistra: vicino(-larghezza / 2), destra: vicino(0) },
      { da: vicino(0), a: vicino(0.3 * H), sinistra: vicino(0), destra: vicino(larghezza / 2) },
    ])
    expect(varcoAiPiedi(portiere)).toBeCloseTo(0, 9)
    expect(misura(portiere, 'pantaloncini')).toEqual([{ da: vicino(0.3 * H), a: vicino(0.43 * H), ...tutta }])
    expect(misura(portiere, 'busto')).toEqual([{ da: vicino(0.43 * H), a: vicino(H - 0.29), ...tutta }])
    expect(misura(portiere, 'testa')).toEqual([
      { da: vicino(H - 0.32), a: vicino(H), sinistra: vicino(-0.16), destra: vicino(0.16) },
    ])
  })

  it('S5.10 piegato: testa a 1,86 m, piedi larghi 0,52 m con un varco di 0,20 m, mani a 1,15 m, tutto simmetrico', () => {
    expect(piegato).toMatchObject({ posa: 0, preparazione: 1 })
    expect(misuraFigura(piegato)).toMatchObject({ lunghezza: vicino(1.86), altezza: vicino(1.86) })
    const H = 1.86
    const tutta = { sinistra: vicino(-0.2), destra: vicino(0.2) }
    expect(misura(piegato, 'gambe')).toEqual([
      { da: 0, a: vicino(0.3 * H - 0.14), sinistra: vicino(-0.26), destra: vicino(0) },
      { da: 0, a: vicino(0.3 * H - 0.14), sinistra: vicino(0), destra: vicino(0.26) },
    ])
    expect(varcoAiPiedi(piegato)).toBeCloseTo(0.2, 9)
    // Le ginocchia si piegano, il busto no
    expect(misura(piegato, 'pantaloncini')).toEqual([{ da: vicino(0.3 * H - 0.14), a: vicino(0.43 * H - 0.14), ...tutta }])
    expect(misura(piegato, 'busto')).toEqual([{ da: vicino(0.43 * H - 0.14), a: vicino(H - 0.29), ...tutta }])
    expect(misura(piegato, 'testa')).toEqual([
      { da: vicino(H - 0.32), a: vicino(H), sinistra: vicino(-0.16), destra: vicino(0.16) },
    ])
    const [sinistro, destro] = misura(piegato, 'guanto')
    for (const g of [sinistro!, destro!]) expect(Math.abs((g.da + g.a) / 2 - 1.15)).toBeLessThan(0.01)
    expect(sinistro).toMatchObject({ sinistra: vicino(-0.3), destra: vicino(-0.14) })
    expect(destro).toMatchObject({ sinistra: vicino(0.14), destra: vicino(0.3) })
    // Ogni punto ha il suo opposto rispetto all'asse
    const punti = figuraPortiere(piegato).flatMap(({ contorno }) => contorno)
    for (const { x, y } of punti) expect(punti.some((q) => Math.hypot(q.x + x, q.y - y) < 1e-9), `${x}; ${y}`).toBe(true)
  })

  it('in piedi i guanti sono ai fianchi, a 1,13 m', () => {
    expect(inPiedi.posa).toBe(0)
    expect(misura(inPiedi, 'guanti')).toEqual([])
    const [sinistro, destro] = misura(inPiedi, 'guanto')
    expect((sinistro!.da + sinistro!.a) / 2).toBeCloseTo(1.13, 2)
    expect(sinistro).toMatchObject({ sinistra: vicino(-0.3), destra: vicino(-0.14) })
    expect(destro).toMatchObject({ sinistra: vicino(0.14), destra: vicino(0.3) })
  })

  it.each([
    { nome: 'tuffo laterale', zona: 'lato', inizio: 2.34, raggio: 0.2 },
    { nome: 'al centro', zona: 'centro', inizio: 2.24, raggio: 0.3 },
  ] as const)('$nome: i guanti vanno da $inizio a 2,60, oltre la testa, e le maniche ci arrivano', ({ zona, inizio, raggio }) => {
    const portiere = finale(zona)
    expect(portiere.posa).toBe(1)
    expect(misura(portiere, 'guanto')).toEqual([])
    const [guanti] = misura(portiere, 'guanti')
    expect(guanti).toEqual({ da: vicino(inizio), a: vicino(2.6), sinistra: vicino(-raggio), destra: vicino(raggio) })
    expect(guanti!.da).toBeGreaterThan(misura(portiere, 'testa')[0]!.a)
    const braccia = misura(portiere, 'braccio')
    expect(braccia).toHaveLength(2)
    for (const { da, a } of braccia) {
      expect(da).toBeLessThan(0.8 * 2.15)
      expect(a).toBeGreaterThan(inizio)
    }
  })

  it('le mani salgono in linea retta e arrivano in cima in 0,1 s, a metà della posa', () => {
    const { capsula } = finale('lato')
    const mano = (posa: number) => {
      const [m] = misura({ centro: capsula.da, capsula, posa, preparazione: 0 }, 'guanto')
      return { s: (m!.da + m!.a) / 2, lato: (m!.sinistra + m!.destra) / 2 }
    }
    expect(mano(0).lato).toBeCloseTo(-0.22, 9)
    // p = 0,5: metà strada tra 0,54 H e L − raggio, tra ±0,22 e ±0,12
    const H = 2.6 - 0.45 * 0.25
    expect(mano(0.25)).toEqual({ s: vicino((0.54 * H + 2.4) / 2), lato: vicino(-0.17) })
    expect(misura({ centro: capsula.da, capsula, posa: 0.499, preparazione: 0 }, 'guanto')).toHaveLength(2)
    expect(misura({ centro: capsula.da, capsula, posa: 0.5, preparazione: 0 }, 'guanti')).toHaveLength(1)
  })

  it('in un tuffo accorciato vicino a terra i guanti restano in punta', () => {
    const capsula: Capsula = { da: { x: 0, y: 0.6, z: 0 }, a: { x: -1.5, y: 0.15, z: 0 }, raggio: 0.2 }
    const { lunghezza, altezza } = misuraFigura({ capsula, posa: 1 })
    expect(lunghezza).toBeCloseTo(Math.hypot(1.5, 0.45) + 0.4, 9)
    expect(lunghezza - altezza).toBeCloseTo(0.45, 9)
    const guanti = parti(figuraPortiere({ capsula, posa: 1, preparazione: 0 }), 'guanti')[0]!
    expect(Math.min(...guanti.contorno.map((p) => p.x))).toBeCloseTo(-1.7, 2)
  })
})

/** Di quanto la figura sporge dalla capsula e quota del punto più basso, in m. */
function ingombro(portiere: Portiere): { sporgenza: number; quota: number } {
  const { da, a, raggio } = portiere.capsula
  const [dx, dy] = [a.x - da.x, a.y - da.y]
  let sporgenza = 0
  let quota = Infinity
  // I contorni sono convessi, come la capsula: basta guardare i vertici
  for (const { contorno } of figuraPortiere(portiere))
    for (const { x, y } of contorno) {
      const k = Math.min(1, Math.max(0, ((x - da.x) * dx + (y - da.y) * dy) / (dx * dx + dy * dy)))
      sporgenza = Math.max(sporgenza, Math.hypot(x - da.x - k * dx, y - da.y - k * dy) - raggio)
      quota = Math.min(quota, y)
    }
  return { sporgenza, quota }
}

it('S5 per ogni posa la figura sta nella capsula, con al massimo 0,10 m di sporgenza, e mai sotto terra', () => {
  let sporgenza = 0
  let quota = Infinity
  const pose = new Set<number>()
  for (const c of TIRI)
    for (let seed = 0; seed < 20; seed++) {
      const tiro = creaTiro(creaScenario('rigori', seed), c)
      for (let passo = 0; tiro.istantanea().esito === null; passo++) {
        const portiere = tiro.istantanea().portiere!
        // In preparazione e a tuffo finito basta un passo ogni 3
        if (passo % 3 === 0 || (portiere.posa > 0 && portiere.posa < 1)) {
          const visto = ingombro(portiere)
          sporgenza = Math.max(sporgenza, visto.sporgenza)
          quota = Math.min(quota, visto.quota)
        }
        pose.add(Math.round(portiere.posa * 10))
        tiro.passo()
      }
    }
  expect(pose.size).toBe(11)
  expect(sporgenza).toBeLessThanOrEqual(0.1 + 1e-9)
  expect(quota).toBeGreaterThanOrEqual(-1e-9)
})

describe('S5.10 preparazione e inizio del tuffo', () => {
  const ZONE = ['sinistra', 'centro', 'destra'] as const
  /** Piano nella zona voluta, con la piega che comincia `piegato` secondi prima del tuffo. */
  const pianoCon = (zona: (typeof ZONE)[number], y: number, piegato: number): PianoPortiere => {
    const x = zona === 'sinistra' ? -3 : zona === 'destra' ? 3 : 0
    const scelte: SceltePortiere = {
      posizione: { x: 0, y: 0.95, z: 0 },
      lettura: 0,
      zonaCasuale: zona,
      errore: { x: 0, y: 0 },
      ritardo: 0.04,
      tempismo: 0.5,
    }
    const pallone = lancia('rigori', PARTENZA_RIGORE, { u: 0, v: 0, potenza: 0.5 })
    return { ...pianificaPortiere('rigori', scelte, pallone, { punto: { x, y, z: 0 }, tempo: 1 }), inizioTuffo: 0.04 + piegato }
  }
  /** Ogni vertice di `a` ne ha uno vicino in `b`: a terra il taglio può aggiungerne uno doppio. */
  const scarto = (a: Parte, b: Parte) =>
    Math.max(...a.contorno.map((p) => Math.min(...b.contorno.map((q) => Math.hypot(p.x - q.x, p.y - q.y)))))
  /** Quote della piega: nessuna, un quarto, metà, tre quarti, intera e intera da tempo. */
  const PIEGHE = [0, 0.05, 0.075, 0.1, 0.15, 0.5]

  it('per ogni preparazione e posa, nelle tre zone, sporge al massimo 0,10 m e non va sotto terra', () => {
    const viste = new Set<string>()
    for (const zona of ZONE)
      for (const y of [0.15, 0.9, 2.4])
        for (const piegato of PIEGHE) {
          const piano = pianoCon(zona, y, piegato)
          expect(zonaScelta(piano)).toBe(zona)
          for (let i = 0; i <= 60; i++) {
            const portiere = portiereAl(piano, (0.3 + piegato) * (i / 60))
            const { sporgenza, quota } = ingombro(portiere)
            const caso = `${zona}, y ${y}, preparazione ${portiere.preparazione}, posa ${portiere.posa}`
            expect(sporgenza, caso).toBeLessThanOrEqual(0.1 + 1e-9)
            expect(quota, caso).toBeGreaterThanOrEqual(-1e-9)
            viste.add(`${Math.round(portiere.preparazione * 4)} ${Math.round(portiere.posa * 4)}`)
          }
        }
    // Tutte le coppie possibili a quarti: la preparazione non supera mai 1 − posa
    expect(viste.size).toBeGreaterThanOrEqual(15)
  })

  it('mentre si piega le mani salgono con continuità lungo il corpo e nessuna parte scatta', () => {
    const piano = pianoCon('centro', 0.9, 0.5)
    const PASSI = 150
    let precedente = figuraPortiere(portiereAl(piano, 0.04))
    for (let i = 0; i <= PASSI; i++) {
      const portiere = portiereAl(piano, 0.04 + (0.15 * i) / PASSI)
      const q = portiere.preparazione
      // Design §4: la mano sta a (0,54 + 0,08 q) H, con H da 2,10 a 1,86, e di lato non si sposta
      const [sinistra, destra] = misura(portiere, 'guanto')
      for (const mano of [sinistra!, destra!])
        expect((mano.da + mano.a) / 2, `quota, preparazione ${q}`).toBeCloseTo((0.54 + 0.08 * q) * (2.1 - 0.24 * q), 9)
      expect(sinistra, `preparazione ${q}`).toMatchObject({ sinistra: vicino(-0.3), destra: vicino(-0.14) })
      expect(destra, `preparazione ${q}`).toMatchObject({ sinistra: vicino(0.14), destra: vicino(0.3) })
      // Un passo è 1 ms: al massimo della velocità, 0,36 m in 0,15 s, il corpo scende di 2,4 mm
      const figura = figuraPortiere(portiere)
      figura.forEach((parte, j) => {
        expect(scarto(parte, precedente[j]!), `${parte.nome}, preparazione ${q}`).toBeLessThan(0.003)
      })
      precedente = figura
    }
    expect(portiereAl(piano, 0.04 + 0.15 + 1e-9).preparazione).toBeCloseTo(1, 9)
  })

  it('prima del tuffo la figura è identica per le tre zone, a parità di tempo, e una volta piegata non cambia', () => {
    const [sinistra, centro, destra] = ZONE.map((zona) => pianoCon(zona, 0.9, 0.5))
    /** A meno dell'arrotondamento. */
    const circa = (figura: Parte[]) =>
      figura.map(({ nome, contorno }) => ({ nome, contorno: contorno.map(({ x, y }) => ({ x: vicino(x), y: vicino(y) })) }))
    const piegata = figuraPortiere(portiereAl(centro!, 0.19 + 1e-9))
    for (let t = 0; t <= 0.54; t += 1 / 240) {
      const figura = figuraPortiere(portiereAl(centro!, t))
      expect(figuraPortiere(portiereAl(sinistra!, t))).toEqual(circa(figura))
      expect(figuraPortiere(portiereAl(destra!, t))).toEqual(circa(figura))
      if (t >= 0.19 + 1e-9) expect(figura).toEqual(circa(piegata))
    }
  })

  it.each(ZONE.flatMap((zona) => PIEGHE.map((piegato) => ({ zona, piegato }))))(
    '$zona, tuffo $piegato s dopo l\'inizio della piega: nessuno scatto',
    ({ zona, piegato }) => {
      const piano = pianoCon(zona, 0.9, piegato)
      const [prima, dopo] = [-1e-7, 1e-7].map((dt) => figuraPortiere(portiereAl(piano, piano.inizioTuffo + dt)))
      expect(dopo!.map(({ nome }) => nome)).toEqual(prima!.map(({ nome }) => nome))
      prima!.forEach((parte, i) => {
        expect(scarto(parte, dopo![i]!), parte.nome).toBeLessThan(1e-5)
        expect(scarto(dopo![i]!, parte), parte.nome).toBeLessThan(1e-5)
      })
    },
  )
})
