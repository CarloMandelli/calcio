import type { Vec3 } from '../../src/comune/tipi'
import { creaFineTiro } from '../../src/rendering/fine-tiro'
import { disegnaScena, type Strati, type Vista } from '../../src/rendering/scena'
import type { PuntoScia } from '../../src/rendering/scia'
import type { Strato } from '../../src/rendering/strato'
import type { Scenario } from '../../src/simulazione/scenario'
import type { Istantanea } from '../../src/simulazione/tiro'
import { MISURE } from './misure'

export const LARGHEZZA = 360
export const ALTEZZA = 368

type Punto = { x: number; y: number }

/** Al posto della tribuna: gli unit test del resto della scena non la disegnano. */
export const SENZA_TRIBUNA: Pick<Strati, 'tribuna' | 'pubblico'> = { tribuna: { copia() {} }, pubblico: { cima: () => 0, disegna() {} } }

/** Un tracciato riempito o solo tratteggiato; di un cerchio c'è il centro. `contorni` sono i punti divisi a ogni `moveTo`. */
export type Forma = { tipo: 'fondo' | 'tratto'; colore: string; opacita: number; spessore: number; punti: Punto[]; contorni: Punto[][] }

/**
 * Disegna la scena su un canvas finto, 360 × 368, e dà le forme nell'ordine e dove sta il triangolo che segue il
 * pallone, se c'è. `tempoFine` sono i secondi passati dall'esito. Vuole `window.devicePixelRatio`.
 */
export function disegnaPerFinta(
  scenario: Scenario,
  istantanea: Istantanea,
  { scia = [], tempoFine = 0 }: { scia?: readonly PuntoScia[]; tempoFine?: number } = {},
): { forme: Forma[]; triangolo: Pick<Vec3, 'x' | 'y'> | null } {
  const forme: Forma[] = []
  let triangolo: Punto | null = null
  let contorni: Punto[][] = []
  const opacita: number[] = []
  const segna = (x: number, y: number) => {
    if (contorni.length === 0) contorni.push([])
    contorni.at(-1)!.push({ x, y })
  }
  const forma = (tipo: Forma['tipo'], colore: string, spessore: number) =>
    forme.push({ tipo, colore, opacita: ctx.globalAlpha, spessore, punti: contorni.flat(), contorni })
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    globalAlpha: 1,
    save: () => void opacita.push(ctx.globalAlpha),
    restore: () => void (ctx.globalAlpha = opacita.pop()!),
    beginPath: () => void (contorni = []),
    moveTo: (x: number, y: number) => {
      contorni.push([])
      segna(x, y)
    },
    lineTo: segna,
    arc: segna,
    fill: () => forma('fondo', ctx.fillStyle, 0),
    stroke: () => forma('tratto', ctx.strokeStyle, ctx.lineWidth),
    translate: (x: number, y: number) => void (triangolo = { x, y }),
    createLinearGradient: () => ({ addColorStop() {} }),
  }
  for (const nome of ['setTransform', 'fillRect', 'closePath', 'clip', 'rect', 'rotate']) {
    Object.assign(ctx, { [nome]() {} })
  }
  const canvas = { clientWidth: LARGHEZZA, clientHeight: ALTEZZA, width: 0, height: 0, getContext: () => ctx }
  // Terreno e rete a riposo si disegnano subito sulla scena, come il resto
  const strato: Strato = { copia: (_ctx, _area, _chiave, disegna) => disegna(ctx as unknown as CanvasRenderingContext2D) }
  const vista: Vista = {
    modalita: scenario.modalita,
    partenza: scenario.partenza,
    istantanea,
    scia,
    fine: istantanea.esito && { movimento: creaFineTiro(istantanea, MISURE, false), tempo: tempoFine },
    tenuto: null,
    pubblico: { tempo: 0, esultanza: null },
  }
  disegnaScena(canvas as unknown as HTMLCanvasElement, MISURE, vista, { terreno: strato, rete: strato, ...SENZA_TRIBUNA })
  return { forme, triangolo }
}
