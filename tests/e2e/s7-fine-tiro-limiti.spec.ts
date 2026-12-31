import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaScenario } from '../../src/simulazione/scenario'
import { simulaTiro } from '../../src/simulazione/tiro'
import { apriTiro } from '../supporto/apertura'
import { istanteEsito } from '../supporto/movimento'
import { senzaPubblico } from '../supporto/pubblico'
import { calcia, prossimoTiro } from '../supporto/serie'

/** Dieci tiri, una serie per test. Quando si toccano i comandi dopo l'esito, in ms: da subito a movimento finito. */
const SERIE = [
  { seed: 7, primo: 0, attese: [0, 16, 50, 90, 150] },
  { seed: 8, primo: 5, attese: [220, 350, 700, 1200, 1490] },
]
const TIRI = [
  { u: 0.44, v: 0.2, ms: 1200 },
  { u: -0.565, v: -0.27, ms: 900 },
  { u: 0.575, v: -0.38, ms: 600 },
  { u: 0, v: -0.5, ms: 1200 },
]

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
const immagine = (page: Page) => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())

for (const { seed, primo, attese } of SERIE) test(`S7.6 cinque tiri e "Rigioca", seed ${seed}, toccando i comandi durante il movimento: la scena torna sempre quella iniziale`, async ({ page }) => {
  test.setTimeout(60_000)
  await senzaPubblico(page)
  await page.clock.install({ time: 0 })
  await apriTiro(page, { seed })
  await page.clock.pauseAt(60_000)
  // Finché la scena non è disegnata il canvas ha la misura predefinita, 300 px
  await expect.poll(() => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(720)
  const iniziale = await immagine(page)
  const esiti = new Set<string>()

  for (const [indice, attesa] of attese.entries()) {
    const { u, v, ms } = TIRI[(primo + indice) % TIRI.length]!
    await calcia(page, ms, { u, v })
    const letti = await dati(page)
    const comando = { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(ms) }
    const scenario = creaScenario('rigori', mescola(seed, indice))
    const previsto = simulaTiro(scenario, comando)

    // 21 ms: un passo più un fotogramma, il ritardo massimo dell'esito
    await page.clock.runFor(Math.ceil(istanteEsito(scenario, comando) * 1000) + 21 + attesa)
    expect(await dati(page), `tiro ${indice}`).toMatchObject({ fase: 'esito', esito: previsto.esito })
    esiti.add(previsto.esito)
    for (const comando of ['#azione', '#pallone']) {
      const r = (await page.locator(comando).boundingBox())!
      await page.touchscreen.tap(r.x + r.width / 3, r.y + r.height / 3)
    }
    expect((await dati(page)).fase).toBe('esito')
    await prossimoTiro(page)
    expect(await dati(page)).toMatchObject({ fase: 'mira', esito: '', u: '0', v: '0', tiro: String(((indice + 1) % 5) + 1) })
    expect((await immagine(page)) === iniziale, `scena dopo il tiro ${indice}`).toBe(true)
    // Nessun fotogramma del tiro precedente deve arrivare
    await page.clock.runFor(400)
    expect((await immagine(page)) === iniziale, `scena 400 ms dopo il tiro ${indice}`).toBe(true)
  }
  expect(esiti.size).toBeGreaterThanOrEqual(3)
})
