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
        // 24 righe di pixel attorno al bordo e 16 colonne attorno al punto: la media delle colonne toglie le differenze tra i fili
        const righe = await page.locator('#scena').evaluate(
          (e, { x, y }) => {
            const { data } = (e as HTMLCanvasElement).getContext('2d')!.getImageData(Math.floor(x * 2) - 8, Math.round(y * 2) - 8, 16, 24)
            return Array.from({ length: 24 }, (_, j) => Array.from({ length: 16 }, (_, i) => data[(j * 16 + i) * 4]!))
          },
          { x: colonna, y: bordo },
        )
        const media = (rossi: number[]) => rossi.reduce((s, r) => s + r, 0) / rossi.length
        const dove = `${linea}, x ${colonna}: ${righe.map((r) => media(r).toFixed(0))}`
        // Quota di bianco, dal rosso medio del prato appena sopra e appena sotto la linea: tra due strisce vale il più chiaro
        const prato = Math.max(media(righe.slice(0, 4).flat()), media(righe.slice(-4).flat()))
        const bianco = (rosso: number) => (rosso - prato) / (255 - prato)
        // Sotto il 5% sono differenze del prato
        const inVerticale = righe.map((r) => bianco(media(r))).filter((q) => q > 0.05).reduce((s, q) => s + q, 0) / 2
        expect(inVerticale * Math.cos(Math.atan(pendenza)), dove).toBeGreaterThanOrEqual(minimo - 0.05)
        // Nella colonna del punto il primo pixel in buona parte bianco è quello del bordo lontano, più o meno uno
        const primo = (Math.round(bordo * 2) - 8 + righe.findIndex((r) => bianco(r[8]!) > 0.25)) / 2
        expect(Math.abs(primo - bordo), dove).toBeLessThanOrEqual(1)
      }
    }
  })
}
