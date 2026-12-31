import type { Vec3 } from '../comune/tipi'
import { GIOCATORI, TINTE_PORTIERE, type Tinte } from './aspetto-figure'
import { figuraBarriera } from './figura-barriera'
import { figuraPortiere, type PortiereVisto } from './figura-portiere'
import type { Materiale, PezzoIn } from './figura-umana'
import type { Proiezione, Punto } from './proiezione'

/** Spessori visibili attorno alle figure, in px (design §4). */
export const BORDI = {
  portiere: { colore: '#14202E', spessore: 1.2 },
  /** Capelli e bordo scuro si perderebbero contro il pubblico. */
  testaPortiere: { colore: '#F4F6F8', spessore: 1.5 },
  giocatore: { colore: '#F4F6F8', spessore: 1.5 },
} as const
/** Oltre il bordo della figura. */
export const SEGNALI = {
  parata: { colore: '#FFFFFF', spessore: 3 },
  barriera: { colore: '#FFC53D', spessore: 3 },
} as const

/** Linee che dividono pezzi vicini dello stesso colore: metà la copre il riempimento del loro pezzo. */
const LINEA = 1
const LINEE_PORTIERE: Partial<Record<Materiale, string>> = { maglia: '#8A6410', calzettoni: '#8A6410', guanti: '#14202E' }
const LINEE_GIOCATORE: Partial<Record<Materiale, string>> = { maglia: '#5A7390', pantaloncini: '#5A7390', calzettoni: '#5A7390' }

type PezzoVisto = PezzoIn<Punto>

function traccia(ctx: CanvasRenderingContext2D, contorni: readonly (readonly Punto[])[]): void {
  ctx.beginPath()
  for (const contorno of contorni) {
    contorno.forEach(({ x, y }, i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
    ctx.closePath()
  }
}

/** Un solo tracciato attorno ai pezzi, che visti insieme ne lasciano solo la parte esterna. */
function borda(ctx: CanvasRenderingContext2D, pezzi: readonly PezzoVisto[], colore: string, spessore: number): void {
  traccia(ctx, pezzi.map(({ contorno }) => contorno))
  ctx.strokeStyle = colore
  ctx.lineWidth = 2 * spessore
  ctx.stroke()
}

/** Il contorno pieno in luce, poi la fascia in ombra. */
function riempi(ctx: CanvasRenderingContext2D, { materiale, contorno, ombra }: PezzoVisto, tinte: Partial<Tinte>): void {
  const [luce, scura] = tinte[materiale]!
  traccia(ctx, [contorno])
  ctx.fillStyle = luce
  ctx.fill()
  if (!ombra) return
  traccia(ctx, [ombra])
  ctx.fillStyle = scura
  ctx.fill()
}

export function disegnaPortiere(ctx: CanvasRenderingContext2D, p: Proiezione, portiere: PortiereVisto, z: number, parata: boolean): void {
  const pezzi = figuraPortiere(portiere).map((pezzo) => proietta(pezzo, ({ x, y }) => p.proietta({ x, y, z })))
  const viso = pezzi.filter(({ parte }) => parte === 'viso')
  const corpo = pezzi.filter(({ parte }) => parte !== 'viso' && parte !== 'capelli')
  ctx.save()
  ctx.lineJoin = 'round'
  if (parata) {
    borda(ctx, corpo, SEGNALI.parata.colore, BORDI.portiere.spessore + SEGNALI.parata.spessore)
    borda(ctx, viso, SEGNALI.parata.colore, BORDI.testaPortiere.spessore + SEGNALI.parata.spessore)
  }
  borda(ctx, corpo, BORDI.portiere.colore, BORDI.portiere.spessore)
  borda(ctx, viso, BORDI.testaPortiere.colore, BORDI.testaPortiere.spessore)
  pezzi.forEach((pezzo, i) => {
    const linea = LINEE_PORTIERE[pezzo.materiale]
    if (linea) {
      traccia(ctx, [pezzo.contorno])
      ctx.strokeStyle = linea
      ctx.lineWidth = LINEA
      ctx.stroke()
    }
    if (pezzo.parte === 'viso') separaViso(ctx, pezzo.contorno, pezzi.slice(0, i))
    riempi(ctx, pezzo, TINTE_PORTIERE)
  })
  ctx.restore()
}

/** Il viso ha la luminosità della maglia. La linea sta solo dove la testa copre altri pezzi: altrove c'è il filo chiaro. */
function separaViso(ctx: CanvasRenderingContext2D, contorno: readonly Punto[], sotto: readonly PezzoVisto[]): void {
  ctx.beginPath()
  contorno.forEach((a, i) => {
    const b = contorno[(i + 1) % contorno.length]!
    const mezzo = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    if (!sotto.some((pezzo) => contiene(pezzo.contorno, mezzo))) return
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
  })
  ctx.strokeStyle = LINEE_PORTIERE.maglia!
  ctx.lineWidth = LINEA
  ctx.stroke()
}

function contiene(contorno: readonly Punto[], { x, y }: Punto): boolean {
  let dentro = false
  contorno.forEach((a, i) => {
    const b = contorno[(i + 1) % contorno.length]!
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) dentro = !dentro
  })
  return dentro
}

const proietta = <P>(pezzo: PezzoIn<P>, dove: (q: P) => Punto): PezzoVisto => ({
  ...pezzo,
  contorno: pezzo.contorno.map(dove),
  ombra: pezzo.ombra && pezzo.ombra.map(dove),
})

/**
 * I giocatori della barriera come immagini pronte: ridisegnarli a ogni fotogramma costa troppo. In tiro sono rigidi, quindi
 * basta un'immagine per posto, copiata più in alto durante il salto.
 */
export type Giocatori = {
  /**
   * Copia sulla scena il giocatore in un `posto` della fila; `piedi` sono quelli di tutti, anche a metà del salto. La
   * `chiave` dice da che cosa dipende l'inquadratura. Con `segnale` copia solo il bordo dell'esito "Barriera".
   */
  copia(ctx: CanvasRenderingContext2D, p: Proiezione, piedi: readonly Vec3[], posto: number, chiave: string, segnale?: boolean): void
}

type Immagine = { canvas: HTMLCanvasElement; chiave: string; x: number; y: number }

export function creaGiocatori(creaCanvas: () => HTMLCanvasElement): Giocatori {
  const immagini = new Map<string, Immagine>()

  return {
    copia(ctx, p, piedi, posto, scena, segnale = false) {
      const { a: scalaX, d: scalaY } = ctx.getTransform()
      const aTerra = piedi.map((q) => ({ ...q, y: 0 }))
      const chiave = [scena, ...aTerra.flatMap(({ x, z }) => [x, z])].join()
      const nome = `${posto} ${segnale}`
      let immagine = immagini.get(nome)
      if (immagine?.chiave !== chiave) {
        const pezzi = figuraBarriera(aTerra)[posto]!.map((pezzo) => proietta(pezzo, p.proietta))
        const canvas = immagine?.canvas ?? creaCanvas()
        immagine = { canvas, chiave, ...prepara(canvas, pezzi, posto, segnale, scalaX, scalaY) }
        immagini.set(nome, immagine)
      }
      // Tutta d'un pezzo e a pixel interi: la differenza dalla prospettiva vera è sotto mezzo pixel
      const su = Math.round((p.proietta(piedi[posto]!).y - p.proietta(aTerra[posto]!).y) * scalaY)
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.drawImage(immagine.canvas, immagine.x, immagine.y + su)
      ctx.restore()
    },
  }
}

/** Disegna un giocatore, o il suo segnale, su un canvas grande quanto lui; dà dove va copiato, in pixel della scena. */
function prepara(
  canvas: HTMLCanvasElement,
  pezzi: readonly PezzoVisto[],
  posto: number,
  segnale: boolean,
  scalaX: number,
  scalaY: number,
): { x: number; y: number } {
  const { giocatore } = BORDI
  const spessore = giocatore.spessore + (segnale ? SEGNALI.barriera.spessore : 0)
  const punti = pezzi.flatMap(({ contorno }) => contorno)
  const [xs, ys] = [punti.map(({ x }) => x), punti.map(({ y }) => y)]
  const margine = spessore + 1
  const x = Math.floor((Math.min(...xs) - margine) * scalaX)
  const y = Math.floor((Math.min(...ys) - margine) * scalaY)
  canvas.width = Math.ceil((Math.max(...xs) + margine) * scalaX) - x
  canvas.height = Math.ceil((Math.max(...ys) + margine) * scalaY) - y
  const ctx = canvas.getContext('2d')
  if (!ctx) return { x, y }

  ctx.setTransform(scalaX, 0, 0, scalaY, -x, -y)
  ctx.lineJoin = 'round'
  if (segnale) {
    borda(ctx, pezzi, SEGNALI.barriera.colore, spessore)
    return { x, y }
  }
  const { tinte } = GIOCATORI[posto]!
  for (const pezzo of pezzi) riempi(ctx, pezzo, tinte)
  // Le linee interne restano dentro la figura, senza assottigliare il bordo chiaro
  ctx.globalCompositeOperation = 'source-atop'
  for (const pezzo of pezzi) {
    const linea = LINEE_GIOCATORE[pezzo.materiale]
    // Attorno al bacino, che continua nelle due gambe, sembrerebbe una cintura
    if (linea && pezzo.parte !== 'bacino') {
      traccia(ctx, [pezzo.contorno])
      ctx.strokeStyle = linea
      ctx.lineWidth = LINEA
      ctx.stroke()
    }
    riempi(ctx, pezzo, tinte)
  }
  ctx.globalCompositeOperation = 'destination-over'
  borda(ctx, pezzi, giocatore.colore, spessore)
  return { x, y }
}
