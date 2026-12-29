import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaScenario } from '../../src/simulazione/scenario'
import { simulaTiro } from '../../src/simulazione/tiro'
import { dito } from '../supporto/gesti'

const SEED = 7
/** Quanto si aspetta dopo l'esito prima di "Riprova", in ms: da subito a movimento finito. */
const ATTESE = [0, 16, 50, 90, 150, 220, 350, 700, 1200, 1490]
const TIRI = [
  { u: 0.44, v: 0.2, ms: 1200 },
  { u: -0.565, v: -0.27, ms: 900 },
  { u: 0.575, v: -0.38, ms: 600 },
  { u: 0, v: -0.5, ms: 1200 },
]

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
const immagine = (page: Page) => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())

test('D15 "Riprova" per 10 tiri di seguito, in momenti diversi del movimento: la scena torna sempre quella iniziale', async ({ page }) => {
  // La serie non si può dividere: ogni tiro parte da ciò che ha lasciato il precedente
  test.setTimeout(60_000)
  await page.clock.install({ time: 0 })
  await page.goto(`./?seed=${SEED}`)
  await page.clock.pauseAt(60_000)
  // Finché la scena non è disegnata il canvas ha la misura predefinita, 300 px
  await expect.poll(() => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(720)
  const iniziale = await immagine(page)
  const esiti = new Set<string>()

  for (const [indice, attesa] of ATTESE.entries()) {
    const { u, v, ms } = TIRI[indice % TIRI.length]!
    const pallone = (await page.locator('#pallone').boundingBox())!
    const punto = { x: pallone.x + (pallone.width / 2) * (1 + u), y: pallone.y + (pallone.height / 2) * (1 - v) }
    await dito(page).appoggia(punto)
    await dito(page).alza(punto)
    const r = (await page.locator('#tira').boundingBox())!
    const centro = { x: r.x + r.width / 2, y: r.y + r.height / 2 }
    const tira = dito(page, undefined, '#tira')
    await tira.appoggia(centro)
    await page.clock.runFor(ms)
    await tira.alza(centro)
    const letti = await dati(page)
    const comando = { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(ms) }
    const previsto = simulaTiro(creaScenario('rigori', mescola(SEED, indice)), comando)

    // 21 ms: un passo più un fotogramma, il ritardo massimo dell'esito
    await page.clock.runFor(Math.ceil(previsto.tempo * 1000) + 21 + attesa)
    expect(await dati(page), `tiro ${indice}`).toMatchObject({ fase: 'esito', esito: previsto.esito })
    esiti.add(previsto.esito)
    await page.locator('#riprova').tap()
    expect(await dati(page)).toMatchObject({ fase: 'mira', esito: '' })
    expect((await immagine(page)) === iniziale, `scena dopo il tiro ${indice}`).toBe(true)
    // Oltre la protezione dal doppio tocco; nessun fotogramma del tiro precedente deve arrivare
    await page.clock.runFor(400)
    expect((await immagine(page)) === iniziale, `scena 400 ms dopo il tiro ${indice}`).toBe(true)
  }
  expect(esiti.size).toBeGreaterThanOrEqual(3)
})
