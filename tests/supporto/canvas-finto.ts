import type { Vec3 } from '../../src/comune/tipi'
import { creaFineTiro } from '../../src/rendering/fine-tiro'
import { disegnaScena } from '../../src/rendering/scena'
import type { Scenario } from '../../src/simulazione/scenario'
import type { Istantanea } from '../../src/simulazione/tiro'
import { MISURE } from './misure'

export const LARGHEZZA = 360
export const ALTEZZA = 368

/** Un tracciato riempito o solo tratteggiato; di un cerchio c'è il centro. */
export type Forma = { tipo: 'fondo' | 'tratto'; colore: string; spessore: number; punti: { x: number; y: number }[] }

/**
 * Disegna la scena su un canvas finto, 360 × 368, e dà le forme nell'ordine e dove sta il triangolo che segue il
 * pallone, se c'è. Vuole `window.devicePixelRatio`.
 */
export function disegnaPerFinta(scenario: Scenario, istantanea: Istantanea): { forme: Forma[]; triangolo: Pick<Vec3, 'x' | 'y'> | null } {
  const forme: Forma[] = []
  let triangolo: { x: number; y: number } | null = null
  let punti: Forma['punti'] = []
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    beginPath: () => void (punti = []),
    moveTo: (x: number, y: number) => punti.push({ x, y }),
    lineTo: (x: number, y: number) => punti.push({ x, y }),
    arc: (x: number, y: number) => punti.push({ x, y }),
    fill: () => forme.push({ tipo: 'fondo', colore: ctx.fillStyle, spessore: 0, punti }),
    stroke: () => forme.push({ tipo: 'tratto', colore: ctx.strokeStyle, spessore: ctx.lineWidth, punti }),
    translate: (x: number, y: number) => void (triangolo = { x, y }),
    createLinearGradient: () => ({ addColorStop() {} }),
  }
  for (const nome of ['setTransform', 'fillRect', 'save', 'restore', 'closePath', 'clip', 'rect', 'rotate']) {
    Object.assign(ctx, { [nome]() {} })
  }
  const canvas = { clientWidth: LARGHEZZA, clientHeight: ALTEZZA, width: 0, height: 0, getContext: () => ctx }
  disegnaScena(canvas as unknown as HTMLCanvasElement, MISURE, {
    modalita: scenario.modalita,
    partenza: scenario.partenza,
    istantanea,
    scia: [],
    fine: istantanea.esito && { movimento: creaFineTiro(istantanea, MISURE), tempo: 0 },
    ondaRete: false,
  })
  return { forme, triangolo }
}
