import { expect, test, type Page } from '@playwright/test'
import { apriTiro } from '../supporto/apertura'
import { dito, type PuntoSchermo } from '../supporto/gesti'
import { senzaPubblico } from '../supporto/pubblico'

const FORMATI = [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 320, height: 568 },
]

/** Letto dalla pagina dopo il disegno: Chromium consegna i movimenti del dito al fotogramma successivo. */
async function leggi(page: Page) {
  return page.evaluate(async () => {
    await new Promise((fatto) => requestAnimationFrame(() => requestAnimationFrame(fatto)))
    const centro = (selettore: string) => {
      const r = document.querySelector(selettore)!.getBoundingClientRect()
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, raggio: r.width / 2 }
    }
    const { u, v } = document.querySelector<HTMLElement>('#gioco')!.dataset
    return {
      pallone: centro('#pallone'),
      segno: centro('#segno'),
      u: Number(u),
      v: Number(v),
      testo: document.querySelector('#effetto')!.textContent,
      copia: !document.querySelector<HTMLElement>('#copia-pallone')!.hidden,
    }
  })
}

type Lettura = Awaited<ReturnType<typeof leggi>>

const distanza = (a: PuntoSchermo, b: PuntoSchermo) => Math.hypot(a.x - b.x, a.y - b.y)
const suPallone = ({ pallone }: Lettura, u: number, v: number) => ({
  x: pallone.x + pallone.raggio * u,
  y: pallone.y - pallone.raggio * v,
})

/** Il segno disegnato sta dove dicono `data-u` e `data-v`, che valgono (u, v). */
function verificaPunto(l: Lettura, u: number, v: number) {
  expect(distanza(l.segno, suPallone(l, l.u, l.v)), 'segno contro data-u e data-v').toBeLessThanOrEqual(0.5)
  expect(Math.hypot(l.u - u, l.v - v), `letto ${l.u}, ${l.v}; atteso ${u}, ${v}`).toBeLessThanOrEqual(0.02)
}

for (const { width, height } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    test('S2.1 S2.2 il segno sta sotto il dito in tutta la zona valida, bordo compreso', async ({ page }) => {
      await apriTiro(page, { seed: 42 })
      const inizio = await leggi(page)
      const punti: [number, number][] = []
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) punti.push([i / 4, j / 4])
      for (let k = 0; k < 24; k++) {
        const a = (k * Math.PI) / 12
        for (const r of [0.79, 0.8, 0.98]) punti.push([r * Math.cos(a), r * Math.sin(a)])
      }
      for (const [u, v] of punti) {
        const p = suPallone(inizio, u, v)
        await page.touchscreen.tap(p.x, p.y)
        const l = await leggi(page)
        const dove = `tocco in ${u}, ${v}`
        expect(distanza(l.segno, suPallone(l, l.u, l.v)), dove).toBeLessThanOrEqual(0.5)
        if (Math.hypot(u, v) <= 0.8 + 1e-9) expect(distanza(l.segno, p), dove).toBeLessThanOrEqual(4)
        else expect(Math.abs(distanza(l.segno, l.pallone) - 0.8 * l.pallone.raggio), dove).toBeLessThanOrEqual(1)
      }
    })
  })
}

test.describe('soglie esatte dei testi', () => {
  // Pallone da 200 px: un pixel vale 0,01 e le soglie cadono su pixel interi.
  test.use({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 } })

  test('i testi cambiano un pixel oltre la soglia; dito a destra "sinistra", dito in basso più alto', async ({ page }) => {
    await apriTiro(page, { seed: 42 })
    const inizio = await leggi(page)
    const d = dito(page)
    await d.appoggia(inizio.pallone)
    for (const [dx, dy, testo] of [
      [10, 0, 'Va al centro, basso'],
      [11, 0, 'Va a sinistra, basso'],
      [-10, 0, 'Va al centro, basso'],
      [-11, 0, 'Va a destra, basso'],
      [0, -20, 'Va al centro, basso'],
      [0, -21, 'Va al centro, raso'],
      [0, 20, 'Va al centro, basso'],
      [0, 21, 'Va al centro, medio'],
      [0, 50, 'Va al centro, medio'],
      [0, 51, 'Va al centro, alto'],
    ] as const) {
      await d.sposta({ x: inizio.pallone.x + dx, y: inizio.pallone.y + dy })
      const l = await leggi(page)
      expect(l.testo, `dito spostato di ${dx}, ${dy} px`).toBe(testo)
      expect([l.u, l.v]).toEqual([dx / 100, -dy / 100].map((n) => expect.closeTo(n, 9)))
    }
  })
})

test('ridimensionando la finestra durante e dopo il tocco il segno resta sul punto scelto', async ({ page }) => {
  await apriTiro(page, { seed: 42 })
  const d = dito(page)
  await d.appoggia(suPallone(await leggi(page), 0.4, -0.4))

  await page.setViewportSize({ width: 320, height: 568 })
  await expect.poll(async () => (await leggi(page)).pallone.raggio).toBe(72)
  let l = await leggi(page)
  verificaPunto(l, 0.4, -0.4)
  expect(l.copia).toBe(true)

  // Il gesto continua con le misure nuove
  const p = suPallone(l, -0.5, 0.3)
  await d.sposta(p)
  l = await leggi(page)
  verificaPunto(l, -0.5, 0.3)
  expect(distanza(l.segno, p)).toBeLessThanOrEqual(4)
  await d.alza(p)

  await page.setViewportSize({ width: 390, height: 844 })
  await expect.poll(async () => (await leggi(page)).pallone.raggio).toBe(100)
  l = await leggi(page)
  verificaPunto(l, -0.5, 0.3)
  expect(l.copia).toBe(false)
})

test('D04 al rilascio nella scena non resta nulla, qualunque sia il punto', async ({ page }) => {
  await senzaPubblico(page)
  await apriTiro(page, { seed: 42 })
  await expect.poll(() => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(720)
  const inizio = await leggi(page)
  // Schermata e non solo canvas: comprende eventuali elementi sovrapposti
  const scena = async () => (await page.screenshot({ clip: { x: 0, y: 48, width: 360, height: 368 } })).toString('base64')
  const prima = await scena()
  for (const [u, v] of [
    [0.6, -0.4],
    [-0.7, 0.3],
    [0, -0.8],
  ] as const) {
    const p = suPallone(inizio, u, v)
    await page.touchscreen.tap(p.x, p.y)
    const l = await leggi(page)
    verificaPunto(l, u, v)
    expect((await scena()) === prima, `scena invariata con il punto in ${u}, ${v}`).toBe(true)
  }
})

test('tocchi reali: secondo dito, uscita dal pallone e gesto interrotto dal sistema', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'solo Chromium permette di simulare gesti a tocco reali')
  await apriTiro(page, { seed: 42 })
  const inizio = await leggi(page)
  const cdp = await page.context().newCDPSession(page)
  const tocca = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', dita: Record<number, PuntoSchermo> = {}) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: Object.entries(dita).map(([id, p]) => ({ ...p, id: Number(id) })),
    })
  const p = (u: number, v: number) => suPallone(inizio, u, v)
  const attendi = async (u: number, v: number, copia: boolean) => {
    const l = await leggi(page)
    verificaPunto(l, u, v)
    expect(l.copia).toBe(copia)
  }

  await tocca('touchStart', { 1: p(0.3, 0.3) })
  await tocca('touchStart', { 1: p(0.3, 0.3), 2: p(-0.5, -0.5) })
  await tocca('touchMove', { 1: p(0.3, 0.3), 2: p(-0.6, -0.2) })
  await attendi(0.3, 0.3, true)
  await tocca('touchMove', { 1: p(0.5, 0.1), 2: p(-0.6, -0.2) })
  await attendi(0.5, 0.1, true)
  await tocca('touchEnd')
  await attendi(0.5, 0.1, false)

  // Fino in cima allo schermo, fuori anche dal pannello, e ritorno
  await tocca('touchStart', { 1: p(0, 0) })
  await tocca('touchMove', { 1: { x: inizio.pallone.x, y: 1 } })
  await attendi(0, 0.8, true)
  await tocca('touchMove', { 1: p(-0.2, -0.3) })
  await attendi(-0.2, -0.3, true)
  await tocca('touchCancel')
  await attendi(-0.2, -0.3, false)

  // Dopo l'interruzione un nuovo tocco funziona
  await tocca('touchStart', { 1: p(0.2, 0.6) })
  await attendi(0.2, 0.6, true)
  await tocca('touchEnd')
  await attendi(0.2, 0.6, false)
})
