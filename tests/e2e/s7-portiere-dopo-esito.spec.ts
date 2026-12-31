import { expect, test } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { DT } from '../../src/fisica/costanti'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro } from '../../src/simulazione/tiro'
import { apriRegistrando, scartoPortiere, type Finestra } from '../supporto/disegni'
import { tiroMostrato } from '../supporto/movimento'
import { senzaPubblico } from '../supporto/pubblico'
import { ATTESA, calcia } from '../supporto/serie'

/** `posa` è quella del tuffo quando compare l'esito; `cade` dice se il portiere era in volo. */
const CASI = [
  { nome: 'gol con il tuffo a metà', modalita: 'rigori', seed: 20, u: 0.3, v: -0.1, ms: 600, esito: 'Gol', posa: 0.75, cade: true, ridotto: false },
  { nome: 'gol con il tuffo a metà, movimento ridotto', modalita: 'rigori', seed: 20, u: 0.3, v: -0.1, ms: 600, esito: 'Gol', posa: 0.75, cade: true, ridotto: true },
  { nome: 'barriera a tuffo appena iniziato', modalita: 'punizioni', seed: 203, u: 0.4, v: -0.2, ms: 600, esito: 'Barriera', posa: 0.13, cade: true, ridotto: false },
  // Pallone fermo, barriera a terra e nessuna scia: è solo il portiere a tenere viva la scena
  { nome: 'barriera a metà tuffo, portiere ultimo a fermarsi', modalita: 'punizioni', seed: 312, u: 0.4, v: 0.4, ms: 900, esito: 'Barriera', posa: 0.4, cade: true, ridotto: true },
  { nome: 'barriera prima del tuffo', modalita: 'punizioni', seed: 78, u: 0.4, v: -0.2, ms: 840, esito: 'Barriera', posa: 0, cade: false, ridotto: false },
] as const

for (const { nome, modalita, seed, u, v, ms, esito, posa, cade, ridotto } of CASI) {
  test.describe(nome, () => {
    test.use({ contextOptions: { reducedMotion: ridotto ? 'reduce' : 'no-preference' } })

    test('S5.10 S16.1 S16.17 S16.20 il portiere finisce il tuffo, cade e si rialza senza salti, poi la scena è ferma', async ({ page }) => {
      await senzaPubblico(page)
      await apriRegistrando(page, seed, modalita)
      await calcia(page, ms, { u, v })
      const { letti, partenza } = await page.locator('#gioco').evaluate((e) => {
        const finestra = window as Finestra
        finestra.fotogrammi.length = 0
        new MutationObserver(() => (finestra.esitoVisto ??= performance.now())).observe(e, { attributeFilter: ['data-esito'] })
        return { letti: { ...(e as HTMLElement).dataset }, partenza: performance.now() }
      })
      const scenario = creaScenario(modalita, mescola(seed, 0))
      const comando = { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(ms) }
      const tiro = creaTiro(scenario, comando)
      let piegato = 0
      while (!tiro.finito()) {
        tiro.passo()
        const { posa, preparazione } = tiro.istantanea().portiere!
        if (posa === 0 && preparazione === 1) piegato++
      }
      const finale = tiro.istantanea()
      const { portiere, corpo } = tiroMostrato(scenario, comando, { ridotto })
      // Il caso voluto
      expect(finale.esito).toBe(esito)
      expect(finale.portiere!.posa).toBeCloseTo(posa, 1)
      expect(portiere.esito).toBe(finale.tempo)
      expect(piegato * DT, 'secondi in cui aspetta tutto piegato').toBeGreaterThan(0.1)
      if (cade) {
        // L'esito è comparso a tuffo in corso: lo finisce, poi cade entro 1,25 s
        expect(portiere.stacco).toBeGreaterThan(finale.tempo)
        expect(portiere.aTerra! - finale.tempo).toBeLessThanOrEqual(1.25)
      } else expect(portiere.aTerra).toBeNull()
      expect(portiere.inizioRialzata !== null, 'si rialza').toBe(cade && !ridotto)
      expect(portiere.fine - finale.tempo).toBeLessThanOrEqual(1.9)

      await page.clock.runFor(Math.round(finale.tempo * 1000) + 30)
      const esitoVisto = await page.evaluate(() => (window as Finestra).esitoVisto)
      const finoA = async (dopo: number) => page.clock.runFor(Math.floor(esitoVisto + dopo - (await page.evaluate(() => performance.now()))))
      const immagine = () => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())
      await finoA(1950)
      const ferma = await immagine()
      await finoA(ATTESA - 1)
      await expect(page.locator('#gioco')).toHaveAttribute('data-esito', esito)
      expect((await immagine()) === ferma, 'scena ferma da 1,95 s dopo l\'esito').toBe(true)

      const fotogrammi = await page.evaluate(() => (window as Finestra).fotogrammi)
      const p = creaProiezione(modalita, scenario.partenza, 360, 368)
      let inMoto = 0
      for (const f of fotogrammi) {
        // La scena mostra un passo prima dell'istante reale; dopo l'esito non torna indietro
        const secondi = Math.max((f.t - partenza) / 1000 - DT, f.esito ? finale.tempo : 0)
        // Che questa legge non faccia salti lo provano gli unit test
        expect(scartoPortiere(f, corpo(secondi), p), `portiere a ${secondi} s`).toBeLessThan(0.1)
        if (f.esito && secondi < portiere.fine) inMoto++
      }
      // Fotogrammi da 16 ms: il movimento dopo l'esito si vede davvero
      expect(inMoto).toBeGreaterThanOrEqual(Math.floor((portiere.fine - finale.tempo) / 0.017))
      const dopo = fotogrammi.filter((f) => f.esito !== '')
      // Senza salti e fino in fondo: l'ultimo disegno è il portiere fermo, in piedi se non resta a terra
      expect(scartoPortiere(dopo.at(-1)!, portiere.portiere(Infinity), p)).toBeLessThan(0.1)
      const { capsula, posa: fine } = portiere.portiere(Infinity)
      expect(capsula.a.y > 1.8 && fine === 0, 'in piedi con le braccia abbassate').toBe(!(cade && ridotto))
      expect(fotogrammi.every((f) => f.scia === 0)).toBe(ridotto)
    })
  })
}
