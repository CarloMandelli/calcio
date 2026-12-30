import { expect, type Page } from '@playwright/test'
import type { Modalita } from '../../src/comune/tipi'

/**
 * Apre la pagina, sceglie la modalità e arriva al primo tiro. Richiede il telefono in verticale. Tutti i test del gioco passano da qui: se cambia il modo di cominciare, cambia
 * solo questa funzione. L'orologio simulato, se serve, si installa prima. Dà la risposta del server.
 */
export async function apriTiro(
  page: Page,
  { seed, modalita = 'rigori' }: { seed?: number | string; modalita?: Modalita } = {},
) {
  const risposta = await page.goto(seed === undefined ? './' : `./?seed=${seed}`)
  const gioco = page.locator('#gioco')
  await expect(gioco).toHaveAttribute('data-fase', 'scelta')
  // Senza puntatore: un tocco vero attiverebbe la protezione dai doppi tocchi
  await page.locator(`#${modalita}`).dispatchEvent('click')
  await expect(gioco).toHaveAttribute('data-fase', 'mira')
  await expect(gioco).toHaveAttribute('data-modalita', modalita)
  // Il gioco disegna subito e di nuovo quando il browser dà le misure alla scena: si aspetta il secondo disegno
  await page.locator('#scena').evaluate((e) => new Promise<void>((fatto) => new ResizeObserver(() => fatto()).observe(e)))
  return risposta
}

/**
 * Da chiamare prima di confrontare la scena pixel per pixel. In WebKit su macOS, che disegna con la scheda grafica, le
 * prime immagini del processo possono arrotondare la sfumatura del cielo di 1 livello su 255: si apre la pagina finché
 * due aperture di seguito sono identiche. Altrove non serve e non fa nulla.
 */
export async function scalda(page: Page) {
  if (process.platform !== 'darwin' || page.context().browser()?.browserType().name() !== 'webkit') return
  let prima = ''
  for (let i = 0; i < 6; i++) {
    await apriTiro(page, { seed: 42 })
    const immagine = await page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())
    if (immagine === prima) return
    prima = immagine
  }
}
