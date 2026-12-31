import { expect, test } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { apriTiro } from '../supporto/apertura'
import { tiroMostrato } from '../supporto/movimento'
import { calcia } from '../supporto/serie'

const FORMATI = [
  { width: 360, height: 640, scena: 368 },
  { width: 390, height: 844, scena: 540 },
]

// Il portiere completa la posa mentre il pallone sta ancora arrivando: allo stacco dalla simulazione (S16) comincia a cadere
const TIRI = [
  { portiere: 'sinistra', seed: 56, u: 0.5, v: 0, ms: 700 },
  { portiere: 'destra', seed: 11, u: -0.5, v: -0.3, ms: 700 },
  { portiere: 'centro', seed: 56, u: 0, v: 0, ms: 900 },
] as const
/** In luce o in ombra: con il corpo inclinato la fascia più scura si sposta. */
const GUANTI = [[125, 211, 245], [102, 196, 234]]
const TINTE = { guantoSinistro: GUANTI, guantoDestro: GUANTI, viso: [[255, 217, 184], [227, 176, 138]], capelli: [[74, 46, 28], [51, 32, 15]] }

for (const { width, height, scena } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    for (const { portiere, seed, u, v, ms } of TIRI) {
      test(`S5 a posa completata, a ${portiere}, i guanti azzurri sono oltre la testa`, async ({ page }) => {
        await page.clock.install({ time: 0 })
        await apriTiro(page, { seed })
        await page.clock.pauseAt(60_000)
        await calcia(page, ms, { u, v })
        const letti = await page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
        const comando = { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(ms) }
        const { corpo, portiere: mossa, svolto } = tiroMostrato(creaScenario('rigori', mescola(seed, 0)), comando)
        // Il disegno è indietro di un passo più, al massimo, un fotogramma
        const completata = svolto.piano!.inizioTuffo + 0.2
        await page.clock.runFor(Math.ceil(1000 * completata) + 21)
        expect(mossa.stacco - completata, 'non è ancora lo stacco').toBeGreaterThan(0.022)
        // Potrebbe muoversi ancora di lato: conta l'istante dell'ultimo fotogramma
        const { capsula, posa } = corpo(completata + 0.012)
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
          guantoSinistro: p.proietta(punto(0.1, -0.12)),
          guantoDestro: p.proietta(punto(0.1, 0.12)),
          viso: p.proietta(punto(raggio - 0.45 - 0.22, 0)),
          capelli: p.proietta(punto(raggio - 0.45 - 0.05, 0)),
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
        for (const [nome, colore] of Object.entries(colori)) expect(TINTE[nome as keyof typeof TINTE], nome).toContainEqual(colore)
      })
    }
  })
}
