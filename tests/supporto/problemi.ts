import type { Page } from '@playwright/test'

/**
 * Tutto ciò che non deve succedere durante il percorso: errori, risposte 4xx o 5xx, richieste ad altri host (S10.2,
 * S10.3). Va chiamata prima di aprire la pagina; l'elenco si riempie da solo.
 */
export function registraProblemi(page: Page, host: string): string[] {
  const problemi: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problemi.push(`console: ${m.text()}`)
  })
  page.on('pageerror', (e) => problemi.push(`eccezione: ${e.message}`))
  page.on('requestfailed', (r) => problemi.push(`fallita: ${r.url()}`))
  page.on('response', (r) => {
    if (r.status() >= 400) problemi.push(`${r.status()}: ${r.url()}`)
    // Il server locale a un file mancante risponde 200 con la pagina, non 404
    else if (r.request().resourceType() !== 'document' && r.headers()['content-type']?.includes('text/html')) {
      problemi.push(`file mancante: ${r.url()}`)
    }
  })
  page.on('request', (r) => {
    const url = new URL(r.url())
    if (url.protocol !== 'data:' && url.host !== host) problemi.push(`altro host: ${r.url()}`)
  })
  return problemi
}
