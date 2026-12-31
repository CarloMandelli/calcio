import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaScenario } from '../../src/simulazione/scenario'
import { simulaTiro } from '../../src/simulazione/tiro'
import { apriTiro } from '../supporto/apertura'
import { dito, type PuntoSchermo } from '../supporto/gesti'
import { senzaPubblico } from '../supporto/pubblico'
import { dopoLEsito, finoAllEsito } from '../supporto/serie'

const SEED = 42
const VERTICALE = { width: 360, height: 640 }
const ORIZZONTALE = { width: 640, height: 360 }
const TESTO = "Si gioca in verticale. La partita resta com'è."

const velo = (page: Page) => page.locator('#ruota-telefono')
const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
const immagine = (page: Page) => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())

async function apri(page: Page) {
  await page.clock.install({ time: 0 })
  await apriTiro(page, { seed: SEED })
  await page.clock.pauseAt(60_000)
  await scenaLarga(page, VERTICALE.width)
}

/** La scena è stata ridisegnata alla larghezza indicata. */
const scenaLarga = (page: Page, larghezza: number) =>
  expect.poll(() => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(larghezza * 2)

async function ruota(page: Page, misura: { width: number; height: number }) {
  await page.setViewportSize(misura)
  await scenaLarga(page, misura.width)
  await expect(velo(page)).toBeVisible({ visible: misura.width > misura.height })
}

async function punto(page: Page, selettore: string, u = 0, v = 0): Promise<PuntoSchermo> {
  const r = (await page.locator(selettore).boundingBox())!
  return { x: r.x + (r.width / 2) * (1 + u), y: r.y + (r.height / 2) * (1 - v) }
}

/** Tocchi e tasti veri: gli eventi inviati a mano salterebbero la protezione del velo. */
async function provaComandi(page: Page) {
  for (const p of [await punto(page, '#azione'), await punto(page, '#pallone', -0.4, 0.3)]) {
    await page.touchscreen.tap(p.x, p.y)
    await page.mouse.move(p.x, p.y)
    await page.mouse.down()
    await page.clock.runFor(600)
    await page.mouse.up()
  }
  for (const tasto of ['Tab', 'Enter', 'Space']) await page.keyboard.press(tasto)
  // Tastiera e tecnologie assistive: nemmeno portandoci il focus un comando coperto lo riceve
  const conFocus = await page.locator('#gioco').evaluate((gioco) =>
    [...gioco.querySelectorAll('button')].filter((b) => {
      b.focus()
      return gioco.contains(document.activeElement)
    }).map((b) => b.id),
  )
  expect(conFocus).toEqual([])
}

test('S9.3 in orizzontale nessun comando risponde; in verticale punto, seed e scena sono quelli di prima', async ({ page }) => {
  await apri(page)
  const scena = await immagine(page)
  // Il dito trascina ancora il punto mentre il telefono ruota
  await dito(page).appoggia(await punto(page, '#pallone'))
  await dito(page).sposta(await punto(page, '#pallone', 0.3, -0.4))
  await expect(page.locator('#copia-pallone')).toBeVisible()
  const prima = await dati(page)
  expect(Number(prima.u)).toBeCloseTo(0.3, 1)

  await ruota(page, ORIZZONTALE)
  await expect(page.locator('#copia-pallone')).toBeHidden()
  await expect(velo(page).locator('h1')).toBeFocused()
  await expect(velo(page).locator('h1')).toHaveCSS('outline-style', 'none')
  await dito(page).sposta({ x: 40, y: 200 })
  await provaComandi(page)
  expect(await dati(page)).toEqual(prima)

  await ruota(page, VERTICALE)
  await dito(page).sposta(await punto(page, '#pallone', -0.5, 0.5))
  expect(await dati(page)).toEqual(prima)
  await expect(page.locator('#copia-pallone')).toBeHidden()
  expect((await immagine(page)) === scena, 'stessa scena').toBe(true)
  // I comandi rispondono di nuovo
  await page.touchscreen.tap(...(Object.values(await punto(page, '#pallone', -0.4, 0.3)) as [number, number]))
  expect(Number((await dati(page)).u)).toBeCloseTo(-0.4, 1)
})

test('S9.3 ruotando durante la carica il tiro è annullato e non conta', async ({ page }) => {
  await apri(page)
  const prima = await dati(page)
  const p = await punto(page, '#tira')
  const d = dito(page, undefined, '#tira')
  await d.appoggia(p)
  await page.clock.runFor(600)
  expect((await dati(page)).fase).toBe('carica')

  await ruota(page, ORIZZONTALE)
  expect(await dati(page)).toEqual(prima)
  await ruota(page, VERTICALE)
  // Il dito era rimasto appoggiato
  await d.alza(p)
  expect(await dati(page)).toEqual(prima)
  await expect(page.locator('#tira')).toHaveText('TiraTieni premuto')

  // Il tiro successivo è ancora il primo, con lo stesso seed
  await d.appoggia(p)
  await page.clock.runFor(600)
  await d.alza(p)
  await finoAllEsito(page)
  const previsto = simulaTiro(creaScenario('rigori', mescola(SEED, 0)), { u: 0, v: 0, potenza: potenzaDopo(600) })
  expect(await dati(page)).toMatchObject({ fase: 'esito', esito: previsto.esito, tiro: '1' })
})

test('S9.3 ruotando durante il volo il tiro prosegue e finisce come senza rotazione', async ({ page }) => {
  await senzaPubblico(page)
  const tira = async () => {
    const p = await punto(page, '#tira')
    await dito(page, undefined, '#tira').appoggia(p)
    await page.clock.runFor(600)
    await dito(page, undefined, '#tira').alza(p)
    await page.clock.runFor(200)
    expect((await dati(page)).fase).toBe('volo')
  }
  await apri(page)
  await tira()
  await finoAllEsito(page, 20)
  // Scena ferma, poco prima che si prepari il tiro successivo
  await page.clock.runFor(1950)
  const atteso = { dati: await dati(page), scena: await immagine(page) }
  expect(atteso.dati.fase).toBe('esito')

  await apriTiro(page, { seed: SEED })
  await scenaLarga(page, VERTICALE.width)
  await tira()
  await ruota(page, ORIZZONTALE)
  await page.clock.runFor(8000)
  expect(await dati(page)).toEqual(atteso.dati)
  // Sotto il velo l'esito resta: l'attesa riparte quando si torna a vederlo
  await provaComandi(page)
  expect(await dati(page)).toEqual(atteso.dati)
  await ruota(page, VERTICALE)
  expect(await dati(page)).toEqual(atteso.dati)
  // Anche il movimento dopo l'esito si è fermato con l'attesa (S16.22): a parità di tempo visibile la scena è la stessa
  expect((await immagine(page)) === atteso.scena, 'sotto il velo il portiere non si è mosso').toBe(false)
  await page.clock.runFor(1900)
  expect((await dati(page)).fase).toBe('esito')
  expect((await immagine(page)) === atteso.scena, 'stessa scena').toBe(true)
  await dopoLEsito(page)
  expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '2', gol: atteso.dati.gol })
})

test.describe('aperto in orizzontale', () => {
  const schermo = { width: 568, height: 320 }
  test.use({ viewport: schermo, screen: schermo })

  test('S9.1 S9.3 a 568 × 320 l\'invito a ruotare si legge per intero e copre la scelta, che torna in verticale', async ({ page, browserName }) => {
    // Non apriTiro: in orizzontale la scelta non risponde
    await page.goto(`./?seed=${SEED}`)
    await expect(page.locator('#gioco')).toHaveAttribute('data-fase', 'scelta')
    const titolo = velo(page).getByRole('heading', { level: 1, name: 'Ruota il telefono', exact: true })
    const testo = velo(page).getByText(TESTO, { exact: true })
    for (const elemento of [velo(page).locator('svg'), titolo, testo]) {
      await expect(elemento).toBeInViewport({ ratio: 1 })
    }
    await expect(page.getByText('Apri il gioco dal telefono')).toHaveCount(0)
    await expect(titolo).toHaveCSS('font-size', '28px')
    await expect(testo).toHaveCSS('font-size', '18px')
    // Contro l'ingrandimento dei testi di Safari su iPhone. Il WebKit di Playwright non conosce la proprietà
    if (browserName === 'chromium') await expect(page.locator('html')).toHaveCSS('text-size-adjust', '100%')
    await expect(velo(page)).toHaveCSS('background-color', 'rgb(14, 27, 42)')
    expect(await velo(page).boundingBox()).toEqual({ x: 0, y: 0, ...schermo })

    // Non `ruota`, che aspetta la scena: nella scelta non si disegna
    await page.setViewportSize({ width: 320, height: 568 })
    await expect(velo(page)).toBeHidden()
    await expect(page.locator('#gioco')).toHaveAttribute('data-fase', 'scelta')
    await expect(page.getByRole('heading', { level: 1, name: 'Punizioni e rigori', exact: true })).toBeFocused()
    for (const scelta of ['Punizioni', 'Rigori']) {
      await expect(page.getByRole('button', { name: scelta, exact: true })).toBeInViewport({ ratio: 1 })
    }
    await page.locator('#rigori').tap()
    await expect(page.locator('#gioco')).toHaveAttribute('data-fase', 'mira')
    await expect(page.locator('#tira')).toBeInViewport({ ratio: 1 })
  })
})
