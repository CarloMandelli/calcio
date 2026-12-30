import { expect, test, type Page } from '@playwright/test'

const COMANDI = 'canvas, button, input, select, a, [role="button"]'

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
  await expect(page.getByText('Questo gioco funziona solo su smartphone.', { exact: true })).toBeVisible()
  await expect(page.locator('#gioco')).toHaveCount(0)
  await expect(page.locator(COMANDI)).toHaveCount(0)
}

test('la pagina è servita sotto /calcio/ senza errori', async ({ page }) => {
  const errori: string[] = []
  page.on('pageerror', (e) => errori.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errori.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errori.push(`${r.status()} ${r.url()}`)
  })

  const risposta = await page.goto('./')
  expect(risposta?.status()).toBe(200)
  expect(new URL(page.url()).pathname).toBe('/calcio/')
  await expect(page).toHaveTitle('Punizioni e rigori')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(errori).toEqual([])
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
      const testo = page.getByText('Questo gioco funziona solo su smartphone.', { exact: true })
      await testo.dblclick({ position: { x: 20, y: 10 } })
      expect((await page.evaluate(() => getSelection()!.toString())).trim()).toBe('Questo')
    })
  })
})
