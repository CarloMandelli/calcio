import { expect, test } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { DT } from '../../src/fisica/costanti'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro } from '../../src/simulazione/tiro'
import { apriRegistrando, type Finestra } from '../supporto/disegni'
import { calcia, finoAllEsito } from '../supporto/serie'

const LARGHEZZA = 360

/** Dal lato opposto a quello di uscita: il pallone lascia l'inquadratura ben prima della linea. */
const TIRI = [
  { uscita: 'sinistra', frase: 'A sinistra della porta.', seed: 99, u: 0.8 },
  { uscita: 'destra', frase: 'A destra della porta.', seed: 91, u: -0.8 },
] as const

for (const { uscita, frase, seed, u } of TIRI) {
  test(`S7.8 punizione fuori a ${uscita}: triangolo da quel lato fino all'esito, poi frase e icona`, async ({ page }) => {
    await apriRegistrando(page, seed, 'punizioni')
    await calcia(page, 240, { u, v: -0.3 })
    const gioco = page.locator('#gioco')
    const { letti, partenza } = await gioco.evaluate((e) => {
      ;(window as Finestra).fotogrammi.length = 0
      return { letti: { ...(e as HTMLElement).dataset }, partenza: performance.now() }
    })
    const scenario = creaScenario('punizioni', mescola(seed, 0))
    const p = creaProiezione('punizioni', scenario.partenza, LARGHEZZA, 368)
    const tiro = creaTiro(scenario, { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(240) })
    let esceA = 0
    while (!tiro.finito()) {
      tiro.passo()
      const { tempo, pallone } = tiro.istantanea()
      const { x } = p.proietta(pallone.posizione)
      const raggio = Math.max(4, 0.11 * p.scala(pallone.posizione))
      if (esceA === 0 && (uscita === 'sinistra' ? x < -raggio : x > LARGHEZZA + raggio)) {
        esceA = tempo
        expect(pallone.posizione.z, 'prima della linea').toBeGreaterThan(5)
      }
    }
    const { tempo } = tiro.istantanea()
    expect(tiro.istantanea()).toMatchObject({ esito: 'Fuori', uscita })
    expect(esceA).toBeGreaterThan(0)

    await finoAllEsito(page, 20)
    await page.clock.runFor(200)
    const fotogrammi = await page.evaluate(() => (window as Finestra).fotogrammi)
    let visti = 0
    for (const { t, esito, triangolo } of fotogrammi) {
      const secondi = (t - partenza) / 1000 - DT
      // All'istante dell'uscita basta un millisecondo di differenza
      if (Math.abs(secondi - esceA) < DT) continue
      if (esito !== '' || secondi < esceA) expect(triangolo, `a ${secondi} s`).toBeNull()
      else {
        // Largo 16 px, a 8 px dal bordo
        expect(triangolo?.x, `a ${secondi} s`).toBe(uscita === 'sinistra' ? 16 : LARGHEZZA - 16)
        visti++
      }
    }
    expect(visti, `fuori inquadratura da ${esceA} a ${tempo} s`).toBeGreaterThan(20)

    await expect(gioco).toHaveAttribute('data-uscita', uscita)
    await expect(page.locator('#esito .titolo')).toHaveText('Fuori')
    await expect(page.locator('#esito .frase')).toHaveText(frase)
    // La punta della freccia, in frazioni del lato dell'icona
    const punta = await page.locator('#esito svg').evaluate((svg) => {
      const [a, b] = [svg, svg.querySelector('path:not(.tratto)')!].map((e) => e.getBoundingClientRect())
      return (b!.x + b!.width / 2 - a!.x) / a!.width
    })
    if (uscita === 'sinistra') expect(punta).toBeLessThan(0.3)
    else expect(punta).toBeGreaterThan(0.7)
  })
}
