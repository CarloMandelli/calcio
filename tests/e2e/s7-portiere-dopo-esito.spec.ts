import { expect, test } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { DT } from '../../src/fisica/costanti'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro } from '../../src/simulazione/tiro'
import { apriRegistrando, scartoPortiere, type Finestra } from '../supporto/disegni'
import { senzaPubblico } from '../supporto/pubblico'
import { ATTESA, calcia } from '../supporto/serie'

/** `resto`: per quanti secondi, almeno, il portiere si muove ancora dopo l'esito. */
const CASI = [
  { nome: 'gol con il tuffo a metà', modalita: 'rigori', seed: 20, u: 0.3, v: -0.1, ms: 600, esito: 'Gol', posa: 0.75, resto: 0.045, ridotto: false },
  { nome: 'gol con il tuffo a metà, movimento ridotto', modalita: 'rigori', seed: 20, u: 0.3, v: -0.1, ms: 600, esito: 'Gol', posa: 0.75, resto: 0.045, ridotto: true },
  { nome: 'barriera a tuffo appena iniziato', modalita: 'punizioni', seed: 203, u: 0.4, v: -0.2, ms: 600, esito: 'Barriera', posa: 0.13, resto: 0.5, ridotto: false },
  // Pallone fermo, barriera a terra e nessuna scia: è solo il portiere a tenere viva la scena
  { nome: 'barriera a metà tuffo, portiere ultimo a fermarsi', modalita: 'punizioni', seed: 312, u: 0.4, v: 0.4, ms: 900, esito: 'Barriera', posa: 0.4, resto: 0.4, ridotto: true },
  { nome: 'barriera prima del tuffo', modalita: 'punizioni', seed: 78, u: 0.4, v: -0.2, ms: 840, esito: 'Barriera', posa: 0, resto: 0, ridotto: false },
] as const

for (const { nome, modalita, seed, u, v, ms, esito, posa, resto, ridotto } of CASI) {
  test.describe(nome, () => {
    test.use({ contextOptions: { reducedMotion: ridotto ? 'reduce' : 'no-preference' } })

    test('S5.10 S7.2 S7.3 il portiere si piega, si tuffa e finisce il movimento senza salti, poi la scena è ferma', async ({ page }) => {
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
      const tiro = creaTiro(scenario, { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(ms) })
      let piegato = 0
      while (!tiro.finito()) {
        tiro.passo()
        const { posa, preparazione } = tiro.istantanea().portiere!
        if (posa === 0 && preparazione === 1) piegato++
      }
      const finale = tiro.istantanea()
      // Il caso voluto
      expect(finale.esito).toBe(esito)
      expect(finale.portiere!.posa).toBeCloseTo(posa, 1)
      expect(tiro.fermoDa() - finale.tempo).toBeGreaterThanOrEqual(resto)
      if (posa === 0) expect(tiro.fermoDa()).toBe(finale.tempo)
      expect(piegato * DT, 'secondi in cui aspetta tutto piegato').toBeGreaterThan(0.1)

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
        const atteso = tiro.portiereMostrato(secondi)!
        expect(scartoPortiere(f, atteso, p), `portiere a ${secondi} s`).toBeLessThan(0.1)
        if (f.esito && secondi < tiro.fermoDa()) inMoto++
      }
      // Fotogrammi da 16 ms: il movimento dopo l'esito si vede davvero
      expect(inMoto).toBeGreaterThanOrEqual(Math.floor(resto / 0.017))
      const dopo = fotogrammi.filter((f) => f.esito !== '')
      // Senza salti e fino in fondo: l'ultimo disegno è il portiere fermo
      expect(scartoPortiere(dopo.at(-1)!, tiro.portiereMostrato(Infinity)!, p)).toBeLessThan(0.1)
      expect(dopo[0]!.portiere === dopo.at(-1)!.portiere, 'si muove dopo l\'esito').toBe(posa === 0)
      expect(fotogrammi.every((f) => f.scia === 0)).toBe(ridotto)
    })
  })
}
