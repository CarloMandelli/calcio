import type { Modalita } from '../comune/tipi'
import { creaCasuale } from '../comune/casuale'
import { DISTANZA_TRIBUNA } from './fine-tiro'
import type { Proiezione } from './proiezione'
import { fermaTempo, FIGURE, posa, POSTO, SALTO_MASSIMO, spettatori, type Spettatore, type TempoPubblico } from './pubblico'

/** Design §4, "Pubblico". Scuri e poco accesi: più chiari toglierebbero contrasto a rete e pallone. */
const ABITI = ['#2C3E5C', '#5C2B33', '#2E4B3E', '#4A3A5C', '#5E4530', '#3A4854', '#1E2A3A', '#55524C', '#264C58', '#6A3B34']
const PELLI = ['#A87858', '#98694A', '#7C5138', '#5A3A28']
const CAPELLI = ['#1C1714', '#2E2018', '#4A3322', '#5A5650', '#241C1A']
const FONDO = '#1A2838'
/** Sulla metà destra delle figure: la luce viene da sinistra, come sui pali. */
const OMBRA = '#080E16'
/** La tribuna è più buia verso l'alto. */
const BUIO = { colore: '#0A121C', sotto: 0.14, sopra: 0.42 }
/** Copre la fila tagliata dall'orizzonte, che è a 1,8 m nei rigori e a 3 nelle punizioni. Altezze in m, bordo in px. */
const PARAPETTO: { colore: string; colorBordo: string; bordo: number; altezza: Record<Modalita, number> } = {
  colore: '#22384D',
  colorBordo: '#3A5068',
  bordo: 1,
  altezza: { rigori: 0.44, punizioni: 0.26 },
}

// Lunghezze in m
const ALTEZZA_TRIBUNA = 5
const GRADINO = { altezza: 0.5, profondita: 0.8 }
/** Altezza del collo nella prima fila. */
const PRIMA_FILA = 1.35
/** Ingombro di una figura attorno alla base del collo, a braccia alzate e, più stretto, da ferma. */
const INGOMBRO = { lato: 0.46, sopra: 0.62, sotto: 0.62 }
const INGOMBRO_FERMA = { lato: 0.27, sopra: 0.36, sotto: 0.62 }
/** Lo scarto in altezza tra i posti di una fila arriva a 0,07 m. */
const SCARTO_FILA = 0.07

/** Posizioni pronte delle braccia, da abbassate ad alzate. */
const POSE_BRACCIA = 6
/** Altezza, in pixel, delle fasce con cui il buio cresce verso l'alto. */
const FASCIA_BUIO = 4
const SEME_FIGURE = 181_598

export type Pubblico = {
  /** La riga più alta dello schermo, in px CSS, che uno spettatore può raggiungere. */
  cima(p: Proiezione): number
  /** Disegna la tribuna fino all'orizzonte; sopra le teste lo sfondo resta trasparente. */
  disegna(ctx: CanvasRenderingContext2D, p: Proiezione, modalita: Modalita, larghezza: number, tempo: TempoPubblico): void
}

const scalaTribuna = (p: Proiezione) => p.scala({ x: 0, y: 0, z: -DISTANZA_TRIBUNA })
const cimaTribuna = (p: Proiezione) => p.proietta({ x: 0, y: ALTEZZA_TRIBUNA, z: -DISTANZA_TRIBUNA }).y

/** Il canvas, che conserva le figure pronte, arriva da fuori come per gli strati. */
export function creaPubblico(creaCanvas: () => HTMLCanvasElement): Pubblico {
  const figure = creaFigure(creaCanvas)
  let posti: { file: number; perFila: number; elenco: Spettatore[] } = { file: 0, perFila: 0, elenco: [] }

  return {
    cima: (p) => cimaTribuna(p) - INGOMBRO.sopra * scalaTribuna(p) - SALTO_MASSIMO - 2,

    disegna(ctx, p, modalita, larghezza, tempo) {
      const mostrato = fermaTempo(tempo)
      const scala = scalaTribuna(p)
      const cima = cimaTribuna(p)
      const file = fileVisibili(p, cima + 0.3 * scala)
      // Anche le file lontane, più piccole, arrivano ai bordi della scena
      const perFila = 2 * Math.ceil(larghezza / 2 / (POSTO * scala * 0.7)) + 3
      if (posti.file !== file.length || posti.perFila !== perFila) {
        posti = { file: file.length, perFila, elenco: spettatori(file.length, perFila) }
      }

      ctx.save()
      ctx.fillStyle = FONDO
      ctx.fillRect(0, cima, larghezza, p.yOrizzonte + 1 - cima)

      // Da qui in pixel: figure e parapetto stanno su pixel interi, per non sfocare
      const { a: densita, e, f } = ctx.getTransform()
      ctx.setTransform(1, 0, 0, 1, e, f)
      const [larghezzaPixel, fine] = [Math.ceil(larghezza * densita), Math.round((p.yOrizzonte + 1) * densita)]
      const altoParapetto = Math.round((p.yOrizzonte - PARAPETTO.altezza[modalita] * scala) * densita)
      const copia = figure(scala * densita)

      // Chi è tutto dietro il parapetto si vede solo se esulta
      const sporge = mostrato.esultanza === null ? INGOMBRO_FERMA.sopra * scala : INGOMBRO.sopra * scala + SALTO_MASSIMO
      for (let fila = file.length - 1; fila >= 0; fila--) {
        const { y, scala: scalaFila } = file[fila]!
        if ((y - SCARTO_FILA * scalaFila - sporge) * densita >= altoParapetto) continue
        for (const s of posti.elenco.slice(fila * perFila, (fila + 1) * perFila)) {
          const x = larghezza / 2 + s.x * scalaFila
          if (x < -scala || x > larghezza + scala) continue
          const { dx, dy, braccia } = posa(s, mostrato, scala)
          copia(
            ctx,
            s.figura,
            braccia,
            dy > 0,
            Math.round(x * densita) + Math.round(dx * densita),
            Math.round((y - s.alto * scalaFila) * densita) - Math.round(dy * densita),
          )
        }
      }

      oscura(ctx, larghezzaPixel, Math.round(cima * densita), fine)

      ctx.fillStyle = PARAPETTO.colore
      ctx.fillRect(0, altoParapetto, larghezzaPixel, fine - altoParapetto)
      ctx.fillStyle = PARAPETTO.colorBordo
      ctx.fillRect(0, altoParapetto, larghezzaPixel, Math.round(PARAPETTO.bordo * densita))
      ctx.restore()
    },
  }
}

/** Riga del collo sullo schermo e scala di ogni fila, dalla più bassa, finché le teste stanno sotto `limite`. */
function fileVisibili(p: Proiezione, limite: number): { y: number; scala: number }[] {
  const file: { y: number; scala: number }[] = []
  for (;;) {
    const i = file.length
    const q = { x: 0, y: PRIMA_FILA + i * GRADINO.altezza, z: -DISTANZA_TRIBUNA - i * GRADINO.profondita }
    const { y } = p.proietta(q)
    if (y < limite) return file
    file.push({ y, scala: p.scala(q) })
  }
}

/** In una sola passata e solo su ciò che è già disegnato: farlo per ogni fila costerebbe quanto le figure. */
function oscura(ctx: CanvasRenderingContext2D, larghezza: number, alto: number, basso: number): void {
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = BUIO.colore
  for (let y = alto; y < basso; y += FASCIA_BUIO) {
    ctx.globalAlpha = BUIO.sopra + ((BUIO.sotto - BUIO.sopra) * (y - alto)) / (basso - alto)
    // La prima fascia comprende le teste e le braccia che sporgono sopra la tribuna
    const da = y === alto ? 0 : y
    ctx.fillRect(0, da, larghezza, y + FASCIA_BUIO - da)
  }
  ctx.restore()
}

/** Copia una figura con la base del collo in un punto, in pixel. */
type CopiaFigura = (ctx: CanvasRenderingContext2D, figura: number, braccia: number, inAria: boolean, x: number, y: number) => void

/** Tutte le figure in tutte le pose, su un solo canvas: si rifanno solo quando cambia la scala, in pixel per metro. */
function creaFigure(creaCanvas: () => HTMLCanvasElement): (scala: number) => CopiaFigura {
  let canvas: HTMLCanvasElement | null = null
  let pronta = 0

  return (scala) => {
    canvas ??= creaCanvas()
    const foglio = canvas
    // Un pixel di margine per lato: le figure accanto non si toccano
    const w = Math.ceil(2 * INGOMBRO.lato * scala) + 2
    const h = Math.ceil((INGOMBRO.sopra + INGOMBRO.sotto) * scala) + 2
    const collo = { x: Math.floor(w / 2), y: 1 + Math.round(INGOMBRO.sopra * scala) }
    if (scala !== pronta) {
      foglio.width = w * FIGURE
      foglio.height = h * POSE_BRACCIA
      const ctx = foglio.getContext('2d')
      if (ctx) {
        for (let figura = 0; figura < FIGURE; figura++) {
          for (let i = 0; i < POSE_BRACCIA; i++) {
            ctx.setTransform(scala, 0, 0, scala, w * figura + w / 2, h * i + 1 + INGOMBRO.sopra * scala)
            disegnaFigura(ctx, figura, i / (POSE_BRACCIA - 1))
          }
        }
      }
      pronta = scala
    }

    // Ferma, una figura occupa meno di metà della sua cella: si copia solo quella parte
    const lato = Math.floor(w / 2 - INGOMBRO_FERMA.lato * scala)
    const alto = Math.floor((INGOMBRO.sopra - INGOMBRO_FERMA.sopra) * scala)
    const ferma = { x: lato, y: alto, w: w - 2 * lato, h: Math.ceil((INGOMBRO_FERMA.sopra + INGOMBRO_FERMA.sotto) * scala) }
    const intera = { x: 0, y: 0, w, h }
    return (ctx, figura, braccia, inAria, x, y) => {
      const posizione = Math.round(braccia * (POSE_BRACCIA - 1))
      const r = posizione === 0 && !inAria ? ferma : intera
      ctx.drawImage(foglio, w * figura + r.x, h * posizione + r.y, r.w, r.h, x - collo.x + r.x, y - collo.y + r.y, r.w, r.h)
    }
  }
}

/** In m, con y verso il basso e l'origine alla base del collo. A questa distanza il viso è largo pochi px: niente lineamenti. */
function disegnaFigura(ctx: CanvasRenderingContext2D, figura: number, braccia: number): void {
  const casuale = creaCasuale(SEME_FIGURE + figura)
  const scegli = (colori: string[]) => colori[Math.floor(casuale() * colori.length)]!
  const abito = ABITI[figura % ABITI.length]!
  const pelle = scegli(PELLI)
  const capelli = scegli(CAPELLI)
  const aspetto = casuale()
  const spalle = 0.21 + 0.03 * casuale()
  const { sotto } = INGOMBRO

  const ellisse = (x: number, y: number, rx: number, ry: number, colore: string) => {
    ctx.fillStyle = colore
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI)
    ctx.fill()
  }
  const inOmbra = (opacita: number, disegna: () => void) => {
    ctx.save()
    ctx.globalAlpha = opacita
    ctx.fillStyle = OMBRA
    ctx.strokeStyle = OMBRA
    ctx.beginPath()
    disegna()
    ctx.restore()
  }

  // Busto
  ctx.fillStyle = abito
  ctx.beginPath()
  ctx.moveTo(-spalle, sotto)
  ctx.lineTo(-spalle - 0.02, 0.12)
  ctx.quadraticCurveTo(-spalle, 0.02, -0.07, 0)
  ctx.lineTo(0.07, 0)
  ctx.quadraticCurveTo(spalle, 0.02, spalle + 0.02, 0.12)
  ctx.lineTo(spalle, sotto)
  ctx.fill()
  inOmbra(0.38, () => {
    ctx.moveTo(0.09, 0.01)
    ctx.quadraticCurveTo(spalle, 0.02, spalle + 0.02, 0.12)
    ctx.lineTo(spalle, sotto)
    ctx.lineTo(0.11, sotto)
    ctx.fill()
  })
  // Collo
  ellisse(0, 0, 0.06, 0.05, pelle)

  if (braccia > 0) {
    // Prima salgono fino alle spalle, poi si distendono sopra la testa
    const [primo, secondo] = [Math.min(1, braccia * 2), Math.max(0, braccia * 2 - 1)]
    const gomito = { x: 0.24 + 0.05 * primo - 0.02 * secondo, y: 0.3 - 0.2 * primo - 0.27 * secondo }
    const polso = { x: 0.2 + 0.08 * primo + 0.03 * secondo, y: 0.45 - 0.55 * primo - 0.36 * secondo }
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const lato of [-1, 1]) {
      ctx.strokeStyle = abito
      ctx.lineWidth = 0.1
      ctx.beginPath()
      ctx.moveTo(lato * (spalle - 0.03), 0.07)
      ctx.lineTo(lato * gomito.x, gomito.y)
      ctx.lineTo(lato * polso.x, polso.y)
      ctx.stroke()
      ellisse(lato * polso.x, polso.y - 0.03, 0.055, 0.06, pelle)
    }
  } else {
    // Il braccio lungo il fianco
    inOmbra(0.45, () => {
      ctx.lineCap = 'butt'
      ctx.lineWidth = 0.03
      ctx.moveTo(-spalle + 0.07, 0.17)
      ctx.lineTo(-spalle + 0.08, sotto)
      ctx.stroke()
    })
  }

  // Testa: i capelli dietro, poi il viso, più scoperto in chi ne ha pochi
  ellisse(0, -0.17, 0.125, 0.15, capelli)
  if (aspetto < 0.75) ellisse(0, -0.135, 0.1, 0.115, pelle)
  else ellisse(0, -0.15, 0.1, 0.135, pelle)
  inOmbra(0.28, () => {
    ctx.ellipse(0, -0.135, 0.1, 0.115, 0, -Math.PI / 2, Math.PI / 2)
    ctx.quadraticCurveTo(0.09, -0.135, 0.03, -0.25)
    ctx.fill()
  })
  const berretto = aspetto > 0.55 && aspetto < 0.7
  if (berretto) {
    ctx.fillStyle = ABITI[(figura * 3 + 1) % ABITI.length]!
    ctx.beginPath()
    ctx.ellipse(0, -0.2, 0.13, 0.12, 0, Math.PI, 2 * Math.PI)
    ctx.fill()
  }
}
