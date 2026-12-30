import type { Page } from '@playwright/test'
import { scalda } from './apertura'
import { LINEARE, type Pixel } from './prato'

type FinestraPubblico = typeof window & {
  pubblico: { nascosto: boolean; strato: HTMLCanvasElement | null; alto: number; dietro: HTMLCanvasElement }
}
/** `fascia` è vera mentre il gioco ridisegna solo la fascia del pubblico, con ciò che le sta davanti. */
export type FinestraFascia = typeof window & { fascia: boolean }

/**
 * Riconosce il pubblico tra le immagini copiate sulla scena: è l'unica larga quanto lei che non arriva in fondo. Conserva
 * il suo strato e, se non è nascosto, la scena subito dopo la copia: cielo e pubblico, senza rete e figure davanti. Va
 * chiamata prima di aprire la pagina.
 */
export async function osservaPubblico(page: Page, { nascosto = false } = {}) {
  await page.addInitScript((nascosto) => {
    const dietro = document.createElement('canvas')
    const copia = dietro.getContext('2d', { willReadFrequently: true })!
    const osservato: FinestraPubblico['pubblico'] = { nascosto, strato: null, alto: 0, dietro }
    ;(window as FinestraPubblico).pubblico = osservato
    const c = CanvasRenderingContext2D.prototype
    const drawImage = c.drawImage as (this: CanvasRenderingContext2D, ...a: unknown[]) => void
    c.drawImage = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      const [sorgente, , alto] = a as [HTMLCanvasElement, number, number]
      const { id, width, height } = this.canvas
      if (id !== 'scena' || sorgente.width !== width || alto + sorgente.height >= height) return drawImage.apply(this, a)
      Object.assign(osservato, { strato: sorgente, alto })
      if (osservato.nascosto) return
      drawImage.apply(this, a)
      if (dietro.width !== width || dietro.height !== sorgente.height) Object.assign(dietro, { width, height: sorgente.height })
      drawImage.call(copia, this.canvas, 0, -alto)
    } as typeof c.drawImage
  }, nascosto)
}

/**
 * La scena senza pubblico, che si muove sempre: tutto il resto, porta e portiere davanti alla tribuna compresi, si può
 * ancora confrontare pixel per pixel. Che il pubblico non tocchi altro lo prova s15-pubblico. Va chiamata prima di aprire
 * la pagina.
 */
export async function senzaPubblico(page: Page) {
  await osservaPubblico(page, { nascosto: true })
  await scalda(page)
}

/** Toglie o rimette il pubblico: si vede dal disegno successivo, entro 100 ms. */
export const nascondiPubblico = (page: Page, nascosto: boolean) =>
  page.evaluate((nascosto) => void ((window as FinestraPubblico).pubblico.nascosto = nascosto), nascosto)

/** Lo strato del pubblico così com'è, da confrontare solo nello stesso motore e nella stessa corsa. */
export const immaginePubblico = (page: Page) => page.evaluate(() => (window as FinestraPubblico).pubblico.strato!.toDataURL())

/** Cielo e pubblico dell'ultimo disegno; `alto` è la loro prima riga nella scena, in pixel. */
export async function leggiPubblico(page: Page): Promise<{ pubblico: Pixel; alto: number }> {
  const { base64, alto, ...misure } = await page.evaluate(() => {
    const { dietro, alto } = (window as FinestraPubblico).pubblico
    const { data } = dietro.getContext('2d')!.getImageData(0, 0, dietro.width, dietro.height)
    let testo = ''
    for (let i = 0; i < data.length; i += 32_768) testo += String.fromCharCode(...data.subarray(i, i + 32_768))
    return { base64: btoa(testo), larghezza: dietro.width, altezza: dietro.height, alto }
  })
  return { pubblico: { dati: Buffer.from(base64, 'base64'), ...misure }, alto }
}

/**
 * Tiene aggiornata `window.fascia`: quel ridisegno comincia con un ritaglio senza regola e finisce quando il gioco lo
 * toglie. Va chiamata prima di aprire la pagina, anche più volte.
 */
export async function riconosciFascia(page: Page) {
  await page.addInitScript(() => {
    const finestra = window as FinestraFascia
    if (finestra.fascia !== undefined) return
    finestra.fascia = false
    let [livello, delRitaglio] = [0, 0]
    const c = CanvasRenderingContext2D.prototype
    const { save, restore } = c
    const clip = c.clip as (this: CanvasRenderingContext2D, ...a: unknown[]) => void
    c.save = function () {
      if (this.canvas.id === 'scena') livello++
      save.call(this)
    }
    c.restore = function () {
      if (this.canvas.id === 'scena' && livello-- === delRitaglio) finestra.fascia = false
      restore.call(this)
    }
    c.clip = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      if (this.canvas.id === 'scena' && a.length === 0) [finestra.fascia, delRitaglio] = [true, livello]
      clip.apply(this, a)
    } as typeof c.clip
  })
}

type Rettangolo = { x: number; y: number; w: number; h: number }
/** Il peggio visto in una serie di letture. Luminanze WCAG; `rete` è il contrasto delle sue linee con ciò che hanno dietro. */
export type MisurePubblico = {
  letture: number
  /** Riquadro di 8 × 8 px CSS più chiaro e punto più chiaro. */
  riquadro: number
  punto: number
  rete: number
  /** Riquadri di 40 × 40 px CSS nel tempo: variazione relativa e assoluta della luminanza media. */
  variazione: number
  salto: number
}
type FinestraMisure = FinestraPubblico & {
  leggiPubblico: () => void
  misurePubblico: () => MisurePubblico
  fotografa: () => void
  cambiati: () => { fuori: number; dentro: number }
}

/**
 * Misura il pubblico dentro la pagina, che è molto più veloce che portarne fuori i pixel. `cima` e `fine` sono le righe, in
 * px CSS, tra cui sta la tribuna con il parapetto; la densità è 2. Va chiamata dopo aver aperto la pagina con
 * `osservaPubblico`.
 */
export async function misuraPubblico(page: Page, { cima, fine }: { cima: number; fine: number }) {
  await page.evaluate(
    ({ cima, fine, lineare }) => {
      const finestra = window as FinestraMisure
      const { pubblico } = finestra
      const RETE = [175, 193, 212]
      const OPACITA_RETE = 0.6
      const luce = (r: number, g: number, b: number) => 0.2126 * lineare[r]! + 0.7152 * lineare[g]! + 0.0722 * lineare[b]!
      let minimi: Float64Array | null = null
      let massimi = new Float64Array()
      let peggio = { letture: 0, riquadro: 0, punto: 0, rete: Infinity }
      finestra.leggiPubblico = () => {
        const { dietro, alto } = pubblico
        const w = dietro.width
        // L'ultima riga si mescola con il prato
        const h = Math.min(dietro.height, Math.floor(fine * 2) - alto)
        const { data } = dietro.getContext('2d')!.getImageData(0, 0, w, h)
        // Somme dall'angolo in alto a sinistra: la media di un riquadro costa quattro letture
        const [sfondo, linee] = [new Float64Array((w + 1) * (h + 1)), new Float64Array((w + 1) * (h + 1))]
        const conRete = (canale: number, n: number) => Math.round(canale * (1 - OPACITA_RETE) + RETE[n]! * OPACITA_RETE)
        for (let j = 0; j < h; j++) {
          for (let i = 0; i < w; i++) {
            const k = 4 * (j * w + i)
            const [r, g, b] = [data[k]!, data[k + 1]!, data[k + 2]!]
            const l = luce(r, g, b)
            peggio.punto = Math.max(peggio.punto, l)
            const s = (j + 1) * (w + 1) + i + 1
            sfondo[s] = l + sfondo[s - 1]! + sfondo[s - w - 1]! - sfondo[s - w - 2]!
            linee[s] = luce(conRete(r, 0), conRete(g, 1), conRete(b, 2)) + linee[s - 1]! + linee[s - w - 1]! - linee[s - w - 2]!
          }
        }
        const media = (t: Float64Array, { x, y, w: rw, h: rh }: Rettangolo) =>
          (t[(y + rh) * (w + 1) + x + rw]! - t[y * (w + 1) + x + rw]! - t[(y + rh) * (w + 1) + x]! + t[y * (w + 1) + x]!) / (rw * rh)
        for (let y = 0; y + 16 <= h; y += 2) {
          for (let x = 0; x + 16 <= w; x += 2) {
            const r = { x, y, w: 16, h: 16 }
            const l = media(sfondo, r)
            peggio.riquadro = Math.max(peggio.riquadro, l)
            peggio.rete = Math.min(peggio.rete, (media(linee, r) + 0.05) / (l + 0.05))
          }
        }
        // Dove la tribuna che si vede è più bassa di 40 px il riquadro è alto quanto lei
        const inizio = Math.max(0, Math.round(cima * 2) - alto)
        const lato = Math.min(80, h - inizio)
        const medie: number[] = []
        for (let y = inizio; y + lato <= h; y += 4) for (let x = 0; x + 80 <= w; x += 8) medie.push(media(sfondo, { x, y, w: 80, h: lato }))
        minimi ??= Float64Array.from(medie)
        if (peggio.letture === 0) massimi = Float64Array.from(medie)
        medie.forEach((l, i) => {
          minimi![i] = Math.min(minimi![i]!, l)
          massimi[i] = Math.max(massimi[i]!, l)
        })
        peggio.letture++
      }
      finestra.misurePubblico = () => {
        const [a, b] = [[...minimi!], [...massimi]]
        const misure = { ...peggio, variazione: Math.max(...b.map((l, i) => (l - a[i]!) / l)), salto: Math.max(...b.map((l, i) => l - a[i]!)) }
        minimi = null
        peggio = { letture: 0, riquadro: 0, punto: 0, rete: Infinity }
        return misure
      }

      // Copie della scena: leggerla spesso farebbe scrivere un avviso in console
      const scena = document.querySelector<HTMLCanvasElement>('#scena')!
      const copia = Object.assign(document.createElement('canvas'), { width: scena.width, height: scena.height }).getContext('2d', { willReadFrequently: true })!
      const pixel = () => {
        copia.drawImage(scena, 0, 0)
        return copia.getImageData(0, 0, scena.width, scena.height).data
      }
      let prima = pixel()
      finestra.fotografa = () => void (prima = pixel())
      finestra.cambiati = () => {
        const dopo = pixel()
        const [da, a] = [pubblico.alto * scena.width, (pubblico.alto + pubblico.strato!.height) * scena.width]
        const conto = { fuori: 0, dentro: 0 }
        for (let i = 0; i < dopo.length / 4; i++) {
          if ([0, 1, 2].some((n) => dopo[4 * i + n] !== prima[4 * i + n])) conto[i >= da && i < a ? 'dentro' : 'fuori']++
        }
        return conto
      }
    },
    { cima, fine, lineare: LINEARE },
  )
  return {
    leggi: () => page.evaluate(() => (window as FinestraMisure).leggiPubblico()),
    /** Dall'ultima chiamata in poi. */
    misure: () => page.evaluate(() => (window as FinestraMisure).misurePubblico()),
    fotografa: () => page.evaluate(() => (window as FinestraMisure).fotografa()),
    /** Pixel della scena diversi dall'ultima fotografia, dentro e fuori dalle righe in cui il pubblico si muove. */
    cambiati: () => page.evaluate(() => (window as FinestraMisure).cambiati()),
  }
}

/** Conta i disegni della scena, interi e della sola fascia. Va chiamata prima di aprire la pagina. */
export async function contaDisegni(page: Page) {
  type Finestra = typeof window & { disegni: number }
  await page.addInitScript(() => {
    ;(window as Finestra).disegni = 0
    const { createLinearGradient } = CanvasRenderingContext2D.prototype
    // La sfumatura del cielo si crea una volta per disegno
    CanvasRenderingContext2D.prototype.createLinearGradient = function (...a) {
      if (this.canvas.id === 'scena') (window as Finestra).disegni++
      return createLinearGradient.apply(this, a)
    }
  })
  return () => page.evaluate(() => (window as Finestra).disegni)
}
