import type { Modalita, Vec3 } from '../comune/tipi'
import type { Istantanea } from '../simulazione/tiro'
import { creaProiezione, type Proiezione, type Punto } from './proiezione'

/** Design §4. */
export const COLORI = {
  cieloAlto: '#0F2436',
  cieloBasso: '#1D4060',
  tribuna: '#22384D',
  pratoChiaro: '#2E7D46',
  pratoScuro: '#2A7341',
  linee: '#FFFFFF',
  rete: '#AFC1D4',
  pali: '#FFFFFF',
  maglia: '#FFC53D',
  testa: '#FFD9B8',
  guanti: '#FFFFFF',
  pallone: '#F4F6F8',
  bordo: '#14202E',
  ombra: '#0B2A16',
} as const

/** Misure della porta e del pallone, in m: arrivano dalla fisica, che il disegno non importa. */
export type MisureCampo = {
  larghezzaPorta: number
  altezzaPorta: number
  raggioPalo: number
  raggioPallone: number
  distanzaRigore: number
}

export type Vista = { modalita: Modalita; partenza: Vec3; istantanea: Istantanea }

const DENSITA_MASSIMA = 2
const BORDO = 1.5

// Lunghezze in m
const DISTANZA_TRIBUNA = 12
const ALTEZZA_TRIBUNA = 5
const LARGHEZZA_STRISCIA = 3
/** Più lontano le strisce sono più sottili di un pixel e farebbero solo sfarfallio. */
const FINE_STRISCE = -48
/** Oltre il pallone più lontano possibile. */
const INIZIO_STRISCE = 40
const META_CAMPO_DISEGNATO = 200
const LARGHEZZA_LINEA = 0.12
/** Poco più largo del pallone: altrimenti l'ombra lo coprirebbe del tutto. */
const RAGGIO_DISCHETTO = 0.15
const AREE = [
  { larghezza: 18.32, profondita: 5.5 },
  { larghezza: 40.32, profondita: 16.5 },
]
const PROFONDITA_RETE = 1.5
const MAGLIA_RETE = 0.3

/** Disegna la scena adattandola alla misura attuale del canvas. */
export function disegnaScena(canvas: HTMLCanvasElement, misure: MisureCampo, vista: Vista): void {
  const larghezza = canvas.clientWidth
  const altezza = canvas.clientHeight
  const ctx = canvas.getContext('2d')
  if (!ctx || larghezza === 0 || altezza === 0) return

  const densita = Math.min(window.devicePixelRatio, DENSITA_MASSIMA)
  const pixel = { width: Math.round(larghezza * densita), height: Math.round(altezza * densita) }
  // Assegnare la misura ricrea il canvas: durante il volo accadrebbe a ogni fotogramma.
  if (canvas.width !== pixel.width) canvas.width = pixel.width
  if (canvas.height !== pixel.height) canvas.height = pixel.height
  ctx.setTransform(canvas.width / larghezza, 0, 0, canvas.height / altezza, 0, 0)

  const p = creaProiezione(vista.modalita, vista.partenza, larghezza, altezza)
  const { pallone, portiere } = vista.istantanea

  disegnaSfondo(ctx, p, larghezza, altezza)
  disegnaCampo(ctx, p, misure)
  disegnaRete(ctx, p, misure)
  disegnaOmbra(ctx, p, pallone.posizione, misure.raggioPallone)

  const elementi = [
    { posizione: { x: 0, y: 0, z: 0 }, disegna: () => disegnaPali(ctx, p, misure) },
    { posizione: pallone.posizione, disegna: () => disegnaPallone(ctx, p, pallone.posizione, misure.raggioPallone) },
  ]
  if (portiere) {
    // Alla stessa profondità dei pali: resta davanti perché l'ordinamento è stabile.
    elementi.splice(1, 0, { posizione: portiere.centro, disegna: () => disegnaPortiere(ctx, p, portiere.capsula) })
  }
  elementi.sort((a, b) => p.profondita(b.posizione) - p.profondita(a.posizione))
  for (const { disegna } of elementi) disegna()
}

function disegnaSfondo(ctx: CanvasRenderingContext2D, p: Proiezione, larghezza: number, altezza: number): void {
  const cielo = ctx.createLinearGradient(0, 0, 0, p.yOrizzonte)
  cielo.addColorStop(0, COLORI.cieloAlto)
  cielo.addColorStop(1, COLORI.cieloBasso)
  ctx.fillStyle = cielo
  ctx.fillRect(0, 0, larghezza, altezza)

  const cima = p.proietta({ x: 0, y: ALTEZZA_TRIBUNA, z: -DISTANZA_TRIBUNA }).y
  ctx.fillStyle = COLORI.tribuna
  ctx.fillRect(0, cima, larghezza, p.yOrizzonte - cima)

  ctx.fillStyle = COLORI.pratoChiaro
  ctx.fillRect(0, p.yOrizzonte, larghezza, altezza - p.yOrizzonte)
}

function disegnaCampo(ctx: CanvasRenderingContext2D, p: Proiezione, misure: MisureCampo): void {
  const riempi = (punti: Punto[]) => {
    ctx.beginPath()
    punti.forEach(({ x, y }) => ctx.lineTo(x, y))
    ctx.fill()
  }
  const rettangolo = (x1: number, x2: number, z1: number, z2: number) =>
    riempi(
      p.proiettaPoligono([
        { x: x1, y: 0, z: z1 },
        { x: x2, y: 0, z: z1 },
        { x: x2, y: 0, z: z2 },
        { x: x1, y: 0, z: z2 },
      ]),
    )

  ctx.fillStyle = COLORI.pratoScuro
  for (let z = FINE_STRISCE; z < INIZIO_STRISCE; z += 2 * LARGHEZZA_STRISCIA) {
    rettangolo(-META_CAMPO_DISEGNATO, META_CAMPO_DISEGNATO, z, z + LARGHEZZA_STRISCIA)
  }

  ctx.fillStyle = COLORI.linee
  rettangolo(-META_CAMPO_DISEGNATO, META_CAMPO_DISEGNATO, 0, LARGHEZZA_LINEA)
  for (const { larghezza, profondita } of AREE) {
    const x = larghezza / 2
    rettangolo(-x, x, profondita - LARGHEZZA_LINEA, profondita)
    rettangolo(-x, -x + LARGHEZZA_LINEA, 0, profondita)
    rettangolo(x - LARGHEZZA_LINEA, x, 0, profondita)
  }
  riempi(p.proiettaPoligono(cerchioATerra({ x: 0, y: 0, z: misure.distanzaRigore }, RAGGIO_DISCHETTO)))
}

function cerchioATerra(centro: Vec3, raggio: number): Vec3[] {
  return Array.from({ length: 32 }, (_, i) => {
    const angolo = (i / 32) * 2 * Math.PI
    return { x: centro.x + raggio * Math.cos(angolo), y: 0, z: centro.z + raggio * Math.sin(angolo) }
  })
}

/** Assi di pali e traversa: le misure della porta sono interne. */
function assiPorta({ larghezzaPorta, altezzaPorta, raggioPalo }: MisureCampo): { x: number; y: number } {
  return { x: larghezzaPorta / 2 + raggioPalo, y: altezzaPorta + raggioPalo }
}

function disegnaRete(ctx: CanvasRenderingContext2D, p: Proiezione, misure: MisureCampo): void {
  const { x, y } = assiPorta(misure)
  const fondo = -PROFONDITA_RETE
  const passi = (lunghezza: number) => {
    const n = Math.round(lunghezza / MAGLIA_RETE)
    return Array.from({ length: n + 1 }, (_, i) => i / n)
  }
  const linea = (...vertici: Vec3[]) => {
    vertici.forEach((v, i) => {
      const punto = p.proietta(v)
      if (i === 0) ctx.moveTo(punto.x, punto.y)
      else ctx.lineTo(punto.x, punto.y)
    })
  }

  ctx.beginPath()
  // Tetto e fondo, dalla traversa a terra
  for (const t of passi(2 * x)) {
    const lato = -x + 2 * x * t
    linea({ x: lato, y, z: 0 }, { x: lato, y, z: fondo }, { x: lato, y: 0, z: fondo })
  }
  // Giri orizzontali: fianco, fondo, fianco
  for (const t of passi(y)) {
    linea({ x: -x, y: y * t, z: 0 }, { x: -x, y: y * t, z: fondo }, { x, y: y * t, z: fondo }, { x, y: y * t, z: 0 })
  }
  // Tetto e fianchi, paralleli alla linea di porta
  for (const t of passi(PROFONDITA_RETE)) {
    const z = fondo * t
    linea({ x: -x, y: 0, z }, { x: -x, y, z }, { x, y, z }, { x, y: 0, z })
  }
  ctx.save()
  ctx.globalAlpha = 0.6
  ctx.strokeStyle = COLORI.rete
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.restore()
}

function disegnaPali(ctx: CanvasRenderingContext2D, p: Proiezione, misure: MisureCampo): void {
  const { x, y } = assiPorta(misure)
  ctx.beginPath()
  for (const v of [
    { x: -x, y: 0, z: 0 },
    { x: -x, y, z: 0 },
    { x, y, z: 0 },
    { x, y: 0, z: 0 },
  ]) {
    const punto = p.proietta(v)
    ctx.lineTo(punto.x, punto.y)
  }
  ctx.strokeStyle = COLORI.pali
  ctx.lineWidth = Math.max(3, 2 * misure.raggioPalo * p.scala({ x: 0, y: 0, z: 0 }))
  ctx.lineJoin = 'round'
  ctx.stroke()
}

type Corpo = NonNullable<Istantanea['portiere']>['capsula']

/**
 * Figura dentro la capsula della simulazione, orientata come lei.
 * Solo i guanti sporgono, di 0,10 m: di più mostrerebbero contatti che non esistono.
 */
function disegnaPortiere(ctx: CanvasRenderingContext2D, p: Proiezione, { da, a, raggio }: Corpo): void {
  const scala = p.scala(da)
  const base = p.proietta(da)
  const cima = p.proietta(a)
  const altezza = Math.hypot(cima.x - base.x, cima.y - base.y) + 2 * raggio * scala
  const r = raggio * scala
  const testa = 0.8 * r
  const guanto = 0.08 * scala

  ctx.save()
  // Origine sotto i piedi, y negative verso la testa
  ctx.translate(base.x, base.y)
  ctx.rotate(Math.atan2(cima.x - base.x, base.y - cima.y))
  ctx.translate(0, r)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  const spalle = -(altezza - 1.8 * testa)
  const mani = { x: r + 0.1 * scala - guanto, y: 0.62 * spalle }
  for (const lato of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(lato * 0.6 * r, spalle + 0.6 * r)
    ctx.lineTo(lato * mani.x, mani.y)
    ctx.strokeStyle = COLORI.bordo
    ctx.lineWidth = 0.12 * scala + 2 * BORDO
    ctx.stroke()
    ctx.strokeStyle = COLORI.maglia
    ctx.lineWidth = 0.12 * scala
    ctx.stroke()
  }

  ctx.strokeStyle = COLORI.bordo
  ctx.lineWidth = BORDO

  // Busto e gambe
  ctx.beginPath()
  ctx.roundRect(-r, spalle, 2 * r, -spalle, 0.7 * r)
  ctx.fillStyle = COLORI.maglia
  ctx.fill()
  // Pantaloncini e spazio tra le gambe
  ctx.fillStyle = COLORI.bordo
  ctx.fillRect(-r, 0.5 * spalle, 2 * r, -0.16 * spalle)
  ctx.fillRect(-0.1 * r, 0.4 * spalle, 0.2 * r, -0.4 * spalle)
  ctx.stroke()

  disco(ctx, { x: 0, y: -(altezza - testa) }, testa, COLORI.testa)
  for (const lato of [-1, 1]) disco(ctx, { x: lato * mani.x, y: mani.y }, guanto, COLORI.guanti)
  ctx.restore()
}

function disco(ctx: CanvasRenderingContext2D, { x, y }: Punto, raggio: number, colore: string): void {
  ctx.beginPath()
  ctx.arc(x, y, raggio, 0, 2 * Math.PI)
  ctx.fillStyle = colore
  ctx.fill()
  ctx.strokeStyle = COLORI.bordo
  ctx.lineWidth = BORDO
  ctx.stroke()
}

function disegnaOmbra(ctx: CanvasRenderingContext2D, p: Proiezione, pallone: Vec3, raggio: number): void {
  const punti = p.proiettaPoligono(cerchioATerra(pallone, raggio))
  ctx.save()
  ctx.globalAlpha = 0.45
  ctx.fillStyle = COLORI.ombra
  ctx.beginPath()
  punti.forEach(({ x, y }) => ctx.lineTo(x, y))
  ctx.fill()
  ctx.restore()
}

function disegnaPallone(ctx: CanvasRenderingContext2D, p: Proiezione, posizione: Vec3, raggio: number): void {
  disco(ctx, p.proietta(posizione), Math.max(4, raggio * p.scala(posizione)), COLORI.pallone)
}
