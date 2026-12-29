import { describe, expect, it } from 'vitest'
import { pianificaPortiere, portiereAl, portiereFermo, type Portiere, type SceltePortiere } from '../../src/avversari/portiere'
import { PARTENZA_RIGORE } from '../../src/fisica/costanti'
import { lancia } from '../../src/fisica/lancio'
import { figuraPortiere, misuraFigura, type Parte } from '../../src/rendering/figura-portiere'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'

const TIRI = comandiGriglia().filter((_, i) => i % 7 === 0)
type Capsula = Portiere['capsula']

/** Il portiere a posa completata, con il primo seed che dà la zona cercata. */
function finale(zona: 'lato' | 'centro'): Portiere {
  for (let seed = 0; ; seed++) {
    const tiro = creaTiro(creaScenario('rigori', seed), { u: 0, v: 0, potenza: 0.5 })
    for (let i = 0; i < 100; i++) tiro.passo()
    const portiere = tiro.istantanea().portiere!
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

const vicino = (n: number) => expect.closeTo(n, 9)

describe('S5 posa', () => {
  it('è 0 fino all\'inizio del movimento, 1 da 0,2 s dopo, e nel mezzo cresce in proporzione al tempo', () => {
    for (let seed = 0; seed < 60; seed++) {
      const scenario = creaScenario('rigori', seed)
      expect(portiereFermo(scenario.portiere).posa).toBe(0)
      const tiro = creaTiro(scenario, TIRI[seed]!)
      while (tiro.istantanea().esito === null) {
        const { portiere, tempo } = tiro.istantanea()
        const atteso = Math.min(1, Math.max(0, (tempo - scenario.portiere.ritardo) / 0.2))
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
    [0.02, 0.06].flatMap((ritardo) => (['sinistra', 'centro', 'destra'] as const).map((zona) => ({ ritardo, zona }))),
  )('ritardo $ritardo s, $zona: in piedi fino alla fine del ritardo, in posizione finale 0,2 s dopo', ({ ritardo, zona }) => {
    const scelte: SceltePortiere = {
      posizione: { x: 0, y: 0.95, z: 0 },
      lettura: 0.99,
      zonaCasuale: zona,
      errore: { x: 0, y: 0 },
      ritardo,
    }
    const piano = pianificaPortiere('rigori', scelte, lancia('rigori', PARTENZA_RIGORE, { u: 0, v: 0, potenza: 0.5 }))
    const inPiedi = circa(forma(portiereFermo(scelte)))
    for (const t of [0, ritardo / 2, ritardo]) {
      expect(portiereAl(piano, t).posa).toBe(0)
      expect(portiereAl(piano, t).centro).toEqual(scelte.posizione)
      expect(forma(portiereAl(piano, t))).toEqual(inPiedi)
    }
    expect(forma(portiereAl(piano, ritardo + 0.01))).not.toEqual(inPiedi)
    expect(portiereAl(piano, ritardo + 0.19).posa).toBeLessThan(1)
    const finale = portiereAl(piano, ritardo + 0.2 + 1e-9)
    expect(finale.posa).toBe(1)
    expect(forma(finale)).toEqual(circa(forma(portiereAl(piano, 5))))
  })
})

describe('S5 misure della figura, tabella di design §4', () => {
  const inPiedi = portiereFermo(creaScenario('rigori', 0).portiere)

  it.each([
    { nome: 'in piedi', portiere: inPiedi, L: 2.1, H: 2.1, larghezza: 0.4 },
    { nome: 'tuffo laterale', portiere: finale('lato'), L: 2.6, H: 2.15, larghezza: 0.4 },
    { nome: 'al centro', portiere: finale('centro'), L: 2.6, H: 2.15, larghezza: 0.6 },
  ])('$nome: L, H, larghezza e parti del corpo', ({ portiere, L, H, larghezza }) => {
    expect(misuraFigura(portiere)).toMatchObject({ lunghezza: vicino(L), altezza: vicino(H) })
    const tutta = { sinistra: vicino(-larghezza / 2), destra: vicino(larghezza / 2) }
    expect(misura(portiere, 'gambe')).toEqual([{ da: 0, a: vicino(0.3 * H), ...tutta }])
    expect(misura(portiere, 'pantaloncini')).toEqual([{ da: vicino(0.3 * H), a: vicino(0.43 * H), ...tutta }])
    expect(misura(portiere, 'busto')).toEqual([{ da: vicino(0.43 * H), a: vicino(H - 0.29), ...tutta }])
    expect(misura(portiere, 'testa')).toEqual([
      { da: vicino(H - 0.32), a: vicino(H), sinistra: vicino(-0.16), destra: vicino(0.16) },
    ])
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
      const [m] = misura({ centro: capsula.da, capsula, posa }, 'guanto')
      return { s: (m!.da + m!.a) / 2, lato: (m!.sinistra + m!.destra) / 2 }
    }
    expect(mano(0).lato).toBeCloseTo(-0.22, 9)
    // p = 0,5: metà strada tra 0,54 H e L − raggio, tra ±0,22 e ±0,12
    const H = 2.6 - 0.45 * 0.25
    expect(mano(0.25)).toEqual({ s: vicino((0.54 * H + 2.4) / 2), lato: vicino(-0.17) })
    expect(misura({ centro: capsula.da, capsula, posa: 0.499 }, 'guanto')).toHaveLength(2)
    expect(misura({ centro: capsula.da, capsula, posa: 0.5 }, 'guanti')).toHaveLength(1)
  })

  it('in un tuffo accorciato vicino a terra i guanti restano in punta', () => {
    const capsula: Capsula = { da: { x: 0, y: 0.6, z: 0 }, a: { x: -1.5, y: 0.15, z: 0 }, raggio: 0.2 }
    const { lunghezza, altezza } = misuraFigura({ capsula, posa: 1 })
    expect(lunghezza).toBeCloseTo(Math.hypot(1.5, 0.45) + 0.4, 9)
    expect(lunghezza - altezza).toBeCloseTo(0.45, 9)
    const guanti = parti(figuraPortiere({ capsula, posa: 1 }), 'guanti')[0]!
    expect(Math.min(...guanti.contorno.map((p) => p.x))).toBeCloseTo(-1.7, 2)
  })
})

it('S5 per ogni posa la figura sta nella capsula, con al massimo 0,10 m di sporgenza, e mai sotto terra', () => {
  let sporgenza = 0
  let quota = Infinity
  const pose = new Set<number>()
  for (const c of TIRI)
    for (let seed = 0; seed < 20; seed++) {
      const tiro = creaTiro(creaScenario('rigori', seed), c)
      for (let passo = 0; tiro.istantanea().esito === null; passo++) {
        const portiere = tiro.istantanea().portiere!
        const { da, a, raggio } = portiere.capsula
        const [dx, dy] = [a.x - da.x, a.y - da.y]
        // I contorni sono convessi, come la capsula: basta guardare i vertici
        if (passo % 3 === 0 || portiere.posa < 1)
          for (const { contorno } of figuraPortiere(portiere))
            for (const { x, y } of contorno) {
              const k = Math.min(1, Math.max(0, ((x - da.x) * dx + (y - da.y) * dy) / (dx * dx + dy * dy)))
              sporgenza = Math.max(sporgenza, Math.hypot(x - da.x - k * dx, y - da.y - k * dy) - raggio)
              quota = Math.min(quota, y)
            }
        pose.add(Math.round(portiere.posa * 10))
        tiro.passo()
      }
    }
  expect(pose.size).toBe(11)
  expect(sporgenza).toBeLessThanOrEqual(0.1 + 1e-9)
  expect(quota).toBeGreaterThanOrEqual(-1e-9)
})
