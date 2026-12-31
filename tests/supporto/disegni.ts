import { expect, type Page } from '@playwright/test'
import type { Modalita } from '../../src/comune/tipi'
import { BORDI, SEGNALI } from '../../src/rendering/disegno-figure'
import { figuraPortiere, type PortiereVisto } from '../../src/rendering/figura-portiere'
import type { Proiezione } from '../../src/rendering/proiezione'
import { apriTiro } from './apertura'
import { riconosciFascia, type FinestraFascia } from './pubblico'

export type Punto = { x: number; y: number }
/**
 * Ciò che il gioco ha disegnato in un fotogramma. `ombra` è quella del pallone, `ombraPortiere` il contorno di quella del
 * portiere, `parata` dice se il portiere ha il bordo bianco, `scia` quanti tratti ha la scia. `rete` è vuota se la rete è a riposo: allora si copia da un'immagine pronta.
 */
export type Fotogramma = { t: number; esito: string; pallone: (Punto & { raggio: number }) | null; ombra: Punto | null; ombraPortiere: Punto[]; parata: boolean; rete: string; portiere: string; scia: number; opacitaScia: number; barriera: Punto[]; contornoBarriera: Punto[]; triangolo: Punto | null }
/** `fotogrammi` sono i disegni di tutta la scena, `fasce` gli istanti di quelli della sola fascia del pubblico. */
export type Finestra = FinestraFascia & { fotogrammi: Fotogramma[]; fasce: number[]; esitoVisto: number; reteARiposo: string }

/** Di quanti px al massimo le parti gialle del portiere registrate distano da quelle attese, vertice per vertice. */
export function scartoPortiere({ portiere }: Fotogramma, atteso: PortiereVisto, p: Proiezione): number {
  const visti = (JSON.parse(`[${portiere.replaceAll('][', '],[')}]`) as Punto[][]).flat()
  const attesi = figuraPortiere(atteso)
    .filter(({ materiale }) => materiale === 'maglia' || materiale === 'calzettoni')
    .flatMap(({ contorno }) => contorno.map(({ x, y }) => p.proietta({ x, y, z: 0 })))
  if (visti.length === 0 || visti.length !== attesi.length) return Infinity
  return Math.max(...attesi.map((q, i) => Math.hypot(q.x - visti[i]!.x, q.y - visti[i]!.y)))
}

/** Orologio fermo e registrazione dei disegni sul canvas, riconosciuti dal colore. */
export async function apriRegistrando(page: Page, seed: number, modalita: Modalita = 'rigori') {
  await page.clock.install({ time: 0 })
  await riconosciFascia(page)
  // Un tracciato sta a cavallo del contorno: se ne vede solo la metà esterna
  const spessori = {
    parata: 2 * (BORDI.portiere.spessore + SEGNALI.parata.spessore),
    giocatore: 2 * BORDI.giocatore.spessore,
    barriera: 2 * (BORDI.giocatore.spessore + SEGNALI.barriera.spessore),
  }
  await page.addInitScript((spessori) => {
    const finestra = window as Finestra
    /** I giocatori sono immagini pronte: di ognuna si conservano i contorni, da spostare dove viene copiata. */
    type Immagine = Partial<Record<'barriera' | 'contornoBarriera', Punto[]>>
    const immagini = new WeakMap<object, Immagine>()
    const largo = (ctx: CanvasRenderingContext2D, spessore: number) => Math.abs(ctx.lineWidth - spessore) < 0.01
    finestra.fotogrammi = []
    finestra.fasce = []
    let tracciato: Punto[] = []
    let arco: (Punto & { raggio: number }) | null = null
    const c = CanvasRenderingContext2D.prototype
    const { createLinearGradient, beginPath, moveTo, lineTo, arc, stroke, translate } = c
    const fill = c.fill as (this: CanvasRenderingContext2D) => void
    let ultimaFascia: Fotogramma
    const ultimo = () => (finestra.fascia ? ultimaFascia : finestra.fotogrammi.at(-1)!)
    c.createLinearGradient = function (...a) {
      const esito = document.querySelector<HTMLElement>('#gioco')?.dataset.esito ?? ''
      const nuovo: Fotogramma = { t: performance.now(), esito, pallone: null, ombra: null, ombraPortiere: [], parata: false, rete: '', portiere: '', scia: 0, opacitaScia: 0, barriera: [], contornoBarriera: [], triangolo: null }
      if (finestra.fascia) {
        ultimaFascia = nuovo
        finestra.fasce.push(nuovo.t)
      } else finestra.fotogrammi.push(nuovo)
      return createLinearGradient.apply(this, a)
    }
    c.beginPath = function () {
      tracciato = []
      beginPath.call(this)
    }
    c.moveTo = function (x, y) {
      tracciato.push({ x, y })
      moveTo.call(this, x, y)
    }
    c.lineTo = function (x, y) {
      tracciato.push({ x, y })
      lineTo.call(this, x, y)
    }
    // Sposta l'origine solo il triangolo che segue il pallone fuori inquadratura
    c.translate = function (x, y) {
      ultimo().triangolo = { x, y }
      translate.call(this, x, y)
    }
    c.arc = function (...a) {
      arco = { x: a[0], y: a[1], raggio: a[2] }
      arc.apply(this, a)
    }
    const drawImage = c.drawImage as (this: CanvasRenderingContext2D, ...a: unknown[]) => void
    c.drawImage = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      const [sorgente, x, y] = a as [HTMLCanvasElement, number, number]
      const immagine = this.canvas.id === 'scena' && immagini.get(sorgente)
      if (immagine) {
        const { a: scala, e, f } = sorgente.getContext('2d')!.getTransform()
        const sposta = (q: Punto) => ({ x: q.x + (e + x) / scala, y: q.y + (f + y) / scala })
        for (const nome of ['barriera', 'contornoBarriera'] as const) ultimo()[nome].push(...(immagine[nome] ?? []).map(sposta))
      }
      drawImage.apply(this, a)
    } as typeof c.drawImage
    c.fill = function (this: CanvasRenderingContext2D) {
      const n = tracciato.length
      if (this.fillStyle === '#f4f6f8') ultimo().pallone = arco
      // L'ombra del portiere è più chiara di quella del pallone
      if (this.fillStyle === '#0b2a16' && this.globalAlpha < 0.45) ultimo().ombraPortiere = tracciato
      else if (this.fillStyle === '#0b2a16' && n > 0) {
        const media = (asse: 'x' | 'y') => tracciato.reduce((s, q) => s + q[asse], 0) / n
        ultimo().ombra = { x: media('x'), y: media('y') }
      }
      if (this.fillStyle === '#ffc53d') ultimo().portiere += JSON.stringify(tracciato)
      if (this.fillStyle === '#ffffff' && this.globalAlpha < 1) {
        ultimo().scia++
        ultimo().opacitaScia = Math.max(ultimo().opacitaScia, this.globalAlpha)
      }
      fill.call(this)
    } as typeof c.fill
    c.stroke = function (this: CanvasRenderingContext2D) {
      if (this.strokeStyle === '#afc1d4') {
        if (this.canvas.id === 'scena') ultimo().rete = JSON.stringify(tracciato)
        else finestra.reteARiposo = JSON.stringify(tracciato)
      }
      if (this.canvas.id === 'scena') {
        if (this.strokeStyle === '#ffffff' && largo(this, spessori.parata)) ultimo().parata = true
      } else {
        // Ogni preparazione traccia un bordo solo e sostituisce la precedente
        if (this.strokeStyle === '#f4f6f8' && largo(this, spessori.giocatore)) immagini.set(this.canvas, { barriera: tracciato })
        if (this.strokeStyle === '#ffc53d' && largo(this, spessori.barriera)) immagini.set(this.canvas, { contornoBarriera: tracciato })
      }
      ;(stroke as (this: CanvasRenderingContext2D) => void).call(this)
    } as typeof c.stroke
  }, spessori)
  await apriTiro(page, { seed, modalita })
  await page.clock.pauseAt(60_000)
  await expect.poll(() => page.evaluate(() => (window as Finestra).fotogrammi.length)).toBeGreaterThan(0)
}
