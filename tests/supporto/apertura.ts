import { expect, type Page } from '@playwright/test'
import type { ModalitaGiocabile } from '../../src/comune/tipi'

/**
 * Apre la pagina e arriva al primo tiro. Tutti i test del gioco passano da qui: se cambia il modo di cominciare, cambia
 * solo questa funzione. L'orologio simulato, se serve, si installa prima. Dà la risposta del server.
 */
export async function apriTiro(
  page: Page,
  { seed, modalita = 'rigori' }: { seed?: number | string; modalita?: ModalitaGiocabile } = {},
) {
  const risposta = await page.goto(seed === undefined ? './' : `./?seed=${seed}`)
  const gioco = page.locator('#gioco')
  await expect(gioco).toHaveAttribute('data-fase', 'mira')
  await expect(gioco).toHaveAttribute('data-modalita', modalita)
  return risposta
}
