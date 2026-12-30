import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import type { Uscita } from '../../src/comune/tipi'
import { potenzaDopo } from '../../src/gioco/potenza'
import { contenutoEsito } from '../../src/rendering/esito'
import { creaScenario } from '../../src/simulazione/scenario'
import { simulaTiro } from '../../src/simulazione/tiro'
import { apriTiro } from '../supporto/apertura'
import { dito } from '../supporto/gesti'
import { prossimoTiro } from '../supporto/serie'

const SEED = 2
/** A 600 ms la potenza è al 50%. */
const DURATA = 600

const TIRI = [
  { uscita: 'sinistra', frase: 'A sinistra della porta.', u: 0.8, v: 0 },
  { uscita: 'destra', frase: 'A destra della porta.', u: -0.8, v: 0 },
  { uscita: 'sopra', frase: 'Sopra la traversa.', u: 0, v: -0.8 },
] as const

const FRASI: Record<Uscita, string> = {
  sinistra: 'A sinistra della porta.',
  destra: 'A destra della porta.',
  sopra: 'Sopra la traversa.',
  'non-arrivato': 'Non è arrivato alla porta.',
}

const FORMATI = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 390, height: 844 },
]

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))

/** Orologio fermo: il tempo del gioco passa solo con `runFor`. */
async function apri(page: Page) {
  await page.clock.install({ time: 0 })
  await apriTiro(page, { seed: SEED })
  await page.clock.pauseAt(60_000)
}

async function calcia(page: Page, u: number, v: number) {
  const pallone = (await page.locator('#pallone').boundingBox())!
  const punto = { x: pallone.x + (pallone.width / 2) * (1 + u), y: pallone.y + (pallone.height / 2) * (1 - v) }
  await dito(page).appoggia(punto)
  await dito(page).alza(punto)
  const r = (await page.locator('#tira').boundingBox())!
  const centro = { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  const suTira = dito(page, undefined, '#tira')
  await suTira.appoggia(centro)
  await page.clock.runFor(DURATA)
  await suTira.alza(centro)
  const letti = await dati(page)
  return { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(DURATA) }
}

/** Centro della punta della freccia o del pallone, in frazioni del lato dell'icona. */
function segnoIcona(page: Page) {
  return page.locator('#esito svg').evaluate((svg) => {
    const segno = svg.querySelector('path:not(.tratto), circle')!
    const [a, b] = [svg.getBoundingClientRect(), segno.getBoundingClientRect()]
    return {
      tipo: segno.tagName,
      x: (b.x + b.width / 2 - a.x) / a.width,
      y: (b.y + b.height / 2 - a.y) / a.height,
    }
  })
}

for (const { uscita, frase, u, v } of TIRI) {
  test(`S7.8 tiro fuori, ${uscita}: data-uscita compare con l'esito e il riquadro lo dice`, async ({ page }) => {
    await apri(page)
    expect(await dati(page)).toMatchObject({ esito: '', uscita: '' })
    const comando = await calcia(page, u, v)
    const atteso = simulaTiro(creaScenario('rigori', mescola(SEED, 0)), comando)
    expect(atteso).toMatchObject({ esito: 'Fuori', uscita })

    // A ogni lettura ci sono entrambi oppure nessuno dei due
    let letti = await dati(page)
    for (let i = 0; i < 120 && letti.esito === ''; i++) {
      expect(letti.uscita).toBe('')
      await page.clock.runFor(50)
      letti = await dati(page)
    }
    expect(letti).toMatchObject({ fase: 'esito', esito: 'Fuori', uscita: atteso.uscita })
    await expect(page.locator('#esito .titolo')).toHaveText('Fuori')
    await expect(page.locator('#esito .frase')).toHaveText(frase)
    const segno = await segnoIcona(page)
    expect(segno.tipo).toBe('path')
    if (uscita === 'sinistra') expect(segno.x).toBeLessThan(0.3)
    if (uscita === 'destra') expect(segno.x).toBeGreaterThan(0.7)
    if (uscita === 'sopra') expect(segno.x).toBeCloseTo(0.5, 2)
    expect(segno.y).toBeLessThan(0.3)

    await prossimoTiro(page)
    expect(await dati(page)).toMatchObject({ fase: 'mira', esito: '', uscita: '' })
    await expect(page.locator('#esito')).toBeEmpty()
  })
}

for (const { width, height } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    // "Non è arrivato" non si presenta giocando un rigore: le frasi si inseriscono dal test, nel riquadro di un tiro vero.
    test('S7.8 S9.4 le quattro frasi stanno in due righe e nel riquadro, con carattere largo e testi al 100 e al 130%', async ({ page }) => {
      await apri(page)
      await calcia(page, 0.8, 0)
      for (let i = 0; i < 60 && (await dati(page)).fase === 'volo'; i++) await page.clock.runFor(100)
      expect((await dati(page)).esito).toBe('Fuori')
      await page.addStyleTag({ content: 'body { font-family: Verdana, "DejaVu Sans", sans-serif !important }' })

      for (const ingrandimento of [1, 1.3]) {
        await page.addStyleTag({
          content: `#esito .titolo { font-size: ${28 * ingrandimento}px } #esito .frase { font-size: ${16 * ingrandimento}px }`,
        })
        for (const [uscita, frase] of Object.entries(FRASI) as [Uscita, string][]) {
          const caso = `${uscita} al ${ingrandimento * 100}%`
          await page.locator('#esito').evaluate((e, html) => (e.innerHTML = html), contenutoEsito('Fuori', uscita))
          await expect(page.locator('#esito .frase')).toHaveText(frase)
          const { caratteri, riquadro, icona, titolo, righe } = await page.locator('#esito').evaluate((e) => {
            const misura = ({ left, right, top, bottom, height }: DOMRect) => ({ left, right, top, bottom, height })
            const testo = (selettore: string) => {
              const r = document.createRange()
              r.selectNodeContents(e.querySelector(selettore)!)
              return [...r.getClientRects()].map(misura)
            }
            return {
              caratteri: ['.titolo', '.frase'].map((s) => parseFloat(getComputedStyle(e.querySelector(s)!).fontSize)),
              riquadro: misura(e.getBoundingClientRect()),
              icona: misura(e.querySelector('svg')!.getBoundingClientRect()),
              titolo: testo('.titolo'),
              righe: testo('.frase'),
            }
          })
          // WebKit arrotonda: 20,799999 px
          expect(caratteri[0], caso).toBeCloseTo(28 * ingrandimento, 3)
          expect(caratteri[1], caso).toBeCloseTo(16 * ingrandimento, 3)
          expect(riquadro.height, caso).toBe(104)
          expect([icona.right - icona.left, icona.height], caso).toEqual([56, 56])
          expect(titolo.length, caso).toBe(1)
          expect(righe.length, caso).toBeGreaterThanOrEqual(1)
          expect(righe.length, caso).toBeLessThanOrEqual(2)
          for (const r of [...titolo, ...righe]) {
            expect(r.left, caso).toBeGreaterThanOrEqual(icona.right)
            expect(r.right, caso).toBeLessThanOrEqual(riquadro.right)
            expect(r.top, caso).toBeGreaterThanOrEqual(riquadro.top)
            expect(r.bottom, caso).toBeLessThanOrEqual(riquadro.bottom)
          }
        }
      }
      // Ultima inserita: il pallone fermo, sotto la porta
      const segno = await segnoIcona(page)
      expect(segno.tipo).toBe('circle')
      expect(segno.x).toBeCloseTo(0.5, 2)
      expect(segno.y).toBeGreaterThan(0.6)
    })
  })
}
