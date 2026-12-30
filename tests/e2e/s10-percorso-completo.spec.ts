import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaScenario } from '../../src/simulazione/scenario'
import { simulaTiro } from '../../src/simulazione/tiro'
import { apriTiro } from '../supporto/apertura'
import { dito } from '../supporto/gesti'
import { finoAllEsito, prossimoTiro } from '../supporto/serie'

const FORMATI = [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
]
const SEED = 42
const LATO_MINIMO = 44

/** Tutto ciò che non deve succedere durante il percorso: errori, risposte 4xx o 5xx, richieste ad altri host. */
function registraProblemi(page: Page, host: string): string[] {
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

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))

/** S9.4: nella fase indicata i comandi sono interi sullo schermo, abbastanza grandi, e la pagina non scorre. */
async function controllaComandi(page: Page, fase: string) {
  expect((await dati(page)).fase).toBe(fase)
  for (const id of ['#barra', '#pallone', '#tira']) {
    const comando = page.locator(id)
    await expect(comando, `${id} in ${fase}`).toBeVisible()
    await expect(comando, `${id} in ${fase}`).toBeInViewport({ ratio: 1 })
    const { width, height } = (await comando.boundingBox())!
    expect(Math.min(width, height), `${id} in ${fase}`).toBeGreaterThanOrEqual(LATO_MINIMO)
  }
  const eccesso = await page.evaluate(() => {
    const d = document.documentElement
    return [d.scrollWidth - d.clientWidth, d.scrollHeight - d.clientHeight]
  })
  expect(eccesso, `scorrimento in ${fase}`).toEqual([0, 0])
}

for (const { width, height } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    test('S10.1 S10.2 S10.3 S9.4 dal punto all\'esito e al tiro successivo, senza errori e con i comandi sempre a portata', async ({
      page,
      baseURL,
    }) => {
      const problemi = registraProblemi(page, new URL(baseURL!).host)
      await page.clock.install({ time: 0 })
      const risposta = await apriTiro(page, { seed: SEED })
      expect(risposta?.status()).toBe(200)
      // Il server locale non ha HTTPS: si controlla solo sul sito pubblicato
      if (process.env.E2E_BASE_URL) expect(new URL(page.url()).protocol).toBe('https:')
      await page.clock.pauseAt(60_000)
      await controllaComandi(page, 'mira')

      const r = (await page.locator('#pallone').boundingBox())!
      await page.touchscreen.tap(r.x + r.width * 0.7, r.y + r.height * 0.6)
      const { u, v } = await dati(page)
      expect([Number(u), Number(v)]).not.toEqual([0, 0])

      const t = (await page.locator('#tira').boundingBox())!
      const centro = { x: t.x + t.width / 2, y: t.y + t.height / 2 }
      const suTira = dito(page, undefined, '#tira')
      // Prima un tiro annullato, che non conta
      await suTira.appoggia(centro)
      await page.clock.runFor(60)
      await suTira.alza(centro)
      expect(await dati(page)).toMatchObject({ fase: 'mira', u, v })

      await suTira.appoggia(centro)
      await page.clock.runFor(600)
      await controllaComandi(page, 'carica')
      await suTira.alza(centro)
      await controllaComandi(page, 'volo')
      await finoAllEsito(page)
      const comando = { u: Number(u), v: Number(v), potenza: potenzaDopo(600) }
      const previsto = simulaTiro(creaScenario('rigori', mescola(SEED, 0)), comando)
      expect(await dati(page)).toMatchObject({ fase: 'esito', esito: previsto.esito })
      await controllaComandi(page, 'esito')

      await prossimoTiro(page)
      expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '2', esito: '', u: '0', v: '0' })
      await controllaComandi(page, 'mira')
      expect(problemi).toEqual([])
    })
  })
}
