import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import type { Modalita } from '../../src/comune/tipi'
import { VERSIONE } from '../../src/comune/versione'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaScenario } from '../../src/simulazione/scenario'
import { simulaTiro } from '../../src/simulazione/tiro'
import { apriTiro } from '../supporto/apertura'
import { dito } from '../supporto/gesti'
import { calcia, dopoLEsito, DOPPIO_TOCCO, finoAllEsito, finoAllUltimoEsito, fotogrammiRadi } from '../supporto/serie'

const SEED = 42
const FORMATI = [
  { width: 320, height: 568, punizioni: 304, rigori: 432 },
  { width: 360, height: 640, punizioni: 376, rigori: 504 },
  { width: 390, height: 844, punizioni: 580, rigori: 708 },
]
const VUOTI = { modalita: '', tiro: '', gol: '', esito: '', uscita: '', potenza: '', u: '', v: '' }

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
const scelta = (page: Page, nome: 'Punizioni' | 'Rigori') => page.getByRole('button', { name: nome, exact: true })
const titolo = (page: Page) => page.getByRole('heading', { level: 1 })
const versione = (page: Page) => page.locator('#versione')
const conFocus = (page: Page) => page.evaluate(() => document.activeElement?.tagName)

/** Pagina appena aperta, con l'orologio fermo. */
async function apri(page: Page) {
  await page.clock.install({ time: 0 })
  await page.goto(`./?seed=${SEED}`)
  await page.clock.pauseAt(60_000)
  await controllaScelta(page)
}

async function controllaScelta(page: Page) {
  expect(await dati(page)).toEqual({ ...VUOTI, fase: 'scelta', seed: String(SEED) })
  await expect(titolo(page)).toHaveText(['Punizioni e rigori'])
  await expect(page.getByRole('button')).toHaveText([/^Punizioni/, /^Rigori/])
  // S11.1 S11.3
  expect(VERSIONE).toMatch(/^\d+\.\d+\.\d+$/)
  await expect(versione(page)).toBeVisible()
  expect(await versione(page).textContent()).toBe(`Versione ${VERSIONE}`)
}

/** Ingrandisce al 130% tutti i testi della scelta e dà i rapporti ottenuti. */
const ingrandisciTesti = (page: Page) =>
  page.locator('#scelta :is(h1, p, button, button *)').evaluateAll((elementi) => {
    const misura = (e: Element) => parseFloat(getComputedStyle(e).fontSize)
    // Prima si leggono tutte: ingrandito un pulsante, chi eredita cambierebbe
    const prima = elementi.map(misura)
    elementi.forEach((e, i) => ((e as HTMLElement).style.fontSize = `${prima[i]! * 1.3}px`))
    return elementi.map((e, i) => misura(e) / prima[i]!)
  })

/** S11.1: su una riga, tutta nella finestra, sotto "Rigori" e staccata dagli altri elementi; nulla scorre. */
async function controllaPostoVersione(page: Page, cime: { punizioni: number; rigori: number }) {
  const { width, height } = page.viewportSize()!
  const letto = await versione(page).evaluate((e) => {
    const lati = (r: DOMRect) => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom })
    const testo = document.createRange()
    testo.selectNodeContents(e)
    return {
      riquadro: lati(e.getBoundingClientRect()),
      righe: [...testo.getClientRects()].map(lati),
      altri: [...document.querySelectorAll('#scelta > :not(#versione)')].map((a) => ({
        id: a.id || a.tagName,
        ...lati(a.getBoundingClientRect()),
      })),
      // `#gioco` e la scelta nasconderebbero ciò che esce
      scorrimento: [document.documentElement, ...document.querySelectorAll('#gioco, #scelta')].map((a) => [
        a.scrollWidth - a.clientWidth,
        a.scrollHeight - a.clientHeight,
      ]),
    }
  })
  expect(letto.righe).toHaveLength(1)
  const riga = letto.righe[0]!
  expect(riga.left).toBeGreaterThanOrEqual(0)
  expect(riga.right).toBeLessThanOrEqual(width)
  expect((riga.left + riga.right) / 2).toBeCloseTo(width / 2, 0)
  expect(letto.riquadro.top).toBeCloseTo(height - 24, 1)
  expect(letto.riquadro.bottom).toBeCloseTo(height, 1)
  expect(letto.altri.length).toBe(5)
  for (const r of [riga, letto.riquadro]) {
    expect(r.bottom).toBeLessThanOrEqual(height)
    // Tutti gli altri elementi stanno sopra: nessuna sovrapposizione
    for (const altro of letto.altri) expect(r.top, altro.id).toBeGreaterThanOrEqual(altro.bottom)
  }
  for (const [nome, cima] of [['Punizioni', cime.punizioni], ['Rigori', cime.rigori]] as const) {
    const { y } = (await scelta(page, nome).boundingBox())!
    expect(Math.abs(y - cima), nome).toBeLessThanOrEqual(2)
  }
  expect(letto.scorrimento).toEqual([[0, 0], [0, 0], [0, 0]])
}

for (const { width, height, ...cime } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    test('S1.1 S9.4 design §8 la scelta è tutta visibile, senza scorrere, e non si può tirare', async ({ page }) => {
      await apri(page)
      expect(await conFocus(page), 'al caricamento il focus non si sposta').toBe('BODY')
      const domanda = page.getByText('Cosa vuoi calciare?', { exact: true })
      for (const elemento of [titolo(page), page.locator('#disegno-scelta'), domanda, scelta(page, 'Punizioni'), scelta(page, 'Rigori')]) {
        await expect(elemento).toBeInViewport({ ratio: 1 })
      }
      expect((await titolo(page).boundingBox())!.y).toBeCloseTo(32, 0)
      expect((await page.locator('#disegno-scelta').boundingBox())!.height).toBeLessThanOrEqual(200)
      expect(await scelta(page, 'Punizioni').boundingBox()).toEqual({ x: 16, y: cime.punizioni, width: width - 32, height: 112 })
      expect(await scelta(page, 'Rigori').boundingBox()).toEqual({ x: 16, y: cime.rigori, width: width - 32, height: 112 })
      await expect(scelta(page, 'Punizioni')).toHaveAccessibleDescription('Da 18 a 25 metri, con barriera e portiere')
      await expect(scelta(page, 'Rigori')).toHaveAccessibleDescription('Dal dischetto, contro il portiere')
      expect(
        await page.evaluate(() => {
          const d = document.documentElement
          return [d.scrollWidth - d.clientWidth, d.scrollHeight - d.clientHeight]
        }),
      ).toEqual([0, 0])

      await controllaPostoVersione(page, cime)
      await expect(versione(page)).toHaveCSS('font-size', '14px')
      await expect(versione(page)).toHaveCSS('color', 'rgb(127, 149, 171)')

      for (const comando of ['#tira', '#pallone', '#scena', '#barra', '#rigioca', '#cambia-modalita']) {
        await expect(page.locator(comando)).toBeHidden()
      }
      // Toccare altrove non sceglie nulla
      await page.touchscreen.tap(width / 2, 100)
      await page.clock.runFor(5000)
      await controllaScelta(page)
    })

    test('S11.1 design §8 un numero di versione lungo, con i testi al 130%, resta su una riga sotto "Rigori"', async ({ page }) => {
      await apri(page)
      await versione(page).evaluate((e) => (e.textContent = 'Versione 10.20.300'))
      await controllaPostoVersione(page, cime)
      for (const rapporto of await ingrandisciTesti(page)) expect(rapporto).toBeCloseTo(1.3, 3)
      await controllaPostoVersione(page, cime)
    })
  })
}

for (const [nome, modalita] of [['Punizioni', 'punizioni'], ['Rigori', 'rigori']] as const) {
  test(`S1.2 design §9 un tocco su "${nome}" apre il primo tiro e porta il focus al suo titolo`, async ({ page }) => {
    await apri(page)
    await scelta(page, nome).tap()
    expect(await dati(page)).toMatchObject({ fase: 'mira', modalita, seed: String(SEED), tiro: '1', gol: '0', u: '0', v: '0' })
    await expect(titolo(page)).toHaveText([nome])
    await expect(titolo(page)).toBeFocused()
    await expect(titolo(page)).toHaveCSS('outline-style', 'none')
    await expect(page.locator('#scelta')).toBeHidden()
    await expect(versione(page), 'S11.2').toBeHidden()
    await expect(page.getByRole('img', { name: modalita === 'punizioni' ? 'Porta con portiere e barriera' : 'Porta con portiere', exact: true })).toBeVisible()
    // Il primo tiro è quello del seed
    await page.clock.runFor(DOPPIO_TOCCO)
    await calcia(page, 360)
    await finoAllEsito(page)
    expect((await dati(page)).esito).toBe(previsto(modalita, 0, 360))
    await expect(versione(page), 'S11.2').toBeHidden()
  })
}

function previsto(modalita: Modalita, indice: number, ms: number) {
  return simulaTiro(creaScenario(modalita, mescola(SEED, indice)), { u: 0, v: 0, potenza: potenzaDopo(ms) }).esito
}

test('S11.1 design §9 un tocco sul numero di versione non cambia schermata e lascia il focus dov\'era', async ({ page }) => {
  await apri(page)
  // Anche a 1 px da "Rigori": i browser spostano sul comando più vicino un tocco che cade su un testo
  const tocca = async () => {
    for (const y of [1, 12, 23]) {
      for (const x of [60, 180, 300]) {
        await versione(page).tap({ position: { x, y } })
        await page.clock.runFor(DOPPIO_TOCCO)
        expect((await dati(page)).fase, `tocco in ${x}, ${y}`).toBe('scelta')
      }
    }
    await controllaScelta(page)
  }
  await tocca()
  expect(await conFocus(page)).toBe('BODY')
  await scelta(page, 'Punizioni').focus()
  await tocca()
  await expect(scelta(page, 'Punizioni')).toBeFocused()
})

test('S1.3 ricaricando durante una serie si torna alla scelta e la serie è persa', async ({ page }) => {
  await page.clock.install({ time: 0 })
  await apriTiro(page, { seed: SEED, modalita: 'punizioni' })
  await page.clock.pauseAt(60_000)
  await calcia(page, 360)
  await finoAllEsito(page)
  await dopoLEsito(page)
  expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '2' })
  await page.reload()
  await controllaScelta(page)
  expect(await conFocus(page)).toBe('BODY')
  await scelta(page, 'Rigori').tap()
  expect(await dati(page)).toMatchObject({ fase: 'mira', modalita: 'rigori', tiro: '1', gol: '0' })
})

test('S7.7 S1.2 "Cambia modalità" torna alla scelta; dito già appoggiato e tocchi a raffica non agiscono, il focus resta sul titolo', async ({ page }) => {
  await page.clock.install({ time: 0 })
  await apriTiro(page, { seed: SEED })
  await page.clock.pauseAt(60_000)
  await finoAllUltimoEsito(page)
  // Radi anche dopo la serie: qui contano i tocchi, non la fluidità, e WebKit in CI è lento
  await fotogrammiRadi(page)

  // Il dito era su "Tira" quando la serie è finita: alzandolo, il tocco cade su "Cambia modalità"
  const tira = (await page.locator('#tira').boundingBox())!
  const p = { x: tira.x + tira.width / 2, y: tira.y + tira.height - 30 }
  await dito(page, undefined, '#tira').appoggia(p)
  await dopoLEsito(page)
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id, p)).toBe('cambia-modalita')
  await dito(page, undefined, '#cambia-modalita').alza(p)
  await page.locator('#cambia-modalita').dispatchEvent('click')
  expect((await dati(page)).fase).toBe('fine')
  await expect(versione(page), 'S11.2').toBeHidden()
  await page.clock.runFor(DOPPIO_TOCCO)

  await page.touchscreen.tap(p.x, p.y)
  await controllaScelta(page)
  await expect(titolo(page)).toBeFocused()
  await expect(titolo(page)).toHaveCSS('outline-style', 'none')
  // Dal secondo al quinto tocco, sopra "Rigori"
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('button')?.id, p)).toBe('rigori')
  for (let tocco = 2; tocco <= 5; tocco++) {
    await page.clock.runFor(120)
    await page.touchscreen.tap(p.x, p.y)
    await controllaScelta(page)
    await expect(titolo(page), `tocco ${tocco}`).toBeFocused()
  }

  // Dopo la pausa un tocco vale, e la serie nuova non ripete i tiri della precedente
  await page.clock.runFor(DOPPIO_TOCCO)
  await scelta(page, 'Punizioni').tap()
  expect(await dati(page)).toMatchObject({ fase: 'mira', modalita: 'punizioni', tiro: '1', gol: '0' })
  await expect(titolo(page)).toHaveText(['Punizioni'])
  await expect(titolo(page)).toBeFocused()
  await page.clock.runFor(DOPPIO_TOCCO)
  await calcia(page, 600)
  await finoAllEsito(page)
  expect((await dati(page)).esito).toBe(previsto('punizioni', 5, 600))
})

for (const [nome, comando, y] of [
  ['Rigori', '#pallone', 530],
  ['Rigori', '#tira', 530],
  ['Punizioni', '#pallone', 470],
] as const) {
  test(`S1.2 doppio tocco su "${nome}" sopra ${comando}: si apre il tiro e il secondo tocco non fa nulla`, async ({ page }) => {
    await apri(page)
    const p = { x: comando === '#tira' ? 270 : 60, y }
    const sotto = () => page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('button, #pallone')?.id, p)
    expect(await sotto()).toBe(nome.toLowerCase())
    await page.touchscreen.tap(p.x, p.y)
    await page.clock.runFor(120)
    expect(await sotto()).toBe(comando.slice(1))
    const pronto = await dati(page)
    expect(pronto).toMatchObject({ fase: 'mira', tiro: '1', u: '0', v: '0', potenza: '0' })
    // Il secondo tocco dura abbastanza da tirare
    const d = dito(page, undefined, comando)
    await d.appoggia(p)
    await page.clock.runFor(250)
    expect(await dati(page)).toEqual(pronto)
    await d.alza(p)
    expect(await dati(page)).toEqual(pronto)
    await expect(page.locator('#effetto')).toHaveText('Tocca il pallone')
    await expect(page.locator('#tira')).toHaveText('TiraTieni premuto')
    // Un gesto dopo la pausa vale
    await page.clock.runFor(DOPPIO_TOCCO)
    await calcia(page, 360, { u: -0.4, v: 0.3 })
    expect(Number((await dati(page)).u)).toBeCloseTo(-0.4, 1)
  })
}

for (const [nome, sotto, x, y] of [
  ['Punizioni', '#pallone', 60, 470],
  ['Punizioni', '#scena', 180, 400],
  ['Rigori', '#pallone', 60, 530],
  ['Rigori', '#tira', 270, 530],
] as const) {
  test(`design §9 doppio tocco su "${nome}" sopra ${sotto}: il focus resta sul titolo del tiro`, async ({ page }) => {
    await apri(page)
    await page.touchscreen.tap(x, y)
    await expect(titolo(page)).toHaveText([nome])
    await expect(titolo(page)).toBeFocused()
    await page.clock.runFor(120)
    expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('button, #pallone, #scena')?.id, [x, y] as const)).toBe(sotto.slice(1))
    const pronto = await dati(page)
    // Un tocco vero: solo così il browser genera anche l'evento che sposta il focus
    await page.touchscreen.tap(x, y)
    await expect(titolo(page)).toBeFocused()
    expect(await dati(page)).toEqual(pronto)
  })
}

test.describe('320 × 568 con testi ingranditi', () => {
  test.use({ viewport: { width: 320, height: 568 }, screen: { width: 320, height: 568 } })

  test('S9.4 design §8 al 130% titolo e descrizione stanno nel proprio pulsante e tutto si vede senza scorrere', async ({ page }) => {
    await apri(page)
    const ingranditi = await ingrandisciTesti(page)
    expect(ingranditi.length).toBeGreaterThanOrEqual(8)
    for (const rapporto of ingranditi) expect(rapporto).toBeCloseTo(1.3, 3)

    for (const [nome, descrizione] of [
      ['Punizioni', 'Da 18 a 25 metri, con barriera e portiere'],
      ['Rigori', 'Dal dischetto, contro il portiere'],
    ] as const) {
      const pulsante = scelta(page, nome)
      const { dentro, righe } = await pulsante.evaluate((e, voluti) => {
        const s = getComputedStyle(e)
        const r = e.getBoundingClientRect()
        const dentro = {
          left: r.left + parseFloat(s.borderLeftWidth),
          right: r.right - parseFloat(s.borderRightWidth),
          top: r.top + parseFloat(s.borderTopWidth),
          bottom: r.bottom - parseFloat(s.borderBottomWidth),
        }
        const righe = voluti.map((testo) => {
          const elemento = [...e.children].find((figlio) => figlio.textContent === testo)!
          const intervallo = document.createRange()
          intervallo.selectNodeContents(elemento)
          return [...intervallo.getClientRects()].map(({ left, right, top, bottom }) => ({ left, right, top, bottom }))
        })
        return { dentro, righe }
      }, [nome, descrizione])
      expect(righe[0]!.length, nome).toBe(1)
      expect(righe[1]!.length, nome).toBeGreaterThanOrEqual(1)
      for (const riga of righe.flat()) {
        expect(riga.left, nome).toBeGreaterThanOrEqual(dentro.left)
        expect(riga.right, nome).toBeLessThanOrEqual(dentro.right)
        expect(riga.top, nome).toBeGreaterThanOrEqual(dentro.top)
        expect(riga.bottom, nome).toBeLessThanOrEqual(dentro.bottom)
      }
      await expect(pulsante).toBeInViewport({ ratio: 1 })
    }
    for (const elemento of [titolo(page), page.getByText('Cosa vuoi calciare?', { exact: true })]) {
      await expect(elemento).toBeInViewport({ ratio: 1 })
    }
    // Lo scorrimento della pagina non basta: `#gioco` e la scelta nasconderebbero ciò che esce
    expect(
      await page.evaluate(() =>
        [document.documentElement, ...document.querySelectorAll('#gioco, #scelta')].map((e) => [
          e.scrollWidth - e.clientWidth,
          e.scrollHeight - e.clientHeight,
        ]),
      ),
    ).toEqual([[0, 0], [0, 0], [0, 0]])
  })
})

test('S9.3 design §9 ruotando durante la scelta, sotto il velo le scelte non rispondono; al ritorno il focus è sul titolo', async ({ page }) => {
  await apri(page)
  await page.setViewportSize({ width: 640, height: 360 })
  const velo = page.locator('#ruota-telefono')
  await expect(velo.locator('h1')).toBeFocused()
  for (const id of ['#punizioni', '#rigori']) {
    const r = (await page.locator(id).boundingBox())!
    await page.touchscreen.tap(r.x + r.width / 2, Math.min(Math.max(r.y + r.height / 2, 1), 359))
    // Anche un'attivazione senza tocco, come da una tecnologia assistiva
    await page.locator(id).dispatchEvent('click')
  }
  for (const tasto of ['Tab', 'Enter', 'Space']) await page.keyboard.press(tasto)
  await page.clock.runFor(1000)
  expect(await dati(page)).toEqual({ ...VUOTI, fase: 'scelta', seed: String(SEED) })
  await expect(velo.locator('h1')).toBeVisible()

  await page.setViewportSize({ width: 360, height: 640 })
  await expect(velo).toBeHidden()
  await controllaScelta(page)
  await expect(titolo(page)).toBeFocused()
  await scelta(page, 'Punizioni').tap()
  expect((await dati(page)).fase).toBe('mira')
})

test('design §9 da tastiera le scelte hanno il contorno e si attivano', async ({ page }) => {
  await apri(page)
  await page.keyboard.press('Tab')
  // Su Mac, WebKit con Tab salta i pulsanti
  await scelta(page, 'Punizioni').focus()
  await expect(scelta(page, 'Punizioni')).toHaveCSS('outline', /3px/)
  await page.keyboard.press('Enter')
  expect(await dati(page)).toMatchObject({ fase: 'mira', modalita: 'punizioni' })
  await expect(titolo(page)).toBeFocused()
})
