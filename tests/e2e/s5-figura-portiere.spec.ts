import { expect, test } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro } from '../../src/simulazione/tiro'
import { apriTiro } from '../supporto/apertura'
import { dito } from '../supporto/gesti'
import { finoAllEsito } from '../supporto/serie'

const FORMATI = [
  { width: 360, height: 640, scena: 368 },
  { width: 390, height: 844, scena: 540 },
]

// Tiri centrali in cui il pallone finisce lontano dalle mani e dalla testa
const TIRI = [
  { portiere: 'sinistra', seed: 4 },
  { portiere: 'destra', seed: 1 },
  { portiere: 'centro', seed: 0 },
] as const
const MS = 900

for (const { width, height, scena } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    for (const { portiere, seed } of TIRI) {
      test(`S5 a posa completata, a ${portiere}, i guanti bianchi sono oltre la testa`, async ({ page }) => {
        await page.clock.install({ time: 0 })
        await apriTiro(page, { seed })
        await page.clock.pauseAt(60_000)
        const r = (await page.locator('#tira').boundingBox())!
        const centro = { x: r.x + r.width / 2, y: r.y + r.height / 2 }
        const d = dito(page, undefined, '#tira')
        await d.appoggia(centro)
        await page.clock.runFor(MS)
        await d.alza(centro)
        await finoAllEsito(page)

        const tiro = creaTiro(creaScenario('rigori', mescola(seed, 0)), { u: 0, v: 0, potenza: potenzaDopo(MS) })
        while (tiro.istantanea().esito === null) tiro.passo()
        const { capsula, posa } = tiro.istantanea().portiere!
        const { da, a, raggio } = capsula
        expect(posa).toBe(1)
        expect(a.x - da.x < -0.5 ? 'sinistra' : a.x - da.x > 0.5 ? 'destra' : 'centro').toBe(portiere)

        // Punti di design §11, ricavati qui dalla capsula: la testa finisce 0,45 m sotto la punta.
        const l = Math.hypot(a.x - da.x, a.y - da.y)
        const asse = { x: (a.x - da.x) / l, y: (a.y - da.y) / l }
        const punto = (avanti: number, lato: number) => ({
          x: a.x + avanti * asse.x + lato * asse.y,
          y: a.y + avanti * asse.y - lato * asse.x,
          z: 0,
        })
        const p = creaProiezione('rigori', { x: 0, y: 0.11, z: 11 }, width, scena)
        const punti = {
          guantoSinistro: p.proietta(punto(0, -raggio / 2)),
          guantoDestro: p.proietta(punto(0, raggio / 2)),
          testa: p.proietta(punto(raggio - 0.45 - 0.16, 0)),
        }
        const colori = await page.locator('#scena').evaluate((e, punti) => {
          const c = e as HTMLCanvasElement
          const scala = c.width / c.clientWidth
          return Object.fromEntries(
            Object.entries(punti).map(([nome, { x, y }]) => {
              const { data } = c.getContext('2d')!.getImageData(Math.floor(x * scala), Math.floor(y * scala), 1, 1)
              return [nome, [...data.slice(0, 3)]]
            }),
          )
        }, punti)
        expect(colori).toEqual({
          guantoSinistro: [255, 255, 255],
          guantoDestro: [255, 255, 255],
          testa: [255, 217, 184],
        })
      })
    }
  })
}
