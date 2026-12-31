import { expect, type Page } from '@playwright/test'
import type { Modalita } from '../../src/comune/tipi'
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
    .filter(({ nome }) => nome === 'braccio' || nome === 'gambe' || nome === 'busto')
    .flatMap(({ contorno }) => contorno.map(({ x, y }) => p.proietta({ x, y, z: 0 })))
  if (visti.length === 0 || visti.length !== attesi.length) return Infinity
  return Math.max(...attesi.map((q, i) => Math.hypot(q.x - visti[i]!.x, q.y - visti[i]!.y)))
}

/** Orologio fermo e registrazione dei disegni sul canvas, riconosciuti dal colore. */
export async function apriRegistrando(page: Page, seed: number, modalita: Modalita = 'rigori') {
  await page.clock.install({ time: 0 })
  await riconosciFascia(page)
  await page.addInitScript(() => {
    const finestra = window as Finestra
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
      // 3 px oltre il bordo scuro da 1,5
      if (this.strokeStyle === '#ffffff' && this.lineWidth === 7.5) ultimo().parata = true
      // Il contorno chiaro da 2 px è solo dei giocatori
      if (this.strokeStyle === '#f4f6f8' && this.lineWidth === 2) ultimo().barriera.push(...tracciato)
      // 3 px oltre quel contorno; gli altri tratti di questo colore sono pali e traversa colpiti, più sottili
      if (this.strokeStyle === '#ffc53d' && this.lineWidth === 8) ultimo().contornoBarriera.push(...tracciato)
      ;(stroke as (this: CanvasRenderingContext2D) => void).call(this)
    } as typeof c.stroke
  })
  await apriTiro(page, { seed, modalita })
  await page.clock.pauseAt(60_000)
  await expect.poll(() => page.evaluate(() => (window as Finestra).fotogrammi.length)).toBeGreaterThan(0)
}
