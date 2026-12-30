import { expect, test, type Page } from '@playwright/test'
import { registraProblemi } from '../supporto/problemi'

const COMANDI = 'canvas, button, input, select, a, [role="button"]'
const TESTO_INVITO = 'Questo gioco funziona solo su smartphone. Scrivi questo indirizzo nel browser del telefono:'

function schermo(width: number, height: number) {
  return { viewport: { width, height }, screen: { width, height } }
}

async function verificaAvvio(page: Page) {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Punizioni e rigori')
  await expect(page.locator('#gioco')).toBeVisible()
  await expect(page.getByText('Apri il gioco dal telefono')).toHaveCount(0)
}

async function verificaInvito(page: Page) {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Apri il gioco dal telefono')
  await expect(page.getByText(TESTO_INVITO, { exact: true })).toBeVisible()
  await expect(page.locator('#gioco')).toHaveCount(0)
  // S11.2
  await expect(page.locator('#versione')).toHaveCount(0)
  await expect(page.locator(COMANDI)).toHaveCount(0)
}

test('la pagina è servita sotto /calcio/ senza errori', async ({ page, baseURL }) => {
  const problemi = registraProblemi(page, new URL(baseURL!).host)
  const risposta = await page.goto('./')
  expect(risposta?.status()).toBe(200)
  expect(new URL(page.url()).pathname).toBe('/calcio/')
  await expect(page).toHaveTitle('Punizioni e rigori')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(problemi).toEqual([])
})

test.describe('S9.1 con tocco', () => {
  test('360 × 640: si avvia', async ({ page }) => verificaAvvio(page))

  test.describe('telefono in orizzontale', () => {
    test.use(schermo(844, 390))
    test('844 × 390: si avvia, con l\'invito a ruotare', async ({ page }) => {
      await page.goto('./')
      await expect(page.getByRole('heading', { level: 1, name: 'Ruota il telefono', exact: true })).toBeVisible()
      await expect(page.locator('#gioco')).toHaveAttribute('data-fase', 'scelta')
      await expect(page.getByText('Apri il gioco dal telefono')).toHaveCount(0)
    })
  })

  test.describe('lato corto 500', () => {
    test.use(schermo(500, 900))
    test('500 × 900: si avvia', async ({ page }) => verificaAvvio(page))
  })

  test.describe('lato corto 501', () => {
    test.use(schermo(501, 900))
    test('501 × 900: invito', async ({ page }) => verificaInvito(page))
  })

  test.describe('tablet', () => {
    test.use(schermo(768, 1024))
    test('768 × 1024: invito', async ({ page }) => verificaInvito(page))
  })
})

test.describe('S9.1 con puntatore fine', () => {
  test.use({ isMobile: false, hasTouch: false })

  test('360 × 640: invito', async ({ page }) => verificaInvito(page))

  test.describe('desktop', () => {
    test.use(schermo(1280, 800))
    test('1280 × 800: invito', async ({ page }) => verificaInvito(page))

    test('design §9 il testo dell\'invito resta selezionabile', async ({ page }) => {
      await verificaInvito(page)
      const testo = page.getByText(TESTO_INVITO, { exact: true })
      await testo.dblclick({ position: { x: 20, y: 10 } })
      expect((await page.evaluate(() => getSelection()!.toString())).trim()).toBe('Questo')
    })
  })
})

test.describe('S9.2 indirizzo nell\'invito', () => {
  const CASI = [
    { nome: 'desktop', misure: schermo(1280, 800), tocco: false },
    { nome: 'desktop con finestra stretta', misure: { ...schermo(1280, 800), viewport: { width: 320, height: 568 } }, tocco: false },
    { nome: 'tablet', misure: schermo(768, 1024), tocco: true },
  ]
  for (const { nome, misure, tocco } of CASI) {
    test.describe(nome, () => {
      test.use({ ...misure, isMobile: tocco, hasTouch: tocco })
      test('è quello della pagina senza parametri, selezionabile e dentro il riquadro', async ({ page, baseURL }) => {
        const { origin, pathname } = new URL(baseURL!)
        await page.goto('./?seed=1')
        expect(new URL(page.url()).search).toBe('?seed=1')
        const indirizzo = page.locator('#indirizzo')
        await expect(indirizzo).toHaveText(origin + pathname)
        await expect(indirizzo).toBeInViewport({ ratio: 1 })
        await expect(indirizzo).toHaveCSS('background-color', 'rgb(27, 46, 66)')
        await expect(indirizzo).toHaveCSS('color', 'rgb(255, 255, 255)')
        await expect(indirizzo).toHaveCSS('font-size', '24px')

        // Le righe del testo restano nello spazio interno, e la pagina non scorre di lato
        const sporge = await indirizzo.evaluate((e) => {
          const testo = document.createRange()
          testo.selectNodeContents(e)
          const riquadro = e.getBoundingClientRect()
          return [...testo.getClientRects()].some(
            (r) =>
              r.left < riquadro.left + 15.5 ||
              r.right > riquadro.right - 15.5 ||
              r.top < riquadro.top ||
              r.bottom > riquadro.bottom,
          )
        })
        expect(sporge).toBe(false)
        const eccesso = await page.evaluate(() => {
          const d = document.documentElement
          return d.scrollWidth - d.clientWidth
        })
        expect(eccesso).toBe(0)

        await indirizzo.click({ clickCount: 3 })
        expect((await page.evaluate(() => getSelection()!.toString())).trim()).toBe(origin + pathname)
      })
    })
  }
})
