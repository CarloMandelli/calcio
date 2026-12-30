import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Modalita } from '../../src/comune/tipi'
import { disegnaPrato } from '../../src/rendering/prato'
import { creaProiezione } from '../../src/rendering/proiezione'
import { disegnaScena, type Vista } from '../../src/rendering/scena'
import { creaTerreno } from '../../src/rendering/terreno'
import { creaScenario } from '../../src/simulazione/scenario'
import { istantaneaIniziale } from '../../src/simulazione/tiro'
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

const nomi = (chiamate: Chiamata[]) => chiamate.map(([nome]) => nome)

describe('Terreno: si disegna una volta e poi si copia', () => {
  it('alla stessa chiave un solo disegno e una copia per volta, a scala 1 e dalla riga giusta', () => {
    const [scena, nascosto] = [canvasFinto(), canvasFinto()]
    Object.assign(scena.canvas, { width: 720, height: 736 })
    scena.ctx.setTransform(2, 0, 0, 2, 0, 0)
    const crea = vi.fn(() => nascosto.canvas)
    const terreno = creaTerreno(crea)
    const disegna = vi.fn()
    for (let i = 0; i < 3; i++) terreno.copia(scena.ctx, 222, 'a', disegna)

    expect(crea).toHaveBeenCalledTimes(1)
    expect(disegna).toHaveBeenCalledTimes(1)
    // Per identità: confrontare due canvas finti voce per voce li interrogherebbe
    expect(disegna.mock.calls[0]![0] === nascosto.ctx).toBe(true)
    // Solo le righe sotto l'orizzonte, con le coordinate della scena
    expect(nascosto.canvas).toMatchObject({ width: 720, height: 514 })
    expect(nascosto.chiamate).toEqual([['setTransform', 2, 0, 0, 2, 0, -222]])
    const copia: Chiamata[] = [['save'], ['setTransform', 1, 0, 0, 1, 0, 0], ['drawImage', nascosto.canvas, 0, 222], ['restore']]
    expect(scena.chiamate.slice(1)).toEqual([...copia, ...copia, ...copia])
  })

  it('a ogni chiave diversa dalla precedente si ridisegna: si conserva una sola immagine', () => {
    const [scena, nascosto] = [canvasFinto(), canvasFinto()]
    const terreno = creaTerreno(() => nascosto.canvas)
    const disegna = vi.fn()
    for (const chiave of ['a', 'b', 'b', 'a']) terreno.copia(scena.ctx, 0, chiave, disegna)
    expect(disegna).toHaveBeenCalledTimes(3)
  })

  it('senza un contesto per il canvas nascosto disegna ogni volta sulla scena', () => {
    const scena = canvasFinto()
    const terreno = creaTerreno(() => ({ getContext: () => null }) as unknown as HTMLCanvasElement)
    const disegna = vi.fn()
    for (let i = 0; i < 2; i++) terreno.copia(scena.ctx, 10, 'a', disegna)
    expect(disegna.mock.calls.map(([ctx]) => ctx === scena.ctx)).toEqual([true, true])
    expect(nomi(scena.chiamate)).not.toContain('drawImage')
  })
})

describe('S13.5 il prato si prepara una volta per scenario e formato', () => {
  const finestra = { devicePixelRatio: 2 }
  beforeEach(() => void vi.stubGlobal('window', Object.assign(finestra, { devicePixelRatio: 2 })))
  afterEach(() => void vi.unstubAllGlobals())

  function prova(modalita: Modalita = 'punizioni') {
    const scena = canvasFinto(360, 368)
    const nascosto = canvasFinto()
    const terreno = creaTerreno(() => nascosto.canvas)
    const scenario = creaScenario(modalita, 7)
    const vista: Vista = {
      modalita,
      partenza: scenario.partenza,
      istantanea: istantaneaIniziale(scenario),
      scia: [],
      fine: null,
      ondaRete: true,
    }
    const disegna = (cambi: Partial<Vista> = {}) => {
      const prima = nascosto.chiamate.length
      disegnaScena(scena.canvas, MISURE, { ...vista, ...cambi }, terreno)
      return nascosto.chiamate.length > prima
    }
    return { scena, vista, disegna }
  }

  it('stesso scenario: pallone, figure e movimento ridotto non lo rifanno', () => {
    const { vista, disegna } = prova()
    expect(disegna()).toBe(true)
    expect(disegna()).toBe(false)
    expect(disegna({ ondaRete: false })).toBe(false)
    const pallone = { ...vista.istantanea.pallone, posizione: { x: 0, y: 1, z: 5 } }
    expect(disegna({ istantanea: { ...vista.istantanea, tempo: 0.5, pallone, portiere: null } })).toBe(false)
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
