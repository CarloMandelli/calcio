import { expect, test } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { apriTiro } from '../supporto/apertura'

test.use({ viewport: { width: 320, height: 568 }, screen: { width: 320, height: 568 } })

/** Le punizioni partono vicino al caso peggiore, 25 m e 12 m di lato. Nel rigore il limite dell'area non è inquadrato. */
const VISTE = [
  { nome: 'rigore', modalita: 'rigori', seed: 42, linee: ['porta', 'area piccola'] },
  { nome: 'punizione da sinistra', modalita: 'punizioni', seed: 3445, linee: ['porta', 'area piccola', 'area di rigore'] },
  { nome: 'punizione da destra', modalita: 'punizioni', seed: 99, linee: ['porta', 'area piccola', 'area di rigore'] },
] as const
const LINEE = {
  porta: { lontano: 0, minimo: 1.5 },
  'area piccola': { lontano: 5.38, minimo: 1 },
  'area di rigore': { lontano: 16.38, minimo: 1 },
}

for (const { nome, modalita, seed, linee } of VISTE) {
  test(`design §4 linee del campo abbastanza spesse a 320 × 568: ${nome}`, async ({ page }) => {
    await apriTiro(page, { seed, modalita })
    await expect.poll(() => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(640)
    const { partenza } = creaScenario(modalita, mescola(seed, 0))
    if (modalita === 'punizioni') {
      expect(Math.abs(partenza.x)).toBeGreaterThan(11)
      expect(partenza.z).toBeGreaterThan(24)
    }
    const p = creaProiezione(modalita, partenza, 320, 320)
    for (const linea of linee) {
      const { lontano, minimo } = LINEE[linea]
      // Vicino ai lati dello schermo, lontano da porta e giocatori
      for (const colonna of [4.25, 315.25]) {
        const [a, b] = [-4, 4].map((x) => p.proietta({ x, y: 0, z: lontano })) as [{ x: number; y: number }, { x: number; y: number }]
        const pendenza = (b.y - a.y) / (b.x - a.x)
        const bordo = a.y + pendenza * (colonna - a.x)
        const rossi = await page.locator('#scena').evaluate(
          (e, { x, y }) => {
            const { data } = (e as HTMLCanvasElement).getContext('2d')!.getImageData(Math.floor(x * 2), Math.round(y * 2) - 8, 1, 24)
            return Array.from({ length: 24 }, (_, i) => data[i * 4]!)
          },
          { x: colonna, y: bordo },
        )
        // Quota di bianco di ogni pixel: il prato ha il rosso tra 42 e 46
        const bianco = rossi.map((r) => Math.max(0, (r - 46) / (255 - 46)))
        const inVerticale = bianco.reduce((s, q) => s + q, 0) / 2
        const dove = `${linea}, x ${colonna}: ${rossi}`
        expect(inVerticale * Math.cos(Math.atan(pendenza)), dove).toBeGreaterThanOrEqual(minimo - 0.05)
        // Il primo pixel bianco è quello del bordo lontano, più o meno uno
        const primo = (Math.round(bordo * 2) - 8 + bianco.findIndex((q) => q > 0.1)) / 2
        expect(Math.abs(primo - bordo), dove).toBeLessThanOrEqual(1)
      }
    }
  })
}
