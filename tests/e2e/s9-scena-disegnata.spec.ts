import { expect, test, type Page } from '@playwright/test'
import { apriTiro } from '../supporto/apertura'

type Colore = [number, number, number]

/** Colonna o riga di pixel del canvas, dall'alto o da sinistra; `posizione` in px CSS. */
async function leggi(page: Page, verso: 'colonna' | 'riga', posizione: number): Promise<{ colori: Colore[]; densita: number }> {
  return page.locator('#scena').evaluate(
    (e, { verso, posizione }) => {
      const c = e as HTMLCanvasElement
      const densita = c.width / c.clientWidth
      const fisso = Math.floor(posizione * densita)
      const dati =
        verso === 'colonna'
          ? c.getContext('2d')!.getImageData(fisso, 0, 1, c.height).data
          : c.getContext('2d')!.getImageData(0, fisso, c.width, 1).data
      const colori: [number, number, number][] = []
      for (let i = 0; i < dati.length; i += 4) colori.push([dati[i]!, dati[i + 1]!, dati[i + 2]!])
      return { colori, densita }
    },
    { verso, posizione },
  )
}

const vicino = (a: Colore, b: Colore) => a.every((c, i) => Math.abs(c - b[i]!) <= 6)
const BIANCO: Colore = [255, 255, 255]
/** In luce, in ombra o, sul confine, una via di mezzo. */
const GUANTI: Colore[] = [[125, 211, 245], [102, 196, 234]]
const delGuanto = (c: Colore) => c.every((v, i) => v >= GUANTI[1]![i]! - 6 && v <= GUANTI[0]![i]! + 6)
/** Il parapetto ai piedi della tribuna, fermo e liscio fino all'orizzonte. */
const PARAPETTO: Colore = [34, 56, 77]
const PALLONE: Colore = [244, 246, 248]
/** Luce, passaggio e ombra di pali e traversa, dalla parte in luce. */
const PALO: Colore[] = [BIANCO, [185, 198, 211], [127, 143, 161]]
/** Un pixel dei pali: una delle tre tinte o, sul confine, una via di mezzo tra due vicine. */
const delPalo = (c: Colore) =>
  PALO.slice(1).some((b, i) => {
    const a = PALO[i]!
    const t = Math.min(1, Math.max(0, (a[0] - c[0]) / (a[0] - b[0])))
    return vicino(c, a.map((v, n) => v + (b[n]! - v) * t) as Colore)
  })

/** Tratti consecutivi del colore, o dei pixel scelti, in px CSS: [inizio, fine). */
function tratti({ colori, densita }: { colori: Colore[]; densita: number }, colore: Colore | ((c: Colore) => boolean)): [number, number][] {
  const vale = typeof colore === 'function' ? colore : (c: Colore) => vicino(c, colore)
  const trovati: [number, number][] = []
  colori.forEach((c, i) => {
    if (!vale(c)) return
    const ultimo = trovati.at(-1)
    if (ultimo && ultimo[1] === i) ultimo[1] = i + 1
    else trovati.push([i, i + 1])
  })
  return trovati.map(([a, b]) => [a / densita, b / densita])
}

async function apri(page: Page) {
  await apriTiro(page, { seed: 42 })
  await disegnata(page)
}

/** Il disegno arriva dopo il caricamento e dopo ogni ridimensionamento. */
async function disegnata(page: Page) {
  await expect
    .poll(() =>
      page.locator('#scena').evaluate((e) => {
        const c = e as HTMLCanvasElement
        const densita = Math.min(devicePixelRatio, 2)
        return c.width === Math.round(c.clientWidth * densita) && c.height === Math.round(c.clientHeight * densita)
      }),
    )
    .toBe(true)
}

/** Posizioni lette dai pixel, senza passare da proiezione.ts. */
async function misura(page: Page, larghezza: number) {
  const bordo = await leggi(page, 'colonna', 5)
  const orizzonte = tratti(bordo, PARAPETTO).at(-1)![1]

  // A un quarto dello schermo: dentro la porta, lontano dal portiere.
  const traversa = tratti(await leggi(page, 'colonna', larghezza * 0.27), delPalo)[0]![1]
  // Fuori dalla porta non c'è la rete. La linea è sottile e si mescola al prato: conta il rosso, che i fili cambiano poco.
  // Per 40 px sotto l'orizzonte c'è di sicuro solo prato, da lì si prende la soglia
  const inizioPrato = Math.ceil((orizzonte + 1) * bordo.densita)
  const rossoPrato = Math.max(...bordo.colori.slice(inizioPrato, inizioPrato + 40 * bordo.densita).map(([rosso]) => rosso))
  const linea = bordo.colori.findIndex(([rosso], i) => i > inizioPrato && rosso > rossoPrato + 19) / bordo.densita

  const pali = tratti(await leggi(page, 'riga', (traversa + linea) / 2), delPalo).filter(([a, b]) => b - a >= 3)
  const porta = pali.at(-1)![0] - pali[0]![1]

  const pallone = tratti(await leggi(page, 'colonna', larghezza / 2), PALLONE)
    .filter(([a, b]) => a > linea && b - a > 10)
    .at(-1)!
  // Il bordo di 1,5 px è a cavallo della circonferenza.
  return { orizzonte, traversa, linea, porta, suoloPallone: pallone[1] + 0.75, diametro: pallone[1] - pallone[0] + 1.5 }
}

const TABELLA = [
  { width: 360, height: 640, orizzonte: 111, traversa: 87, linea: 180, suoloPallone: 331, porta: 280 },
  { width: 390, height: 844, orizzonte: 226, traversa: 200, linea: 301, suoloPallone: 465, porta: 303 },
]

for (const { width, height, ...attese } of TABELLA) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    test('la scena disegnata ha le posizioni della tabella di design §4', async ({ page }) => {
      await apri(page)
      const lette = await misura(page, width)
      test.info().annotations.push({ type: 'misure', description: JSON.stringify(lette) })
      for (const [nome, atteso] of Object.entries(attese)) {
        const letto = lette[nome as keyof typeof lette]
        expect(Math.abs(letto - atteso), `${nome}: ${letto} contro ${atteso}`).toBeLessThanOrEqual(2)
      }
    })

    test('sfumatura del cielo, rete, guanti, bordi e ombra hanno i colori del design', async ({ page }) => {
      await apri(page)
      const { orizzonte, traversa, linea, suoloPallone } = attese
      const cielo = await leggi(page, 'colonna', 5)
      for (const y of [2, 15, 30]) {
        const t = y / orizzonte
        const atteso: Colore = [15 + 14 * t, 36 + 28 * t, 54 + 42 * t]
        const letto = cielo.colori[Math.floor(y * cielo.densita)]!
        expect(vicino(letto, atteso), `cielo a ${y}: ${letto} contro ${atteso}`).toBe(true)
      }
      // Rete #AFC1D4 al 60% sul parapetto; ombra #0B2A16 al 50% sul dischetto bianco.
      const rete = tratti(await leggi(page, 'riga', orizzonte - 5), [119, 138, 158])
      expect(rete.length).toBeGreaterThan(10)
      const ombra = tratti(await leggi(page, 'colonna', width / 2), [133, 149, 139])
      expect(ombra.some(([a, b]) => a >= suoloPallone - 1 && b <= suoloPallone + 8)).toBe(true)

      // Un guanto per lato, vicino al corpo, tra bordo scuro e linea interna: sottile, questa si mescola a ciò che le è accanto
      const guanti = { sinistra: false, destra: false }
      for (let y = traversa + 10; y < linea; y++) {
        const riga = await leggi(page, 'riga', y)
        const bordi = tratti(riga, (c) => Math.max(...c) <= 90)
        for (const [a, b] of tratti(riga, delGuanto)) {
          const distanza = (a + b) / 2 - width / 2
          const bordato = bordi.some((t) => Math.abs(t[1] - a) <= 1) && bordi.some((t) => Math.abs(t[0] - b) <= 1)
          if (Math.abs(distanza) > 20 || b - a < 3 || !bordato) continue
          guanti[distanza < 0 ? 'sinistra' : 'destra'] = true
        }
      }
      expect(guanti).toEqual({ sinistra: true, destra: true })
    })
  })
}

const ALTRI_FORMATI = [
  { width: 320, height: 568, pannello: 200 },
  { width: 360, height: 560, pannello: 200 },
  { width: 360, height: 599, pannello: 200 },
  { width: 360, height: 600, pannello: 224 },
  { width: 360, height: 739, pannello: 224 },
  { width: 360, height: 740, pannello: 256 },
  { width: 359, height: 800, pannello: 224 },
  { width: 412, height: 915, pannello: 256 },
  { width: 430, height: 932, pannello: 256 },
]

for (const { width, height, pannello } of ALTRI_FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    test('taglia del pannello del design, niente scorrimento e niente tagli', async ({ page }) => {
      await apri(page)
      const rettangolo = (id: string) => page.locator(id).boundingBox()
      expect(await rettangolo('#barra')).toEqual({ x: 0, y: 0, width, height: 48 })
      expect(await rettangolo('#scena')).toEqual({ x: 0, y: 48, width, height: height - 48 - pannello })
      expect(await rettangolo('#pannello')).toEqual({ x: 0, y: height - pannello, width, height: pannello })
      const pagina = await page.evaluate(() => {
        window.scrollTo(100, 100)
        const d = document.documentElement
        return [d.scrollWidth, d.scrollHeight, window.scrollX, window.scrollY]
      })
      expect(pagina).toEqual([width, height, 0, 0])

      // Porta e pallone interi dentro la scena
      const lette = await misura(page, width)
      expect(lette.porta).toBeLessThan(width - 16)
      expect(lette.traversa).toBeGreaterThan(8)
      expect(lette.suoloPallone).toBeLessThan(height - 48 - pannello - 8)
    })
  })
}

for (const [dpr, densita] of [
  [1, 1],
  [3, 2],
] as const) {
  test.describe(`devicePixelRatio ${dpr}`, () => {
    test.use({ deviceScaleFactor: dpr })

    test(`la scena ha ${densita} pixel per px CSS e le stesse posizioni`, async ({ page }) => {
      await apri(page)
      expect(await page.evaluate(() => devicePixelRatio)).toBe(dpr)
      expect(await page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(360 * densita)
      const lette = await misura(page, 360)
      expect(Math.abs(lette.linea - 180)).toBeLessThanOrEqual(2)
      expect(Math.abs(lette.porta - 280)).toBeLessThanOrEqual(2)
      expect(Math.abs(lette.suoloPallone - 331)).toBeLessThanOrEqual(2)
    })
  })
}

test('ridimensionando la finestra la scena è uguale a quella aperta a quella misura', async ({ page }) => {
  await apri(page)
  const iniziale = await misura(page, 360)
  await page.setViewportSize({ width: 390, height: 844 })
  await disegnata(page)
  const ampia = await misura(page, 390)
  expect(Math.abs(ampia.linea - 301)).toBeLessThanOrEqual(2)
  expect(Math.abs(ampia.suoloPallone - 465)).toBeLessThanOrEqual(2)
  await page.setViewportSize({ width: 360, height: 640 })
  await disegnata(page)
  expect(await misura(page, 360)).toEqual(iniziale)
})

test('S10.3 aprire e toccare la schermata non dà errori né richieste ad altri domini', async ({ page, baseURL }) => {
  const problemi: string[] = []
  const domini = new Set<string>()
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problemi.push(m.text())
  })
  page.on('pageerror', (e) => problemi.push(e.message))
  page.on('requestfailed', (r) => problemi.push(r.url()))
  page.on('request', (r) => {
    if (!r.url().startsWith('data:')) domini.add(new URL(r.url()).host)
  })
  await apri(page)
  for (const id of ['#barra', '#scena', '#pannello']) await page.locator(id).tap()
  await page.setViewportSize({ width: 412, height: 915 })
  await disegnata(page)
  expect(problemi).toEqual([])
  expect([...domini]).toEqual([new URL(baseURL!).host])
  await expect(page.locator('#gioco')).toHaveAttribute('data-fase', 'mira')
})
