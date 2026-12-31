import type { Modalita, Vec3 } from '../comune/tipi'
import { sommaScalata } from '../comune/vettori'
import type { Istantanea } from '../simulazione/tiro'
import { figuraBarriera, type ParteGiocatore } from './figura-barriera'
import { figuraPortiere, type Parte, type PortiereVisto } from './figura-portiere'
import type { Pubblico } from './figura-pubblico'
import { siDisegna, visibili, type FineTiro } from './fine-tiro'
import { lineaFrontale } from './linea-campo'
import { nastro, type TrattoNastro } from './nastro-scia'
import { assiPorta, disegnaOmbrePali, disegnaPali, PROFONDITA_RETE, type MisureCampo } from './porta'
import { disegnaPrato } from './prato'
import { creaProiezione, type Proiezione, type Punto } from './proiezione'
import { tacca, type TempoPubblico } from './pubblico'
import { creaRete } from './rete'
import { DURATA_SCIA, type PuntoScia } from './scia'
import type { Area, Strato } from './strato'

/** Design §4; i colori del prato sono in prato.ts, quelli di pali e traversa in porta.ts, quelli della tribuna in figura-pubblico.ts. */
export const COLORI = {
  cieloAlto: '#0F2436',
  cieloBasso: '#1D4060',
  linee: '#FFFFFF',
  rete: '#AFC1D4',
  maglia: '#FFC53D',
  testa: '#FFD9B8',
  guanti: '#7DD3F5',
  magliaBarriera: '#14202E',
  pantalonciniBarriera: '#566B80',
  bordoBarriera: '#F4F6F8',
  pallone: '#F4F6F8',
  bordo: '#14202E',
  ombra: '#0B2A16',
  scia: '#FFFFFF',
  portiereParata: '#FFFFFF',
  barrieraColpita: '#FFC53D',
  indicatore: '#FFFFFF',
} as const

/** Dopo lo stacco dalla simulazione ha anche le pose di caduta, presa e rialzata. */
type Portiere = NonNullable<Istantanea['portiere']> & PortiereVisto

export type Vista = {
  modalita: Modalita
  partenza: Vec3
  istantanea: Omit<Istantanea, 'portiere'> & { portiere: Portiere | null }
  scia: readonly PuntoScia[]
  /** Movimento del pallone dopo l'esito e secondi passati dalla fine; null fino all'esito. */
  fine: { movimento: FineTiro; tempo: number } | null
  /** Dov'è il pallone trattenuto dal portiere; null se segue la simulazione o il movimento dopo l'esito. */
  tenuto: Vec3 | null
  pubblico: TempoPubblico
}

/** Ciò che si conserva tra un fotogramma e l'altro: le parti ferme e la tribuna, che cambia solo ogni tanto. */
export type Strati = { terreno: Strato; rete: Strato; tribuna: Strato; pubblico: Pubblico }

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
const OPACITA_RETE = 0.6
/** Di pallone e giocatori: con i fili sotto, il contrasto non scende sotto quello del prato liscio della 1.0.1. */
export const OPACITA_OMBRA = 0.5
/** Più chiara: quella del pallone deve restare la più evidente. */
export const OPACITA_OMBRA_PORTIERE = 0.4
/** Dentro l'ombra del portiere quella del pallone si confonderebbe (S12.4): lì si ripassa. */
export const OPACITA_RIPASSO = 0.6
/** Profondità minima sullo schermo dell'ombra del portiere, in px. */
const MINIMO_OMBRA_PORTIERE = 6
/** Triangolo che segue il pallone fuori inquadratura, e la sua distanza dal bordo della scena. */
const LATO_INDICATORE = 16
const MARGINE_INDICATORE = 8

// Lunghezze in m
const META_LINEA_PORTA = 200
const LARGHEZZA_LINEA = 0.12
/** Spessore minimo sullo schermo della linea di porta e di quelle frontali delle aree, in px. */
const MINIMO_LINEA_PORTA = 1.5
const MINIMO_LINEA_AREA = 1
/** Poco più largo del pallone: altrimenti l'ombra lo coprirebbe del tutto. */
const RAGGIO_DISCHETTO = 0.15
const RAGGIO_OMBRA_GIOCATORE = 0.25
/** L'ombra del portiere: metà della profondità e quanto sporge oltre il corpo visto dall'alto. */
const META_OMBRA_PORTIERE = 0.3
const SPORGENZA_OMBRA = 0.1
const AREE = [
  { larghezza: 18.32, profondita: 5.5 },
  { larghezza: 40.32, profondita: 16.5 },
]

/**
 * Disegna la scena adattandola alla misura attuale del canvas. Con `soloPubblico` ridisegna solo la fascia di schermo in
 * cui il pubblico si muove, con tutto ciò che le sta davanti: vale se il resto è già disegnato e non è cambiato.
 */
export function disegnaScena(canvas: HTMLCanvasElement, misure: MisureCampo, vista: Vista, strati: Strati, soloPubblico = false): void {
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
  const { tenuto } = vista
  // Il pallone tenuto non prosegue: dopo l'esito lo muove solo il portiere
  const fine = tenuto ? null : vista.fine
  const posizione = tenuto ?? (fine ? fine.movimento.posizione(fine.tempo) : vista.istantanea.pallone.posizione)
  const visibile = fine ? visibili(fine.movimento, fine.tempo, p, misure) : { pallone: true, ombra: true }

  // Dipende solo da ciò che sta fermo durante un tiro: altro, qui, rifarebbe il prato a ogni fotogramma
  const chiave = [vista.modalita, vista.partenza.x, vista.partenza.z, larghezza, altezza, canvas.width, canvas.height].join()
  const cima = Math.floor((p.yOrizzonte * canvas.height) / altezza)
  const altoTribuna = Math.max(0, Math.floor((strati.pubblico.cima(p) * canvas.height) / altezza))
  // Finisce con la riga dell'orizzonte, che il prato copre in parte
  const tribuna = { x: 0, y: altoTribuna, larghezza: canvas.width, altezza: cima + 1 - altoTribuna }

  ctx.save()
  if (soloPubblico) {
    const { a, d } = ctx.getTransform()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.beginPath()
    ctx.rect(tribuna.x, tribuna.y, tribuna.larghezza, tribuna.altezza)
    ctx.clip()
    ctx.setTransform(a, 0, 0, d, 0, 0)
  }
  disegnaCielo(ctx, p, larghezza, altezza)
  strati.tribuna.copia(ctx, tribuna, `${chiave};${tacca(vista.pubblico)}`, (c) =>
    strati.pubblico.disegna(c, p, vista.modalita, larghezza, vista.pubblico),
  )
  strati.terreno.copia(ctx, { x: 0, y: cima, larghezza: canvas.width, altezza: canvas.height - cima }, chiave, (c) => {
    disegnaPrato(c, p, vista.partenza, larghezza, altezza)
    disegnaOmbrePali(c, p, misure)
    disegnaLinee(c, p, misure)
  })
  const rete = creaRete(misure)
  const tocchi = fine ? rete.attivi(fine.movimento.tocchi, fine.tempo) : []
  if (fine && tocchi.length > 0) {
    const fili = rete.fili.map((filo) => filo.map((q) => sommaScalata(q, rete.spostamento(q, tocchi, fine.tempo), 1)))
    disegnaRete(ctx, p, fili)
  } else {
    // Ridisegnarla a ogni fotogramma, come quando si gonfia, costa troppo
    const area = areaPorta(p, misure, canvas.width / larghezza, canvas.height / altezza)
    strati.rete.copia(ctx, area, chiave, (c) => disegnaRete(c, p, rete.fili))
  }
  // A terra anche durante il salto: mostra il distacco
  for (const piedi of barriera ?? []) disegnaOmbra(ctx, p, piedi, RAGGIO_OMBRA_GIOCATORE)
  const ombraPortiere = portiere && contornoOmbraPortiere(p, portiere)
  if (ombraPortiere) {
    ctx.save()
    escludiLineaPorta(ctx, p, larghezza, altezza)
    riempiOmbra(ctx, ombraPortiere, OPACITA_OMBRA_PORTIERE)
    ctx.restore()
  }
  if (visibile.ombra) {
    const ombra = p.proiettaPoligono(cerchioATerra(posizione, misure.raggioPallone))
    riempiOmbra(ctx, ombra, OPACITA_OMBRA)
    // Lontane, quasi sempre: i ritagli costano
    if (ombraPortiere && siIncrociano(ombra, ombraPortiere)) {
      ctx.save()
      escludiLineaPorta(ctx, p, larghezza, altezza)
      ctx.beginPath()
      ombraPortiere.forEach(({ x, y }) => ctx.lineTo(x, y))
      ctx.clip('nonzero')
      riempiOmbra(ctx, ombra, OPACITA_RIPASSO)
      ctx.restore()
    }
  }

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
  ctx.restore()
}

function disegnaCielo(ctx: CanvasRenderingContext2D, p: Proiezione, larghezza: number, altezza: number): void {
  const cielo = ctx.createLinearGradient(0, 0, 0, p.yOrizzonte)
  cielo.addColorStop(0, COLORI.cieloAlto)
  cielo.addColorStop(1, COLORI.cieloBasso)
  ctx.fillStyle = cielo
  ctx.fillRect(0, 0, larghezza, altezza)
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

/** I pixel della scena attorno alla porta: la rete a riposo sta tutta qui dentro. */
function areaPorta(p: Proiezione, misure: MisureCampo, densitaX: number, densitaY: number): Area {
  const { x, y } = assiPorta(misure)
  const vertici = [-x, x].flatMap((a) => [0, y].flatMap((b) => [0, -PROFONDITA_RETE].map((z) => p.proietta({ x: a, y: b, z }))))
  const [xs, ys] = [vertici.map((q) => q.x * densitaX), vertici.map((q) => q.y * densitaY)]
  // Spazio per lo spessore delle linee
  const margine = 4
  const [sinistra, alto] = [Math.floor(Math.min(...xs)) - margine, Math.floor(Math.min(...ys)) - margine]
  return {
    x: sinistra,
    y: alto,
    larghezza: Math.ceil(Math.max(...xs)) + margine - sinistra,
    altezza: Math.ceil(Math.max(...ys)) + margine - alto,
  }
}

function disegnaRete(ctx: CanvasRenderingContext2D, p: Proiezione, fili: readonly (readonly Vec3[])[]): void {
  ctx.save()
  ctx.beginPath()
  for (const filo of fili) {
    filo.forEach((q, i) => {
      const { x, y } = p.proietta(q)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
  }
  ctx.globalAlpha = OPACITA_RETE
  ctx.strokeStyle = COLORI.rete
  ctx.lineWidth = 1
  // Vista di lato la rete piega ad angolo acuto: senza limite gli spigoli diventano punte
  ctx.miterLimit = 2
  ctx.stroke()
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
  riempiOmbra(ctx, p.proiettaPoligono(cerchioATerra(corpo, raggio)), OPACITA_OMBRA)
}

/** Dice se due contorni possono sovrapporsi, dai rettangoli che li contengono. */
function siIncrociano(a: readonly Punto[], b: readonly Punto[]): boolean {
  return (['x', 'y'] as const).every((asse) => {
    const [as, bs] = [a.map((q) => q[asse]), b.map((q) => q[asse])]
    return Math.min(...as) < Math.max(...bs) && Math.min(...bs) < Math.max(...as)
  })
}

/** Ellisse a terra sotto il corpo disegnato: quanto ne è staccata mostra la caduta (design §4). */
function contornoOmbraPortiere(p: Proiezione, { capsula: { da, a, raggio } }: Portiere): Punto[] {
  const centro = { x: (da.x + a.x) / 2, y: 0, z: 0 }
  const metaLunga = Math.abs(a.x - da.x) / 2 + raggio + SPORGENZA_OMBRA
  // Vista di lato la linea di porta è inclinata: lo spessore si misura di traverso
  const [q, lungo, vicino, lontano] = [
    centro,
    { ...centro, x: centro.x + 1 },
    { ...centro, z: META_OMBRA_PORTIERE },
    { ...centro, z: -META_OMBRA_PORTIERE },
  ].map((v) => p.proietta(v)) as [Punto, Punto, Punto, Punto]
  const [ux, uy] = [lungo.x - q.x, lungo.y - q.y]
  const spessore = Math.abs((vicino.x - lontano.x) * uy - (vicino.y - lontano.y) * ux) / Math.hypot(ux, uy)
  const metaProfonda = META_OMBRA_PORTIERE * Math.max(1, MINIMO_OMBRA_PORTIERE / spessore)
  const cerchio = cerchioATerra({ x: 0, y: 0, z: 0 }, 1)
  return p.proiettaPoligono(cerchio.map(({ x, z }) => ({ x: centro.x + x * metaLunga, y: 0, z: z * metaProfonda })))
}

/**
 * Da qui non si disegna più sulla linea di porta, che è già nel terreno: resta bianca con gli stessi bordi. Le regole di
 * `clip` sono sempre indicate: senza, i test riconoscono il ridisegno della sola fascia del pubblico.
 */
function escludiLineaPorta(ctx: CanvasRenderingContext2D, p: Proiezione, larghezza: number, altezza: number): void {
  // Un ritaglio per contorno: dove due si sovrappongono la regola pari-dispari li annullerebbe
  for (const contorno of lineaFrontale(p, META_LINEA_PORTA, 0, LARGHEZZA_LINEA, MINIMO_LINEA_PORTA)) {
    ctx.beginPath()
    ctx.rect(0, 0, larghezza, altezza)
    contorno.forEach(({ x, y }, i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
    ctx.closePath()
    ctx.clip('evenodd')
  }
}

function riempiOmbra(ctx: CanvasRenderingContext2D, punti: readonly Punto[], opacita: number): void {
  ctx.save()
  ctx.globalAlpha = opacita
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
