import { expect, test, type Page } from '@playwright/test'
import { apriTiro } from '../supporto/apertura'
import { dito } from '../supporto/gesti'
import { calcia, dopoLEsito, DOPPIO_TOCCO, finoAllaFine, finoAllEsito, finoAllUltimoEsito, nascondi } from '../supporto/serie'

const SEED = 42
const BIANCO = 'rgb(255, 255, 255)'

/** Orologio fermo: il tempo del gioco passa solo con `runFor`. */
async function apri(page: Page) {
  await page.clock.install({ time: 0 })
  await apriTiro(page, { seed: SEED })
  await page.clock.pauseAt(60_000)
}

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
const titoloTiro = (page: Page) => page.locator('#gioco > h1')

async function centro(page: Page, selettore: string) {
  const r = (await page.locator(selettore).boundingBox())!
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
}

/** Da qui in poi annota ogni spostamento del focus e ogni riempimento del riquadro dell'esito. */
async function registra(page: Page) {
  await page.evaluate(() => {
    const visti = { focus: [] as string[], esiti: [] as string[] }
    Object.assign(window, { visti })
    for (const tipo of ['focusin', 'focusout']) {
      document.addEventListener(tipo, (e) => {
        const { id, textContent } = e.target as HTMLElement
        visti.focus.push(`${tipo} ${id || textContent}`)
      })
    }
    const esito = document.querySelector('#esito')!
    new MutationObserver(() => {
      if (esito.textContent!.trim()) visti.esiti.push(esito.querySelector('.titolo')!.textContent!)
    }).observe(esito, { childList: true, subtree: true, characterData: true })
  })
}
const visti = (page: Page) =>
  page.evaluate(() => (window as unknown as { visti: { focus: string[]; esiti: string[] } }).visti)

async function ruota(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height })
  await expect(page.locator('#ruota-telefono')).toBeVisible({ visible: width > height })
}

const scorrimento = (page: Page) => page.evaluate(() => [scrollX, scrollY])

for (const [dove, selettore] of [['su "Tira"', '#tira'], ['altrove', '#gioco > h1']] as const) {
  test(`design §9 S3.4 S7.6 con il focus ${dove}, tiro, esito e tiro successivo non lo spostano`, async ({ page }) => {
    await apri(page)
    const conFocus = page.locator(selettore)
    const tira = page.locator('#tira')
    await conFocus.focus()
    await registra(page)
    const rettangolo = await tira.boundingBox()
    const controlla = async (fase: string, disattivato: boolean) => {
      expect((await dati(page)).fase).toBe(fase)
      await expect(conFocus).toBeFocused()
      expect(await tira.getAttribute('aria-disabled'), fase).toBe(disattivato ? 'true' : null)
      expect(await tira.getAttribute('disabled'), fase).toBeNull()
      expect(await tira.boundingBox(), fase).toEqual(rettangolo)
      await expect(tira.locator('.faccia')).toHaveCSS('background-color', disattivato ? 'rgb(27, 46, 66)' : 'rgb(255, 197, 61)')
    }
    await controlla('mira', false)
    const p = await centro(page, '#tira')
    await dito(page, undefined, '#tira').appoggia(p)
    expect(await tira.getAttribute('aria-disabled')).toBeNull()
    await dito(page, undefined, '#tira').alza(p)
    await calcia(page, 360)
    await controlla('volo', true)
    await finoAllEsito(page)
    await controlla('esito', true)
    await dopoLEsito(page)
    await controlla('mira', false)
    expect((await dati(page)).tiro).toBe('2')
    const { focus, esiti } = await visti(page)
    expect(focus).toEqual([])
    expect(esiti).toHaveLength(1)
  })
}

test('S3.4 S7.6 dito e tasti su "Tira" in volo o a esito mostrato non fanno nulla, nemmeno al tiro successivo', async ({ page }) => {
  await apri(page)
  const p = await centro(page, '#tira')
  const d = dito(page, undefined, '#tira')
  const premiTasti = async () => {
    for (const tasto of ['Enter', 'Space']) await page.keyboard.press(tasto)
  }
  await page.locator('#tira').focus()
  await calcia(page, 360)
  const inVolo = await dati(page)

  // In volo: tocco breve, tasti, poi un dito che resta giù fino al tiro successivo
  await page.touchscreen.tap(p.x, p.y)
  await expect(page.locator('#tira')).toBeFocused()
  await premiTasti()
  expect(await dati(page)).toEqual(inVolo)
  await d.appoggia(p)
  await page.keyboard.down('Space')
  await finoAllEsito(page)
  const esito = await dati(page)
  expect(esito.potenza).toBe(inVolo.potenza)
  await dopoLEsito(page)
  const pronto = { fase: 'mira', tiro: '2', potenza: '0', u: '0', v: '0', esito: '' }
  expect(await dati(page)).toMatchObject(pronto)
  await page.clock.runFor(600)
  await d.sposta({ x: p.x + 3, y: p.y })
  expect(await dati(page)).toMatchObject(pronto)
  await d.alza(p)
  await page.keyboard.up('Space')
  expect(await dati(page)).toMatchObject(pronto)
  await expect(page.locator('#tira')).toHaveText('TiraTieni premuto')

  // A esito mostrato: tocco breve, tasti, poi un dito alzato al tiro successivo
  await calcia(page, 360)
  await finoAllEsito(page)
  const secondo = await dati(page)
  await page.touchscreen.tap(p.x, p.y)
  await expect(page.locator('#tira')).toBeFocused()
  await premiTasti()
  await d.appoggia(p)
  await page.clock.runFor(600)
  expect(await dati(page)).toEqual(secondo)
  await dopoLEsito(page)
  await page.clock.runFor(600)
  await d.alza(p)
  expect(await dati(page)).toMatchObject({ ...pronto, tiro: '3' })
  // Un tocco nuovo risponde subito
  await calcia(page, 600)
  expect((await dati(page)).potenza).toBe('50')
})

for (const comando of ['#tira', '#pallone'] as const) {
  test(`S3.4 S7.6 tocchi a raffica su ${comando} in volo e a esito mostrato non bloccano il primo del tiro successivo`, async ({ page }) => {
    await apri(page)
    const p = await centro(page, comando)
    await calcia(page, 360)
    // Sempre meno di 300 ms tra un tocco e l'altro, fino al nuovo tiro
    const fasi = new Set<string | undefined>()
    for (let i = 0; i < 80; i++) {
      const { fase } = await dati(page)
      if (fase === 'mira') break
      fasi.add(fase)
      await page.touchscreen.tap(p.x, p.y)
      await page.clock.runFor(100)
    }
    expect([...fasi]).toEqual(['volo', 'esito'])
    expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '2', u: '0', v: '0', potenza: '0' })
    if (comando === '#pallone') {
      await page.touchscreen.tap(p.x + 30, p.y)
      expect(Number((await dati(page)).u)).toBeGreaterThan(0.2)
    } else {
      await calcia(page, 600)
      expect((await dati(page)).potenza).toBe('50')
    }
  })
}

for (const [dove, selettore] of [['su "Tira"', '#tira'], ['sul titolo', '#gioco > h1']] as const) {
  test(`design §9 con il focus ${dove}, un tocco su pallone, scena o sfondo lo lascia lì`, async ({ page }) => {
    await apri(page)
    const conFocus = page.locator(selettore)
    await conFocus.focus()
    await registra(page)
    const sfondo = { x: 180, y: 634 }
    expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id, sfondo)).toBe('pannello')
    const pallone = await centro(page, '#pallone')
    for (const [nome, p] of Object.entries({
      pallone: { x: pallone.x + 30, y: pallone.y },
      scena: await centro(page, '#scena'),
      barra: await centro(page, '#barra'),
      sfondo,
    })) {
      await page.touchscreen.tap(p.x, p.y)
      await expect(conFocus, nome).toBeFocused()
      await page.clock.runFor(DOPPIO_TOCCO)
    }
    expect((await visti(page)).focus).toEqual([])
    // Il pallone risponde come prima
    expect(Number((await dati(page)).u)).toBeGreaterThan(0.2)
  })
}

test('design §9 un tocco sul velo di rotazione lascia il focus sul suo titolo', async ({ page }) => {
  await apri(page)
  await ruota(page, 640, 360)
  const titolo = page.locator('#ruota-telefono h1')
  await expect(titolo).toBeFocused()
  await registra(page)
  // Sfondo, titolo e disegno
  for (const p of [{ x: 40, y: 40 }, await centro(page, '#ruota-telefono h1'), await centro(page, '#ruota-telefono svg')]) {
    await page.touchscreen.tap(p.x, p.y)
    await expect(titolo).toBeFocused()
  }
  expect((await visti(page)).focus).toEqual([])
})

test('design §9 fine serie e "Rigioca" portano il focus al titolo; ogni esito è annunciato una volta sola', async ({ page }) => {
  await apri(page)
  await page.locator('#tira').focus()
  await registra(page)
  await finoAllaFine(page)
  const titolo = page.getByRole('heading', { level: 1, name: 'Serie finita', exact: true })
  await expect(titolo).toBeFocused()
  await expect(titolo).toHaveAccessibleDescription(`${(await dati(page)).gol} su 5`)
  await expect(titolo).toHaveCSS('outline-style', 'none')
  expect(await visti(page)).toMatchObject({ focus: ['focusout tira', 'focusin Serie finita'] })
  expect((await visti(page)).esiti).toHaveLength(5)
  expect(await scorrimento(page)).toEqual([0, 0])
  // Una sola regione annunciata, che non può ricevere il focus
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('[aria-live], [role="status"], [role="alert"], [role="log"], [role="timer"], output')].map((e) => e.id),
    ),
  ).toEqual(['esito'])
  expect(await page.locator('#esito').getAttribute('tabindex')).toBeNull()

  await page.locator('#rigioca').tap()
  await expect(titoloTiro(page)).toBeFocused()
  await expect(titoloTiro(page)).toHaveText('Rigori')
  await expect(titoloTiro(page)).toHaveCSS('outline-style', 'none')
  expect(await scorrimento(page)).toEqual([0, 0])
  await page.clock.runFor(1000)
  expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '1', gol: '0', potenza: '0' })
})

test('S9.3 con il velo aperto il focus resta sul suo titolo anche se il tiro finisce; poi va al titolo del tiro', async ({ page }) => {
  await apri(page)
  await page.locator('#tira').focus()
  await calcia(page, 360)
  await ruota(page, 640, 360)
  const velo = page.locator('#ruota-telefono h1')
  await expect(velo).toBeFocused()
  await registra(page)
  await finoAllEsito(page)
  await page.clock.runFor(5000)
  await expect(velo).toBeFocused()
  expect((await visti(page)).focus).toEqual([])
  expect((await dati(page)).fase).toBe('esito')
  await ruota(page, 360, 640)
  await expect(titoloTiro(page)).toBeFocused()
  expect(await scorrimento(page)).toEqual([0, 0])
  await dopoLEsito(page)
  await expect(titoloTiro(page)).toBeFocused()
})

test('design §9 il contorno del focus c\'è solo con la tastiera, anche su "Tira" disattivato', async ({ page, browserName }) => {
  await apri(page)
  const faccia = page.locator('#tira .faccia')
  const contorno = async (selettore: string, visibile: boolean) => {
    const e = page.locator(selettore)
    await expect(e).toHaveCSS('outline-style', visibile ? 'solid' : 'none')
    if (!visibile) return
    await expect(e).toHaveCSS('outline-color', BIANCO)
    await expect(e).toHaveCSS('outline-width', '3px')
    await expect(e).toHaveCSS('outline-offset', '3px')
  }
  await page.locator('#tira').tap()
  await contorno('#tira .faccia', false)
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())

  await titoloTiro(page).focus()
  await page.keyboard.press('Tab')
  // Su Mac, WebKit con Tab salta i pulsanti
  if (browserName === 'webkit') await page.locator('#tira').focus()
  await expect(page.locator('#tira')).toBeFocused()
  await contorno('#tira .faccia', true)
  await calcia(page, 360)
  await expect(faccia).toHaveCSS('background-color', 'rgb(27, 46, 66)')
  await contorno('#tira .faccia', true)
  await finoAllEsito(page)
  await contorno('#tira .faccia', true)
})

test('S7.6 D25 la pagina nascosta più volte non accorcia l\'attesa', async ({ page }) => {
  await apri(page)
  await calcia(page, 360)
  await finoAllEsito(page, 20)
  await page.clock.runFor(500)
  for (let i = 0; i < 6; i++) {
    const mostra = await nascondi(page)
    await page.clock.runFor(5000)
    expect((await dati(page)).fase).toBe('esito')
    await mostra()
    await page.clock.runFor(100)
  }
  // Visibile per 1100 ms, più al massimo un fotogramma a ogni passaggio. Con 0,1 s in più a rientro sarebbe finita
  await page.clock.runFor(750)
  expect((await dati(page)).fase).toBe('esito')
  await page.clock.runFor(300)
  expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '2' })
})

for (const come of ['con la pagina nascosta', 'con il telefono ruotato'] as const) {
  test(`S7.6 D25 dopo il quinto tiro l'attesa si ferma ${come}, poi riprende da dov'era`, async ({ page }) => {
    await apri(page)
    await finoAllUltimoEsito(page)
    await page.clock.runFor(1000)
    const prima = await dati(page)
    expect(prima).toMatchObject({ fase: 'esito', tiro: '5' })
    if (come === 'con la pagina nascosta') {
      const mostra = await nascondi(page)
      await page.clock.runFor(10_000)
      expect(await dati(page)).toEqual(prima)
      await mostra()
    } else {
      await ruota(page, 640, 360)
      await page.clock.runFor(10_000)
      expect(await dati(page)).toEqual(prima)
      await ruota(page, 360, 640)
    }
    await expect(page.locator('#esito .titolo')).toBeVisible()
    await page.clock.runFor(900)
    expect(await dati(page)).toEqual(prima)
    await page.clock.runFor(200)
    expect(await dati(page)).toMatchObject({ fase: 'fine', tiro: '5', gol: prima.gol })
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Serie finita')
  })
}
