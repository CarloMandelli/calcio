import type { Modalita, Vec3 } from '../comune/tipi'
import { interpola, modulo, sommaScalata } from '../comune/vettori'
import type { Istantanea } from '../simulazione/tiro'
import { figuraBarriera, type ParteGiocatore } from './figura-barriera'
import { figuraPortiere, type Parte } from './figura-portiere'
import {
  assiPorta,
  DISTANZA_TRIBUNA,
  DURATA_ONDA,
  PROFONDITA_RETE,
  siDisegna,
  visibili,
  type FineTiro,
  type MisureCampo,
} from './fine-tiro'
import { lineaFrontale } from './linea-campo'
import { nastro, type TrattoNastro } from './nastro-scia'
import { ondeggia } from './onda-rete'
import { disegnaPrato } from './prato'
import { creaProiezione, type Proiezione, type Punto } from './proiezione'
import { DURATA_SCIA, type PuntoScia } from './scia'
import type { Terreno } from './terreno'

/** Design §4; i colori del prato sono in prato.ts. */
export const COLORI = {
  cieloAlto: '#0F2436',
  cieloBasso: '#1D4060',
  tribuna: '#22384D',
  linee: '#FFFFFF',
  rete: '#AFC1D4',
  pali: '#FFFFFF',
  maglia: '#FFC53D',
  testa: '#FFD9B8',
  guanti: '#FFFFFF',
  magliaBarriera: '#14202E',
  pantalonciniBarriera: '#566B80',
  bordoBarriera: '#F4F6F8',
  pallone: '#F4F6F8',
  bordo: '#14202E',
  ombra: '#0B2A16',
  scia: '#FFFFFF',
  paliColpiti: '#FFC53D',
  portiereParata: '#FFFFFF',
  barrieraColpita: '#FFC53D',
  indicatore: '#FFFFFF',
} as const

type Portiere = NonNullable<Istantanea['portiere']>

export type Vista = {
  modalita: Modalita
  partenza: Vec3
  istantanea: Istantanea
  scia: readonly PuntoScia[]
  /** Movimento del pallone dopo l'esito e secondi passati dalla fine; null fino all'esito. */
  fine: { movimento: FineTiro; tempo: number } | null
  /** Falso con il movimento ridotto. */
  ondaRete: boolean
}

const DENSITA_MASSIMA = 2
const BORDO = 1.5
const BORDO_BARRIERA = 2
/** Braccia e divisione delle gambe dei giocatori. */
const LINEA_BARRIERA = 1
/** Contorno del portiere dopo una parata. */
const BORDO_PARATA = 3
/** Contorno dell'intera barriera quando devia il pallone. */
const BORDO_DEVIAZIONE = 3
const OPACITA_SCIA = 0.6
/** Di pallone e giocatori: con i fili sotto, il contrasto non scende sotto quello del prato liscio della 1.0.1. */
export const OPACITA_OMBRA = 0.5
/** Triangolo che segue il pallone fuori inquadratura, e la sua distanza dal bordo della scena. */
const LATO_INDICATORE = 16
const MARGINE_INDICATORE = 8

// Lunghezze in m
const ALTEZZA_TRIBUNA = 5
const META_LINEA_PORTA = 200
const LARGHEZZA_LINEA = 0.12
/** Spessore minimo sullo schermo della linea di porta e di quelle frontali delle aree, in px. */
const MINIMO_LINEA_PORTA = 1.5
const MINIMO_LINEA_AREA = 1
/** Poco più largo del pallone: altrimenti l'ombra lo coprirebbe del tutto. */
const RAGGIO_DISCHETTO = 0.15
const RAGGIO_OMBRA_GIOCATORE = 0.25
const AREE = [
  { larghezza: 18.32, profondita: 5.5 },
  { larghezza: 40.32, profondita: 16.5 },
]
const MAGLIA_RETE = 0.3

/** Disegna la scena adattandola alla misura attuale del canvas. */
export function disegnaScena(canvas: HTMLCanvasElement, misure: MisureCampo, vista: Vista, terreno: Terreno): void {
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
  const { portiere, barriera, esito } = vista.istantanea
  const { fine } = vista
  const posizione = fine ? fine.movimento.posizione(fine.tempo) : vista.istantanea.pallone.posizione
  const visibile = fine ? visibili(fine.movimento, fine.tempo, p, misure) : { pallone: true, ombra: true }

  disegnaSfondo(ctx, p, larghezza, altezza)
  // Dipende solo da ciò che sta fermo durante un tiro: altro, qui, rifarebbe il prato a ogni fotogramma
  const chiave = [vista.modalita, vista.partenza.x, vista.partenza.z, larghezza, altezza, canvas.width, canvas.height].join()
  terreno.copia(ctx, Math.floor((p.yOrizzonte * canvas.height) / altezza), chiave, (c) => {
    disegnaPrato(c, p, vista.partenza, larghezza, altezza)
    disegnaLinee(c, p, misure)
  })
  const tocco = vista.ondaRete && fine ? fine.movimento.toccoRete : null
  disegnaRete(ctx, p, misure, tocco && fine ? { punto: tocco.punto, tempo: fine.tempo - tocco.tempo } : null)
  // A terra anche durante il salto: mostra il distacco
  for (const piedi of barriera ?? []) disegnaOmbra(ctx, p, piedi, RAGGIO_OMBRA_GIOCATORE)
  if (visibile.ombra) disegnaOmbra(ctx, p, posizione, misure.raggioPallone)

  const contornoPallone = visibile.pallone ? cerchioPallone(p, posizione, misure.raggioPallone) : null
  const elementi = [{ posizione: { x: 0, y: 0, z: 0 }, disegna: () => disegnaPali(ctx, p, misure, esito === 'Palo') }]
  if (portiere) {
    // Alla stessa profondità dei pali: resta davanti perché l'ordinamento è stabile.
    elementi.push({ posizione: portiere.centro, disegna: () => disegnaPortiere(ctx, p, portiere, esito === 'Parata') })
  }
  if (barriera) {
    const figure = figuraBarriera(barriera)
    if (esito === 'Barriera') {
      // Dietro a tutti i giocatori: non copre nessuno
      const lontano = barriera.reduce((a, b) => (b.z < a.z ? b : a))
      elementi.push({ posizione: lontano, disegna: () => disegnaContornoBarriera(ctx, p, figure) })
    }
    figure.forEach((parti, i) => {
      elementi.push({ posizione: barriera[i]!, disegna: () => disegnaGiocatore(ctx, p, parti) })
    })
  }
  if (contornoPallone) {
    elementi.push({ posizione, disegna: () => disco(ctx, contornoPallone.centro, contornoPallone.raggio, COLORI.pallone) })
  }
  const siVede = ({ posizione }: PuntoScia) => !fine || siDisegna(fine.movimento.situazione, posizione, p, misure)
  const forza = (q: PuntoScia) => 1 - q.eta / DURATA_SCIA
  for (const gruppo of gruppiContigui(vista.scia, siVede)) {
    // Largo come il pallone all'inizio della scia e a punta alla fine
    const punti = gruppo.map((q) => ({
      ...p.proietta(q.posizione),
      meta: forza(q) * misure.raggioPallone * p.scala(q.posizione),
    }))
    // Un tratto alla volta: la scia può cominciare davanti al portiere e finire dietro.
    for (const tratto of nastro(punti)) {
      const da = gruppo[tratto.da]!
      const opacita = (OPACITA_SCIA * (forza(da) + forza(gruppo[tratto.a]!))) / 2
      elementi.push({
        posizione: da.posizione,
        disegna: () => disegnaTrattoScia(ctx, tratto, opacita, contornoPallone, larghezza, altezza),
      })
    }
  }
  // Lungo ogni raggio della visuale z cala, quindi ordina come la profondità. Conta però anche per la porta vista di
  // lato: pali e portiere stanno a z = 0, ma i due pali non sono alla stessa distanza da chi guarda.
  elementi.sort((a, b) => a.posizione.z - b.posizione.z)
  for (const { disegna } of elementi) disegna()
  if (esito === null && contornoPallone) disegnaIndicatore(ctx, contornoPallone, larghezza, altezza)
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
}

function disegnaLinee(ctx: CanvasRenderingContext2D, p: Proiezione, misure: MisureCampo): void {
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

  ctx.fillStyle = COLORI.linee
  const frontale = (meta: number, lontano: number, minimo: number) => {
    ctx.beginPath()
    for (const contorno of lineaFrontale(p, meta, lontano, LARGHEZZA_LINEA, minimo)) {
      contorno.forEach(({ x, y }, i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
      ctx.closePath()
    }
    ctx.fill()
  }
  frontale(META_LINEA_PORTA, 0, MINIMO_LINEA_PORTA)
  for (const { larghezza, profondita } of AREE) {
    const x = larghezza / 2
    frontale(x, profondita - LARGHEZZA_LINEA, MINIMO_LINEA_AREA)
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

type Onda = { punto: Vec3; tempo: number }

function disegnaRete(ctx: CanvasRenderingContext2D, p: Proiezione, misure: MisureCampo, onda: Onda | null): void {
  const { x, y } = assiPorta(misure)
  const fondo = -PROFONDITA_RETE
  const passi = (lunghezza: number) => {
    const n = Math.round(lunghezza / MAGLIA_RETE)
    return Array.from({ length: n + 1 }, (_, i) => i / n)
  }
  const mossa = onda && onda.tempo > 0 && onda.tempo < DURATA_ONDA ? onda : null
  const linea = (...vertici: Vec3[]) => {
    // A rete ferma bastano gli angoli; quando ondeggia le linee si piegano a ogni maglia
    const punti = mossa ? infittisci(vertici).map((v) => ondeggia(v, mossa.punto, mossa.tempo)) : vertici
    punti.forEach((v, i) => {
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
  // Vista di lato la rete piega ad angolo acuto: senza limite gli spigoli diventano punte
  ctx.miterLimit = 2
  ctx.stroke()
  ctx.restore()
}

/** Aggiunge vertici lungo ogni lato, a distanza di una maglia o meno. */
function infittisci(vertici: readonly Vec3[]): Vec3[] {
  return vertici.flatMap((b, i) => {
    const a = vertici[i - 1]
    if (!a) return [b]
    const n = Math.ceil(modulo(sommaScalata(b, a, -1)) / MAGLIA_RETE)
    return Array.from({ length: n }, (_, k) => interpola(a, b, (k + 1) / n))
  })
}

function disegnaPali(ctx: CanvasRenderingContext2D, p: Proiezione, misure: MisureCampo, colpiti: boolean): void {
  const { x, y } = assiPorta(misure)
  ctx.save()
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
  ctx.strokeStyle = colpiti ? COLORI.paliColpiti : COLORI.pali
  ctx.lineWidth = Math.max(3, 2 * misure.raggioPalo * p.scala({ x: 0, y: 0, z: 0 }))
  ctx.lineJoin = 'round'
  ctx.stroke()
  // Il canvas conserva le impostazioni: la rete del disegno successivo non deve ereditarle.
  ctx.restore()
}

const COLORI_PORTIERE: Record<Exclude<Parte['nome'], 'divisione'>, string> = {
  braccio: COLORI.maglia,
  gambe: COLORI.maglia,
  pantaloncini: COLORI.bordo,
  busto: COLORI.maglia,
  testa: COLORI.testa,
  guanto: COLORI.guanti,
  guanti: COLORI.guanti,
}

function disegnaPortiere(ctx: CanvasRenderingContext2D, p: Proiezione, portiere: Portiere, parata: boolean): void {
  const parti = figuraPortiere(portiere)
  const traccia = (contorno: Parte['contorno']) => {
    ctx.beginPath()
    for (const { x, y } of contorno) {
      const punto = p.proietta({ x, y, z: portiere.centro.z })
      ctx.lineTo(punto.x, punto.y)
    }
  }
  ctx.save()
  ctx.lineJoin = 'round'
  if (parata) {
    // Sotto la figura: ne resta visibile solo il contorno esterno.
    ctx.strokeStyle = COLORI.portiereParata
    ctx.lineWidth = BORDO + 2 * BORDO_PARATA
    for (const { nome, contorno } of parti) {
      if (nome === 'divisione') continue
      traccia(contorno)
      ctx.closePath()
      ctx.stroke()
    }
  }
  ctx.strokeStyle = COLORI.bordo
  ctx.lineWidth = BORDO
  for (const { nome, contorno } of parti) {
    traccia(contorno)
    if (nome !== 'divisione') {
      ctx.closePath()
      ctx.fillStyle = COLORI_PORTIERE[nome]
      ctx.fill()
    }
    ctx.stroke()
  }
  ctx.restore()
}

const COLORI_GIOCATORE: Record<Exclude<ParteGiocatore['nome'], 'linea'>, string> = {
  gambe: COLORI.magliaBarriera,
  pantaloncini: COLORI.pantalonciniBarriera,
  busto: COLORI.magliaBarriera,
  testa: COLORI.testa,
  mani: COLORI.testa,
}

function tracciaParte(ctx: CanvasRenderingContext2D, p: Proiezione, { contorno }: ParteGiocatore): void {
  ctx.beginPath()
  for (const vertice of contorno) {
    const punto = p.proietta(vertice)
    ctx.lineTo(punto.x, punto.y)
  }
}

/** Dalle stesse parti dei giocatori, quindi li segue nel salto; ne resta visibile solo ciò che sta oltre il bordo chiaro. */
function disegnaContornoBarriera(ctx: CanvasRenderingContext2D, p: Proiezione, figure: readonly ParteGiocatore[][]): void {
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.strokeStyle = COLORI.barrieraColpita
  ctx.lineWidth = BORDO_BARRIERA + 2 * BORDO_DEVIAZIONE
  for (const parte of figure.flat()) {
    if (parte.nome === 'linea' || parte.nome === 'mani') continue
    tracciaParte(ctx, p, parte)
    ctx.closePath()
    ctx.stroke()
  }
  ctx.restore()
}

function disegnaGiocatore(ctx: CanvasRenderingContext2D, p: Proiezione, parti: readonly ParteGiocatore[]): void {
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.strokeStyle = COLORI.bordoBarriera
  for (const parte of parti) {
    const { nome } = parte
    tracciaParte(ctx, p, parte)
    if (nome !== 'linea') {
      ctx.closePath()
      ctx.fillStyle = COLORI_GIOCATORE[nome]
      ctx.fill()
    }
    if (nome === 'mani') continue
    ctx.lineWidth = nome === 'linea' ? LINEA_BARRIERA : BORDO_BARRIERA
    ctx.stroke()
  }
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

function disegnaOmbra(ctx: CanvasRenderingContext2D, p: Proiezione, corpo: Vec3, raggio: number): void {
  const punti = p.proiettaPoligono(cerchioATerra(corpo, raggio))
  ctx.save()
  ctx.globalAlpha = OPACITA_OMBRA
  ctx.fillStyle = COLORI.ombra
  ctx.beginPath()
  punti.forEach(({ x, y }) => ctx.lineTo(x, y))
  ctx.fill()
  ctx.restore()
}

type Cerchio = { centro: Punto; raggio: number }

function cerchioPallone(p: Proiezione, posizione: Vec3, raggio: number): Cerchio {
  return { centro: p.proietta(posizione), raggio: Math.max(4, raggio * p.scala(posizione)) }
}

/** Dove il pallone non è stato disegnato la scia si interrompe: i punti prima e dopo formano gruppi separati. */
function gruppiContigui(scia: readonly PuntoScia[], siVede: (q: PuntoScia) => boolean): PuntoScia[][] {
  const gruppi: PuntoScia[][] = [[]]
  for (const q of scia) {
    if (siVede(q)) gruppi.at(-1)!.push(q)
    else gruppi.push([])
  }
  return gruppi
}

/** Non copre il pallone. */
function disegnaTrattoScia(
  ctx: CanvasRenderingContext2D,
  { contorni }: TrattoNastro,
  opacita: number,
  pallone: Cerchio | null,
  larghezza: number,
  altezza: number,
): void {
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, larghezza, altezza)
  if (pallone) {
    ctx.moveTo(pallone.centro.x + pallone.raggio, pallone.centro.y)
    ctx.arc(pallone.centro.x, pallone.centro.y, pallone.raggio, 0, 2 * Math.PI)
  }
  ctx.clip('evenodd')
  ctx.globalAlpha = opacita
  ctx.fillStyle = COLORI.scia
  // Un solo riempimento: tra tratto e cuneo non resta una fessura
  ctx.beginPath()
  for (const [primo, ...altri] of contorni) {
    ctx.moveTo(primo!.x, primo!.y)
    for (const { x, y } of altri) ctx.lineTo(x, y)
  }
  ctx.fill()
  ctx.restore()
}

/** Se il pallone è tutto fuori dalla scena, un triangolo sul bordo punta verso di lui (design §4). */
function disegnaIndicatore(
  ctx: CanvasRenderingContext2D,
  { centro, raggio }: Cerchio,
  larghezza: number,
  altezza: number,
): void {
  const visibile =
    centro.x > -raggio && centro.x < larghezza + raggio && centro.y > -raggio && centro.y < altezza + raggio
  if (visibile) return
  const meta = LATO_INDICATORE / 2
  const entro = (valore: number, fine: number) =>
    Math.min(Math.max(valore, MARGINE_INDICATORE + meta), fine - MARGINE_INDICATORE - meta)
  const x = entro(centro.x, larghezza)
  const y = entro(centro.y, altezza)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.atan2(centro.y - y, centro.x - x))
  ctx.beginPath()
  ctx.moveTo(meta, 0)
  ctx.lineTo(-meta, meta)
  ctx.lineTo(-meta, -meta)
  ctx.closePath()
  ctx.lineJoin = 'round'
  ctx.fillStyle = COLORI.indicatore
  ctx.fill()
  ctx.strokeStyle = COLORI.bordo
  ctx.lineWidth = BORDO
  ctx.stroke()
  ctx.restore()
}
