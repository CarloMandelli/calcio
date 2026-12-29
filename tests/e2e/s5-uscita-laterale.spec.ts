import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaFineTiro } from '../../src/rendering/fine-tiro'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro } from '../../src/simulazione/tiro'
import { apriRegistrando, type Finestra, type Punto } from '../supporto/disegni'
import { dito } from '../supporto/gesti'
import { MISURE } from '../supporto/misure'

const DT = 1 / 240
/** Con questo seed il portiere resta al centro e non arriva sul pallone, nemmeno nei tiri lenti. */
const SEED = 2
/** Mezzo bordo del pallone, in px, oltre il raggio del tracciato. */
const BORDO = 0.75

/** Altezza della scena = altezza − barra − pannello (design §3). */
const FORMATI = [
  { width: 320, height: 568, scena: 320 },
  { width: 360, height: 640, scena: 368 },
  { width: 390, height: 844, scena: 540 },
]

async function colore(page: Page, { x, y }: Punto) {
  return page.locator('#scena').evaluate(
    (e, { x, y }) => {
      const c = e as HTMLCanvasElement
      const scala = c.width / c.clientWidth
      return [...c.getContext('2d')!.getImageData(Math.floor(x * scala), Math.floor(y * scala), 1, 1).data.slice(0, 3)]
    },
    { x, y },
  )
}

for (const { width, height, scena } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    for (const { punto, u, uscita, lato } of [
      { punto: 'destro', u: 0.8, uscita: 'sinistra', lato: -1 },
      { punto: 'sinistro', u: -0.8, uscita: 'destra', lato: 1 },
    ]) {
      // 50% di potenza, come in S5.9, e 11%: più il tiro è lento, più passa vicino al palo
      for (const ms of [600, 130]) {
        test(`S5.6 S5.8 bordo ${punto}, ${ms} ms: il pallone esce a ${uscita}, visibile, e non rientra mai nella porta`, async ({ page }) => {
          await apriRegistrando(page, SEED)
          const pallone = (await page.locator('#pallone').boundingBox())!
          // Il dito va oltre il limite: il punto è riportato al bordo valido
          const tocco = { x: pallone.x + (pallone.width / 2) * (1 + u * 1.15), y: pallone.y + pallone.height / 2 }
          await dito(page).appoggia(tocco)
          await dito(page).alza(tocco)
          const r = (await page.locator('#tira').boundingBox())!
          const centro = { x: r.x + r.width / 2, y: r.y + r.height / 2 }
          const suTira = dito(page, undefined, '#tira')
          await suTira.appoggia(centro)
          await page.clock.runFor(ms)
          await suTira.alza(centro)
          const partenza = await page.evaluate(() => {
            ;(window as Finestra).fotogrammi.length = 0
            return performance.now()
          })
          const gioco = page.locator('#gioco')
          const letti = await gioco.evaluate((e) => ({ ...(e as HTMLElement).dataset }))
          expect(Number(letti.u)).toBeCloseTo(u, 9)

          const comando = { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(ms) }
          const tiro = creaTiro(creaScenario('rigori', mescola(SEED, 0)), comando)
          let sullaLinea = 0
          while (tiro.istantanea().esito === null) {
            tiro.passo()
            const { pallone, tempo } = tiro.istantanea()
            if (sullaLinea === 0 && pallone.posizione.z <= 0) sullaLinea = tempo
          }
          const finale = tiro.istantanea()
          expect(finale).toMatchObject({ esito: 'Fuori', ultimoContatto: null })

          const p = creaProiezione('rigori', { x: 0, y: 0.11, z: 11 }, width, scena)
          const palo = p.proietta({ x: 3.78 * lato, y: 0, z: 0 }).x
          /** Distanza in px dal centro della scena, positiva dal lato di uscita. */
          const versoFuori = (x: number) => (x - width / 2) * lato

          // Un fotogramma vicino alla linea: il palo resta bianco e il pallone si vede accanto
          await page.clock.runFor(Math.round((sullaLinea + DT) * 1000))
          const adesso = (await page.evaluate(() => (window as Finestra).fotogrammi.at(-1)!)).pallone!
          expect(await colore(page, adesso)).toEqual([244, 246, 248])
          expect(await colore(page, p.proietta({ x: 3.72 * lato, y: 1.5, z: 0 }))).toEqual([255, 255, 255])

          await page.clock.runFor(Math.round((finale.tempo - sullaLinea) * 1000) + 1980)
          await expect(gioco).toHaveAttribute('data-esito', 'Fuori')
          const { fotogrammi } = await page.evaluate(() => ({ fotogrammi: (window as Finestra).fotogrammi }))
          const tempi = fotogrammi.map((f) => ({ ...f, secondi: (f.t - partenza) / 1000 - DT }))

          // Attorno alla linea, a meno di un fotogramma: tutto nell'inquadratura e tutto all'esterno del palo
          const vicini = tempi.filter((f) => Math.abs(f.secondi - sullaLinea) < 0.017)
          expect(vicini.length).toBeGreaterThan(0)
          for (const { pallone, secondi } of vicini) {
            const { x, y, raggio } = pallone!
            const dove = `pallone a ${secondi} s, x ${x}, raggio ${raggio}`
            expect(versoFuori(x) + raggio + BORDO, dove).toBeLessThanOrEqual(width / 2)
            expect(y - raggio - BORDO, dove).toBeGreaterThanOrEqual(0)
            expect(y + raggio + BORDO, dove).toBeLessThanOrEqual(scena)
            expect(versoFuori(x) - raggio - BORDO, dove).toBeGreaterThan(versoFuori(palo))
          }

          // Dopo l'esito: sempre oltre il palo, ombra compresa, e sempre più lontano
          const dopo = tempi.filter((f) => f.esito !== '')
          expect(dopo.length).toBeGreaterThan(20)
          const movimento = creaFineTiro(finale, MISURE)
          expect(movimento.situazione).toBe('B')
          expect(movimento.toccoRete).toBeNull()
          const visti = dopo.filter((f) => f.pallone !== null)
          expect(visti.length).toBeGreaterThan(3)
          let prima = 0
          for (const { pallone, ombra, secondi } of visti) {
            const x = versoFuori(pallone!.x)
            expect(x - pallone!.raggio - BORDO, `pallone a ${secondi} s`).toBeGreaterThan(versoFuori(palo))
            expect(versoFuori(ombra!.x), `ombra a ${secondi} s`).toBeGreaterThan(versoFuori(palo))
            expect(x, `si allontana, a ${secondi} s`).toBeGreaterThanOrEqual(prima - 1e-6)
            prima = x
          }
          expect(new Set(fotogrammi.map((f) => f.rete)).size, 'la rete non si muove').toBe(1)
        })
      }
    }
  })
}
