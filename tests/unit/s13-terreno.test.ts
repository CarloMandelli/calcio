import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Modalita } from '../../src/comune/tipi'
import { creaGiocatori } from '../../src/rendering/disegno-figure'
import { creaFineTiro } from '../../src/rendering/fine-tiro'
import { disegnaPrato } from '../../src/rendering/prato'
import { creaProiezione } from '../../src/rendering/proiezione'
import { disegnaScena, type Vista } from '../../src/rendering/scena'
import { creaStrato } from '../../src/rendering/strato'
import { creaScenario } from '../../src/simulazione/scenario'
import { istantaneaIniziale, type Istantanea } from '../../src/simulazione/tiro'
import { SENZA_TRIBUNA } from '../supporto/canvas-finto'
import { MISURE } from '../supporto/misure'

type Chiamata = [nome: string, ...valori: unknown[]]

/** Canvas che annota ogni chiamata e ogni impostazione, nell'ordine. */
function canvasFinto(clientWidth = 0, clientHeight = 0) {
  const chiamate: Chiamata[] = []
  let trasformazione = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }
  const canvas = { clientWidth, clientHeight, width: 300, height: 150, getContext: (): unknown => ctx }
  const propri: Record<string, unknown> = {
    canvas,
    getTransform: () => trasformazione,
    setTransform: (a: number, b: number, c: number, d: number, e: number, f: number) => {
      trasformazione = { a, b, c, d, e, f }
      chiamate.push(['setTransform', a, b, c, d, e, f])
    },
    createLinearGradient: () => ({ addColorStop() {} }),
  }
  const ctx = new Proxy(propri, {
    get: (_, nome: string) => propri[nome] ?? ((...valori: unknown[]) => void chiamate.push([nome, ...valori])),
    set: (_, nome: string, valore) => (chiamate.push([nome, valore]), true),
  })
  return { canvas: canvas as unknown as HTMLCanvasElement, ctx: ctx as unknown as CanvasRenderingContext2D, chiamate }
}

const AREA = { x: 0, y: 10, larghezza: 300, altezza: 140 }
const nomi = (chiamate: Chiamata[]) => chiamate.map(([nome]) => nome)

describe('Strato: si disegna una volta e poi si copia', () => {
  it('alla stessa chiave un solo disegno e una copia per volta, a scala 1 e nel punto giusto', () => {
    const [scena, nascosto] = [canvasFinto(), canvasFinto()]
    Object.assign(scena.canvas, { width: 720, height: 736 })
    scena.ctx.setTransform(2, 0, 0, 2, 0, 0)
    const crea = vi.fn(() => nascosto.canvas)
    const strato = creaStrato(crea)
    const disegna = vi.fn()
    for (let i = 0; i < 3; i++) strato.copia(scena.ctx, { x: 30, y: 222, larghezza: 600, altezza: 514 }, 'a', disegna)

    expect(crea).toHaveBeenCalledTimes(1)
    expect(disegna).toHaveBeenCalledTimes(1)
    // Per identità: confrontare due canvas finti voce per voce li interrogherebbe
    expect(disegna.mock.calls[0]![0] === nascosto.ctx).toBe(true)
    // Solo il rettangolo chiesto, con le coordinate della scena
    expect(nascosto.canvas).toMatchObject({ width: 600, height: 514 })
    expect(nascosto.chiamate).toEqual([['setTransform', 2, 0, 0, 2, -30, -222]])
    const copia: Chiamata[] = [['save'], ['setTransform', 1, 0, 0, 1, 0, 0], ['drawImage', nascosto.canvas, 30, 222], ['restore']]
    expect(scena.chiamate.slice(1)).toEqual([...copia, ...copia, ...copia])
  })

  it('a ogni chiave diversa dalla precedente si ridisegna: si conserva una sola immagine', () => {
    const [scena, nascosto] = [canvasFinto(), canvasFinto()]
    const strato = creaStrato(() => nascosto.canvas)
    const disegna = vi.fn()
    for (const chiave of ['a', 'b', 'b', 'a']) strato.copia(scena.ctx, AREA, chiave, disegna)
    expect(disegna).toHaveBeenCalledTimes(3)
  })

  it('senza un contesto per il canvas nascosto disegna ogni volta sulla scena', () => {
    const scena = canvasFinto()
    const strato = creaStrato(() => ({ getContext: () => null }) as unknown as HTMLCanvasElement)
    const disegna = vi.fn()
    for (let i = 0; i < 2; i++) strato.copia(scena.ctx, AREA, 'a', disegna)
    expect(disegna.mock.calls.map(([ctx]) => ctx === scena.ctx)).toEqual([true, true])
    expect(nomi(scena.chiamate)).not.toContain('drawImage')
  })
})

describe('S13.5 prato e rete a riposo si preparano una volta per scenario e formato', () => {
  const finestra = { devicePixelRatio: 2 }
  beforeEach(() => void vi.stubGlobal('window', Object.assign(finestra, { devicePixelRatio: 2 })))
  afterEach(() => void vi.unstubAllGlobals())

  function prova(modalita: Modalita = 'punizioni') {
    const scena = canvasFinto(360, 368)
    const nascosti = { terreno: canvasFinto(), rete: canvasFinto() }
    const strati = {
      terreno: creaStrato(() => nascosti.terreno.canvas),
      rete: creaStrato(() => nascosti.rete.canvas),
      ...SENZA_TRIBUNA,
      giocatori: creaGiocatori(() => canvasFinto().canvas),
    }
    const scenario = creaScenario(modalita, 7)
    const vista: Vista = {
      modalita,
      partenza: scenario.partenza,
      istantanea: istantaneaIniziale(scenario),
      scia: [],
      fine: null, tenuto: null,
      pubblico: { tempo: 0, esultanza: null },
    }
    const quante = () => [nascosti.terreno.chiamate.length, nascosti.rete.chiamate.length]
    /** Dice se terreno e rete a riposo sono stati ridisegnati: sempre insieme. */
    const disegna = (cambi: Partial<Vista> = {}) => {
      const prima = quante()
      disegnaScena(scena.canvas, MISURE, { ...vista, ...cambi }, strati)
      const [terreno, rete] = quante().map((n, i) => n > prima[i]!)
      expect(rete).toBe(terreno)
      return terreno
    }
    return { scena, vista, disegna }
  }

  it('stesso scenario: pallone, figure, pubblico, esito e rete che si gonfia non li rifanno', () => {
    const { scena, vista, disegna } = prova()
    expect(disegna()).toBe(true)
    expect(disegna()).toBe(false)
    const pallone = { ...vista.istantanea.pallone, posizione: { x: 0, y: 1, z: 5 } }
    expect(disegna({ istantanea: { ...vista.istantanea, tempo: 0.5, pallone, portiere: null } })).toBe(false)
    expect(disegna({ pubblico: { tempo: 3, esultanza: 0.4 } })).toBe(false)

    // Solo mentre si gonfia la rete si disegna sulla scena; prima, dopo e senza tocchi si copia
    const inRete = { posizione: { x: 1, y: 1, z: -0.12 }, velocita: { x: 0, y: 0, z: -15 }, effetto: { x: 0, y: 0, z: 0 } }
    const gol: Istantanea = { ...vista.istantanea, esito: 'Gol', pallone: inRete }
    const disegnataSullaScena = (tempo: number, gonfia = true) => {
      const prima = scena.chiamate.length
      expect(disegna({ istantanea: gol, fine: { movimento: creaFineTiro(gol, MISURE, gonfia), tempo } })).toBe(false)
      return scena.chiamate.slice(prima).some(([nome, valore]) => nome === 'strokeStyle' && valore === '#AFC1D4')
    }
    expect([0, 0.2, 0.5, 1.2].map((t) => disegnataSullaScena(t))).toEqual([false, true, true, false])
    expect(disegnataSullaScena(0.2, false), 'movimento ridotto').toBe(false)
  })

  it('cambia con modalità, partenza, misura della scena e densità', () => {
    const { scena, vista, disegna } = prova()
    disegna()
    const { x, y, z } = vista.partenza
    expect(disegna({ partenza: { x: x + 0.01, y, z } }), 'x').toBe(true)
    expect(disegna(), 'di nuovo').toBe(true)
    expect(disegna({ partenza: { x, y, z: z + 0.01 } }), 'z').toBe(true)
    disegna()
    expect(disegna({ modalita: 'rigori' }), 'modalità').toBe(true)
    disegna()
    Object.assign(scena.canvas, { clientWidth: 390 })
    expect(disegna(), 'larghezza').toBe(true)
    Object.assign(scena.canvas, { clientHeight: 540 })
    expect(disegna(), 'altezza').toBe(true)
    finestra.devicePixelRatio = 1
    expect(disegna(), 'densità').toBe(true)
    expect(disegna()).toBe(false)
  })
})

describe('Prato', () => {
  const disegna = (modalita: Modalita, seed = 3) => {
    const { partenza } = creaScenario(modalita, seed)
    const p = creaProiezione(modalita, partenza, 360, 368)
    const { ctx, chiamate } = canvasFinto()
    disegnaPrato(ctx, p, partenza, 360, 368)
    return { p, partenza, chiamate }
  }

  it('S13.5 allo stesso scenario corrispondono gli stessi fili', () => {
    expect(disegna('punizioni').chiamate).toEqual(disegna('punizioni').chiamate)
    // Nei rigori la partenza è una sola: il seed del tiro non conta
    expect(disegna('rigori', 4).chiamate).toEqual(disegna('rigori', 3).chiamate)
  })

  it.each(['rigori', 'punizioni'] as const)('S13.2 %s: i fili sono opachi dal pallone in giù e sempre più tenui verso la porta', (modalita) => {
    const { p, partenza, chiamate } = disegna(modalita)
    const fasce: { y: number; opacita: number }[] = []
    let opacita = 0
    let ultimo = 0
    for (const [nome, ...valori] of chiamate) {
      if (nome === 'globalAlpha') opacita = valori[0] as number
      if (nome === 'moveTo') ultimo = valori[1] as number
      if (nome === 'fill' && opacita > 0) fasce.push({ y: ultimo, opacita })
    }
    // Quattro colori per fascia: due chiari e due scuri
    expect(fasce.length % 4).toBe(0)
    for (const [i, piena] of [0.42, 0.42, 0.55, 0.55].entries()) {
      const delColore = fasce.filter((_, j) => j % 4 === i)
      const opache = delColore.map((f) => f.opacita)
      expect(opache).toEqual([...opache].sort((a, b) => a - b))
      expect(opache.at(-1)).toBe(piena)
      const inPorta = delColore.find((f) => f.y > p.proietta({ x: 0, y: 0, z: 0 }).y)!
      const rapporto = p.scala({ x: 0, y: 0, z: 0 }) / p.scala({ ...partenza, y: 0 })
      expect(inPorta.opacita / piena).toBeGreaterThan(rapporto * 0.95)
      expect(inPorta.opacita / piena).toBeLessThan(rapporto * 1.2)
    }
  })
})
