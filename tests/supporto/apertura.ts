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
  return risposta
}
