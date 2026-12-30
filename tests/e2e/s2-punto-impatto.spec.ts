import { expect, test, type Page } from '@playwright/test'
import { apriTiro } from '../supporto/apertura'
import { dito, type PuntoSchermo } from '../supporto/gesti'
import { senzaPubblico } from '../supporto/pubblico'

const FORMATI = [
  { width: 360, height: 640, pallone: { x: 16, y: 456, lato: 168 }, pannello: 416 },
  { width: 390, height: 844, pallone: { x: 16, y: 628, lato: 200 }, pannello: 588 },
]

async function centro(page: Page, selettore: string): Promise<PuntoSchermo> {
  const r = (await page.locator(selettore).boundingBox())!
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
}

const distanza = (a: PuntoSchermo, b: PuntoSchermo) => Math.hypot(a.x - b.x, a.y - b.y)

/** Punto dello schermo che corrisponde a (u, v) sul pallone. */
async function sulPallone(page: Page) {
  const r = (await page.locator('#pallone').boundingBox())!
  const raggio = r.width / 2
  return { raggio, punto: (u: number, v: number) => ({ x: r.x + raggio * (1 + u), y: r.y + raggio * (1 - v) }) }
}

async function puntoScelto(page: Page) {
  const { u, v } = await page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
  return { u: Number(u), v: Number(v) }
}

for (const { width, height, pallone, pannello } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })
    test.beforeEach(async ({ page }) => {
      await apriTiro(page, { seed: 42 })
    })

    test('S9.4 il pallone da colpire è tutto visibile e ha le misure del design', async ({ page }) => {
      const r = (await page.locator('#pallone').boundingBox())!
      for (const [letto, atteso] of [
        [r.x, pallone.x],
        [r.y, pallone.y],
        [r.width, pallone.lato],
        [r.height, pallone.lato],
      ] as const) {
        expect(Math.abs(letto - atteso), `${letto} contro ${atteso}`).toBeLessThanOrEqual(2)
      }
      await expect(page.locator('#pallone')).toBeInViewport({ ratio: 1 })
      const riga = (await page.locator('#effetto').boundingBox())!
      expect([riga.y, riga.height]).toEqual([pannello + 12, 20])
      const limite = (await page.locator('#pallone .pallone-limite').boundingBox())!
      expect(Math.abs(limite.width - 0.8 * pallone.lato)).toBeLessThanOrEqual(3)
    })

    test('S2.1 toccando nella zona valida il segno sta sotto il dito', async ({ page }) => {
      const { punto } = await sulPallone(page)
      for (const [u, v] of [
        [0.4, 0.3],
        [-0.5, 0.55],
        [-0.2, -0.7],
        [0.78, 0],
        [0, 0],
      ] as const) {
        const p = punto(u, v)
        await page.touchscreen.tap(p.x, p.y)
        expect(distanza(await centro(page, '#segno'), p), `tocco in ${u}, ${v}`).toBeLessThanOrEqual(4)
        const scelto = await puntoScelto(page)
        expect(Math.hypot(scelto.u - u, scelto.v - v)).toBeLessThanOrEqual(0.02)
      }
    })

    test('S2.1 S2.2 trascinando il segno segue il dito e si ferma sul bordo valido', async ({ page }) => {
      const { raggio, punto } = await sulPallone(page)
      const mezzo = await centro(page, '#pallone')
      const d = dito(page)
      await d.appoggia(punto(0.1, 0.1))
      for (const [u, v] of [
        [0.3, 0.2],
        [0.6, -0.4],
        [0.9, 0],
        [0.95, 0.95],
        [-1.6, 1.1],
        [0.5, -3],
        [-0.3, -0.3],
      ] as const) {
        const p = punto(u, v)
        await d.sposta(p)
        const segno = await centro(page, '#segno')
        if (Math.hypot(u, v) <= 0.8) {
          expect(distanza(segno, p), `dito in ${u}, ${v}`).toBeLessThanOrEqual(4)
          continue
        }
        expect(Math.abs(distanza(segno, mezzo) - 0.8 * raggio), `dito in ${u}, ${v}`).toBeLessThanOrEqual(1)
        // Sul bordo, ma nella direzione del dito
        const h = Math.hypot(u, v)
        expect(distanza(segno, punto((0.8 * u) / h, (0.8 * v) / h))).toBeLessThanOrEqual(1)
      }
      await d.alza(punto(-0.3, -0.3))
    })

    test('S2.2 un tocco nell\'angolo del quadrato porta il segno sul bordo valido', async ({ page }) => {
      const { raggio, punto } = await sulPallone(page)
      const angolo = punto(0.95, -0.95)
      await page.touchscreen.tap(angolo.x, angolo.y)
      const segno = await centro(page, '#segno')
      expect(Math.abs(distanza(segno, await centro(page, '#pallone')) - 0.8 * raggio)).toBeLessThanOrEqual(1)
      const { u, v } = await puntoScelto(page)
      expect(Math.hypot(u, v)).toBeCloseTo(0.8, 9)
    })

    test('la copia del pallone compare durante il tocco e sparisce al rilascio', async ({ page }) => {
      const { punto } = await sulPallone(page)
      const copia = page.locator('#copia-pallone')
      await expect(copia).toBeHidden()
      const d = dito(page)

      await d.appoggia(punto(0.4, -0.4))
      await expect(copia).toBeVisible()
      const r = (await copia.boundingBox())!
      expect(Math.abs(r.x + r.width / 2 - (await centro(page, '#pallone')).x)).toBeLessThanOrEqual(1)
      expect(Math.abs(r.y + r.height - (pannello - 8))).toBeLessThanOrEqual(1)
      expect(await copia.locator('svg').boundingBox()).toMatchObject({ width: 72, height: 72 })
      await expect(copia).toHaveCSS('pointer-events', 'none')

      await d.sposta(punto(-0.6, 0.2))
      const mezzo = await centro(page, '#copia-pallone')
      const atteso = { x: mezzo.x - 0.6 * 36, y: mezzo.y - 0.2 * 36 }
      expect(distanza(await centro(page, '#copia-pallone .segno'), atteso)).toBeLessThanOrEqual(1)

      await d.alza(punto(-0.6, 0.2))
      await expect(copia).toBeHidden()

      await d.appoggia(punto(0, 0))
      await expect(copia).toBeVisible()
      await d.interrompi(punto(0, 0))
      await expect(copia).toBeHidden()
    })
  })
}

test('S2.3 il punto parte dal centro, resta dov\'è al rilascio e si può cambiare più volte', async ({ page }) => {
  await apriTiro(page, { seed: 42 })
  const { punto } = await sulPallone(page)
  expect(distanza(await centro(page, '#segno'), punto(0, 0))).toBeLessThanOrEqual(1)
  expect(await puntoScelto(page)).toEqual({ u: 0, v: 0 })

  const d = dito(page)
  for (const [u, v] of [
    [0.5, 0.5],
    [-0.5, 0.1],
    [0.2, -0.6],
  ] as const) {
    await d.appoggia(punto(0, 0))
    await d.sposta(punto(u, v))
    await d.alza(punto(u, v))
    // Il dito non è più sul pallone: i movimenti non contano
    await d.sposta(punto(0, 0))
    expect(distanza(await centro(page, '#segno'), punto(u, v))).toBeLessThanOrEqual(1)
  }
  await expect(page.locator('#gioco')).toHaveAttribute('data-fase', 'mira')
})

test('un secondo dito non sposta il punto e non chiude il gesto', async ({ page }) => {
  await apriTiro(page, { seed: 42 })
  const { punto } = await sulPallone(page)
  const primo = dito(page)
  const secondo = dito(page, { pointerId: 8, isPrimary: false })
  await primo.appoggia(punto(0.4, 0.4))
  await secondo.appoggia(punto(-0.4, -0.4))
  await secondo.sposta(punto(-0.5, -0.5))
  await secondo.alza(punto(-0.5, -0.5))
  expect(distanza(await centro(page, '#segno'), punto(0.4, 0.4))).toBeLessThanOrEqual(1)
  await expect(page.locator('#copia-pallone')).toBeVisible()
  await primo.sposta(punto(0.1, 0.4))
  expect(distanza(await centro(page, '#segno'), punto(0.1, 0.4))).toBeLessThanOrEqual(1)
})

test('la riga dell\'effetto segue il punto scelto', async ({ page }) => {
  await apriTiro(page, { seed: 42 })
  const { punto } = await sulPallone(page)
  const riga = page.locator('#effetto')
  await expect(riga).toHaveText('Tocca il pallone')
  await expect(page.getByRole('img', { name: 'Pallone da colpire. Tocca il pallone', exact: true })).toBeVisible()

  const d = dito(page)
  await d.appoggia(punto(0, 0))
  for (const [u, v, testo] of [
    [0, 0, 'Va al centro, basso'],
    [0.5, 0.5, 'Va a sinistra, raso'],
    [0.5, 0, 'Va a sinistra, basso'],
    [-0.5, -0.35, 'Va a destra, medio'],
    [0, -0.7, 'Va al centro, alto'],
    // Fuori dal limite conta il punto riportato al bordo, non il dito
    [3, -0.6, 'Va a sinistra, basso'],
  ] as const) {
    await d.sposta(punto(u, v))
    await expect(riga).toHaveText(testo)
    await expect(page.getByRole('img', { name: `Pallone da colpire. ${testo}`, exact: true })).toBeVisible()
  }
  await d.alza(punto(3, -0.6))
  await expect(riga).toHaveText('Va a sinistra, basso')
})

test('S2.4 la riga non distingue poco e molto laterale: a 0,4 e a 0,8 raggi è la stessa', async ({ page }) => {
  await apriTiro(page, { seed: 42 })
  const { punto } = await sulPallone(page)
  const d = dito(page)
  const riga = page.locator('#effetto')
  for (const [lato, direzione] of [[1, 'Va a sinistra'], [-1, 'Va a destra']] as const) {
    // Lontano dal centro il punto più laterale è sul bordo valido, all'altezza data
    for (const [v, altezza] of [[0, 'basso'], [0.3, 'raso'], [-0.35, 'medio']] as const) {
      const testi: string[] = []
      for (const u of [0.4, Math.sqrt(0.64 - v * v)]) {
        await d.appoggia(punto(u * lato, v))
        await d.alza(punto(u * lato, v))
        const scelto = await puntoScelto(page)
        expect(Math.abs(scelto.u - u * lato)).toBeLessThan(0.01)
        expect(Math.abs(scelto.v - v)).toBeLessThan(0.01)
        testi.push(await riga.innerText())
      }
      expect(testi).toEqual([`${direzione}, ${altezza}`, `${direzione}, ${altezza}`])
    }
  }
})

test.describe('taglia compatta', () => {
  test.use({ viewport: { width: 320, height: 568 }, screen: { width: 320, height: 568 } })
  test('pallone da 144 px e riga dell\'effetto più lunga dentro la colonna', async ({ page }) => {
    await apriTiro(page, { seed: 42 })
    expect(await page.locator('#pallone').boundingBox()).toEqual({ x: 16, y: 408, width: 144, height: 144 })
    const { punto } = await sulPallone(page)
    const p = punto(0.5, -0.35)
    await page.touchscreen.tap(p.x, p.y)
    await expect(page.locator('#effetto')).toHaveText('Va a sinistra, medio')
    expect(await page.locator('#effetto').evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true)
  })
})

test('D04 scegliere il punto non cambia la scena: niente traiettorie né bersagli', async ({ page }) => {
  await senzaPubblico(page)
  await apriTiro(page, { seed: 42 })
  await expect.poll(() => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(720)
  const pixel = () => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())
  const prima = await pixel()
  const { punto } = await sulPallone(page)
  const d = dito(page)
  await d.appoggia(punto(0.6, -0.4))
  expect(await pixel()).toBe(prima)
  await d.alza(punto(0.6, -0.4))
  expect(await pixel()).toBe(prima)
})

test('S9.5 il pallone rifiuta gesti del browser, selezione e menu contestuale', async ({ page }) => {
  await apriTiro(page, { seed: 42 })
  const pallone = page.locator('#pallone')
  await expect(pallone).toHaveCSS('touch-action', 'none')
  // È la proprietà che usa Safari; Chromium la tratta come sinonimo di user-select.
  expect(await pallone.evaluate((e) => getComputedStyle(e).webkitUserSelect)).toBe('none')
  const annullato = await pallone.evaluate(
    (e) => !e.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })),
  )
  expect(annullato).toBe(true)
})

test('S9.5 trascinare, tenere premuto o pizzicare il pallone non scorre, ingrandisce o seleziona', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'solo Chromium permette di simulare gesti a tocco reali')
  await apriTiro(page, { seed: 42 })
  // Una pagina che potrebbe scorrere: altrimenti il controllo non proverebbe nulla.
  await page.evaluate(() => {
    const coda = document.createElement('div')
    coda.id = 'coda'
    coda.style.height = '3000px'
    document.body.append(coda)
  })
  const cdp = await page.context().newCDPSession(page)
  const tocca = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...touchPoints: PuntoSchermo[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: touchPoints.map((p, id) => ({ ...p, id })) })
  const trascina = async (da: PuntoSchermo, dy: number) => {
    await tocca('touchStart', da)
    for (let i = 1; i <= 10; i++) await tocca('touchMove', { x: da.x, y: da.y + (dy * i) / 10 })
    await tocca('touchEnd')
  }
  const effetti = () =>
    page.evaluate(() => ({ y: scrollY, zoom: visualViewport!.scale, selezione: String(getSelection()) }))
  const fermo = { y: 0, zoom: 1, selezione: '' }

  const { punto } = await sulPallone(page)
  await trascina(punto(0, -0.5), -300)
  // Il gesto è arrivato al gioco fino in fondo, senza essere interrotto dal browser
  expect((await puntoScelto(page)).v).toBeCloseTo(0.8, 9)
  await expect(page.locator('#copia-pallone')).toBeHidden()
  expect(await effetti()).toEqual(fermo)

  await tocca('touchStart', punto(0.2, 0.2))
  await page.waitForTimeout(900)
  await expect(page.locator('#copia-pallone')).toBeVisible()
  await tocca('touchEnd')
  expect(await effetti()).toEqual(fermo)

  await tocca('touchStart', punto(-0.1, 0), punto(0.1, 0))
  for (let i = 1; i <= 10; i++) await tocca('touchMove', punto(-0.1 - i * 0.08, 0), punto(0.1 + i * 0.08, 0))
  await tocca('touchEnd')
  expect(await effetti()).toEqual(fermo)

  // Controprova: lo stesso trascinamento fuori dal gioco fa scorrere la pagina
  await page.evaluate(() => document.querySelector('#coda')!.scrollIntoView())
  const prima = await page.evaluate(() => scrollY)
  await trascina({ x: 180, y: 500 }, -300)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(prima + 50)
})
