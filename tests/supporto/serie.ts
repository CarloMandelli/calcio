import { expect, test, type Page } from '@playwright/test'
import { dito } from './gesti'

/** Quanto resta l'esito prima che la serie prosegua, in ms (S7.6). */
export const ATTESA = 2000
/** Oltre questo tempo un tocco non è più il secondo di un doppio tocco, in ms. */
export const DOPPIO_TOCCO = 300

const fase = (page: Page) => page.locator('#gioco').getAttribute('data-fase')

/** Sceglie il punto, se indicato, e preme "Tira" per `ms`. Come tutto qui, vuole l'orologio fermo. */
export async function calcia(page: Page, ms: number, punto?: { u: number; v: number }) {
  if (punto) {
    const r = (await page.locator('#pallone').boundingBox())!
    const p = { x: r.x + (r.width / 2) * (1 + punto.u), y: r.y + (r.height / 2) * (1 - punto.v) }
    await dito(page).appoggia(p)
    await dito(page).alza(p)
  }
  const r = (await page.locator('#tira').boundingBox())!
  const centro = { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  const suTira = dito(page, undefined, '#tira')
  await suTira.appoggia(centro)
  await page.clock.runFor(ms)
  await suTira.alza(centro)
  expect(await fase(page)).toBe('volo')
}

/** Fa passare il volo. All'uscita l'esito è comparso da `passo` ms al massimo. */
export async function finoAllEsito(page: Page, passo = 100) {
  for (let ms = 0; ms < 6000 && (await fase(page)) === 'volo'; ms += passo) await page.clock.runFor(passo)
  expect(await fase(page)).toBe('esito')
}

/** Fa passare l'attesa dopo l'esito, fino al tiro successivo o alla fine della serie. */
export async function dopoLEsito(page: Page, passo = 100) {
  for (let ms = 0; ms < 2500 && (await fase(page)) === 'esito'; ms += passo) await page.clock.runFor(passo)
  expect(await fase(page)).not.toBe('esito')
}

/** Dall'esito a un nuovo tiro da calciare: si prepara da solo o, finita la serie, con "Rigioca". */
export async function prossimoTiro(page: Page) {
  await dopoLEsito(page)
  if ((await fase(page)) === 'fine') {
    await page.locator('#rigioca').tap()
    expect(await fase(page)).toBe('mira')
    await page.clock.runFor(DOPPIO_TOCCO)
  }
  expect(await fase(page)).toBe('mira')
}

/** Durata dei fotogrammi radi, in ms. */
export const FOTOGRAMMA_RADO = 50

/**
 * Dà un fotogramma ogni 50 ms invece di 16, finché non si chiama la funzione restituita. WebKit in CI disegna senza
 * scheda grafica: una serie intera a 60 fotogrammi al secondo vi dura 30 s. L'esito non dipende dal ritmo (S4.8) e i
 * tempi a 60 al secondo li provano s7-esito e s7-fine-tiro.
 */
export async function fotogrammiRadi(page: Page) {
  type Finestra = typeof window & { ripristina: () => void }
  await page.evaluate((ms) => {
    const { requestAnimationFrame, cancelAnimationFrame } = window
    const radi = new Set<number>()
    window.requestAnimationFrame = (f) => {
      const id = window.setTimeout(() => f(performance.now()), ms)
      radi.add(id)
      return id
    }
    // Il gioco può annullarne uno chiesto prima di questa sostituzione
    window.cancelAnimationFrame = (id) => (radi.has(id) ? window.clearTimeout(id) : cancelAnimationFrame(id))
    ;(window as Finestra).ripristina = () => Object.assign(window, { requestAnimationFrame, cancelAnimationFrame })
  }, FOTOGRAMMA_RADO)
  return () => page.evaluate(() => (window as Finestra).ripristina())
}

/**
 * Pagina in secondo piano, come la vede il gioco: avviso e nessun fotogramma, tranne quello già chiesto. La funzione
 * restituita la riporta in primo piano.
 */
export async function nascondi(page: Page) {
  type Finestra = typeof window & { mostra: () => void }
  await page.evaluate(() => {
    const { requestAnimationFrame, cancelAnimationFrame } = window
    const inAttesa = new Map<number, FrameRequestCallback>()
    let id = 0
    const cambia = (value: boolean) => {
      Object.defineProperty(document, 'hidden', { configurable: true, value })
      document.dispatchEvent(new Event('visibilitychange'))
    }
    window.requestAnimationFrame = (f) => (inAttesa.set(--id, f), id)
    window.cancelAnimationFrame = (n) => void (inAttesa.delete(n) || cancelAnimationFrame(n))
    ;(window as Finestra).mostra = () => {
      Object.assign(window, { requestAnimationFrame, cancelAnimationFrame })
      cambia(false)
      for (const f of inAttesa.values()) window.requestAnimationFrame(f)
    }
    cambia(true)
  })
  return () => page.evaluate(() => (window as Finestra).mostra())
}

/** Da un tiro pronto all'esito dell'ultimo della serie. */
export async function finoAllUltimoEsito(page: Page, ms = 360) {
  // Cinque tiri che non si possono dividere: la fine arriva solo dopo l'ultimo
  test.setTimeout(60_000)
  const ripristina = await fotogrammiRadi(page)
  for (;;) {
    await calcia(page, ms)
    await finoAllEsito(page, 20)
    if ((await page.locator('#gioco').getAttribute('data-tiro')) === '5') return ripristina()
    await dopoLEsito(page)
  }
}

export async function finoAllaFine(page: Page, ms = 360) {
  await finoAllUltimoEsito(page, ms)
  await dopoLEsito(page, 20)
  expect(await fase(page)).toBe('fine')
}

/** Un punto dello schermo che sta sia su "Rigioca" sia, nella schermata di tiro, sul comando indicato. */
export async function traRigiocaE(page: Page, comando: '#tira' | '#pallone') {
  const a = (await page.locator('#rigioca').boundingBox())!
  // Nella fine serie i comandi del tiro sono invisibili ma conservano le misure
  const b = await page.locator(comando).evaluate((e) => {
    const { left, top, width, height } = e.getBoundingClientRect()
    return { left, top, width, height }
  })
  const p = { x: b.left + b.width / 2, y: a.y + 10 }
  expect(p.x > a.x && p.x < a.x + a.width && p.y > b.top && p.y < b.top + b.height).toBe(true)
  return p
}
