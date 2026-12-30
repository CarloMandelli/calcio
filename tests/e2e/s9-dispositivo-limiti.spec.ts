import { expect, test, type Page } from '@playwright/test'

const INVITO = 'Apri il gioco dal telefono'
const COMANDI = 'canvas, button, input, select, a, [role="button"]'

type Misura = { width: number; height: number }

/** Verifica che l'emulazione sia quella voluta: senza, un esito giusto potrebbe essere un caso. */
async function apri(page: Page, tocco: boolean, screen: Misura) {
  await page.goto('./')
  const letto = await page.evaluate(() => ({
    tocco: matchMedia('(pointer: coarse)').matches,
    width: window.screen.width,
    height: window.screen.height,
  }))
  expect(letto).toEqual({ tocco, ...screen })
}

async function attesoAvvio(page: Page) {
  await expect(page.locator('#gioco')).toBeVisible()
  await expect(page.getByText(INVITO)).toHaveCount(0)
}

async function attesoInvito(page: Page) {
  await expect(page.getByRole('heading', { level: 1, name: INVITO, exact: true })).toBeVisible()
  await expect(page.locator('#gioco')).toHaveCount(0)
  await expect(page.locator(COMANDI)).toHaveCount(0)
}

test.describe('S9.1 limiti con tocco', () => {
  const casi = [
    { screen: { width: 500, height: 900 }, avvio: true },
    { screen: { width: 900, height: 500 }, avvio: true },
    { screen: { width: 501, height: 900 }, avvio: false },
    { screen: { width: 900, height: 501 }, avvio: false },
  ]
  for (const { screen, avvio } of casi) {
    test.describe(`schermo ${screen.width} × ${screen.height}`, () => {
      test.use({ viewport: screen, screen })
      test(avvio ? 'si avvia' : 'invito', async ({ page }) => {
        await apri(page, true, screen)
        await (avvio ? attesoAvvio(page) : attesoInvito(page))
      })
    })
  }

  test.describe('tablet con finestra stretta', () => {
    const screen = { width: 768, height: 1024 }
    test.use({ viewport: { width: 375, height: 1024 }, screen })
    test('conta lo schermo, non la finestra: invito', async ({ page }) => {
      await apri(page, true, screen)
      await attesoInvito(page)
    })
  })
})

test.describe('S9.1 limiti con puntatore fine', () => {
  const screen = { width: 500, height: 900 }
  test.use({ viewport: screen, screen, isMobile: false, hasTouch: false })
  test('schermo 500 × 900: invito', async ({ page }) => {
    await apri(page, false, screen)
    await attesoInvito(page)
  })
})

test.describe('invito su tablet', () => {
  const screen = { width: 768, height: 1024 }
  test.use({ viewport: screen, screen })

  test('toccare la pagina non avvia il gioco', async ({ page }) => {
    await apri(page, true, screen)
    await page.getByRole('heading', { level: 1 }).tap()
    await page.touchscreen.tap(384, 900)
    await attesoInvito(page)
  })

  test('testi, colori e colonna sono quelli del design', async ({ page }) => {
    await apri(page, true, screen)
    const titolo = page.getByRole('heading', { level: 1 })
    const testo = page.getByText('Questo gioco funziona solo su smartphone. Scrivi questo indirizzo nel browser del telefono:', { exact: true })
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(14, 27, 42)')
    await expect(titolo).toHaveCSS('font-size', '32px')
    await expect(titolo).toHaveCSS('font-weight', '700')
    await expect(titolo).toHaveCSS('color', 'rgb(255, 255, 255)')
    await expect(testo).toHaveCSS('font-size', '18px')
    await expect(testo).toHaveCSS('color', 'rgb(197, 211, 224)')
    const riquadro = await testo.boundingBox()
    expect(riquadro?.width).toBeCloseTo(560, 0)
    expect(riquadro?.x).toBeCloseTo((768 - 560) / 2, 0)
  })
})

test('la pagina iniziale a 360 × 640 non scorre', async ({ page }) => {
  await apri(page, true, { width: 360, height: 640 })
  await attesoAvvio(page)
  const eccesso = await page.evaluate(() => {
    const d = document.documentElement
    return { x: d.scrollWidth - d.clientWidth, y: d.scrollHeight - d.clientHeight }
  })
  expect(eccesso).toEqual({ x: 0, y: 0 })
})
