import { expect, test, type Page } from '@playwright/test'
import { fineSalto } from '../../src/avversari/barriera'
import { mescola } from '../../src/comune/casuale'
import { DT } from '../../src/fisica/costanti'
import { potenzaDopo } from '../../src/gioco/potenza'
import { figuraBarriera } from '../../src/rendering/figura-barriera'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, istantaneaIniziale, piediBarriera, simulaTiro } from '../../src/simulazione/tiro'
import { apriTiro } from '../supporto/apertura'
import { apriRegistrando, type Finestra } from '../supporto/disegni'
import { senzaPubblico } from '../supporto/pubblico'
import { calcia, dopoLEsito, finoAllEsito } from '../supporto/serie'

/** Una partenza per zona, con un formato ciascuna; i lati sono vicini al caso peggiore, 25 m e 12 m di lato. */
const TIRI = [
  { zona: 'sinistra', seed: 3445, quanti: 3, width: 320, height: 568, scena: 320, u: 0, v: 0, ms: 600 },
  { zona: 'centro', seed: 1954, quanti: 4, width: 390, height: 844, scena: 540, u: 0.2, v: 0.6, ms: 900 },
  { zona: 'destra', seed: 99, quanti: 3, width: 360, height: 640, scena: 368, u: 0.3, v: -0.4, ms: 420 },
]

/** Carnagione in luce dei giocatori, per posto da sinistra (design §4). */
const VISI = [[240, 195, 160], [255, 217, 184], [138, 90, 60], [217, 164, 124]]

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
const immagine = (page: Page) => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())

/** Colore della scena in un punto, in px CSS. */
const colore = (page: Page, { x, y }: { x: number; y: number }) =>
  page.locator('#scena').evaluate((e, p) => {
    const c = e as HTMLCanvasElement
    const scala = c.width / c.clientWidth
    return [...c.getContext('2d')!.getImageData(Math.round(p.x * scala), Math.round(p.y * scala), 1, 1).data].slice(0, 3)
  }, { x, y })

for (const { zona, seed, quanti, width, height, scena, u, v, ms } of TIRI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    test(`S6.5 S7.3 S9.4 punizione da ${zona}: avversari visibili e fermi, poi l'esito simulato`, async ({ page }) => {
      await senzaPubblico(page)
      await page.clock.install({ time: 0 })
      await apriTiro(page, { seed, modalita: 'punizioni' })
      await page.clock.pauseAt(60_000)
      await expect.poll(() => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(width * 2)

      const scenario = creaScenario('punizioni', mescola(seed, 0))
      const { x } = scenario.partenza
      expect(x < -3 ? 'sinistra' : x > 3 ? 'destra' : 'centro').toBe(zona)
      const p = creaProiezione('punizioni', scenario.partenza, width, scena)
      expect(scenario.barriera.giocatori).toHaveLength(quanti)
      const controlla = async () => {
        for (const [posto, g] of scenario.barriera.giocatori.entries()) {
          // Viso, della carnagione di quel posto, e maglia sopra le mani
          expect(await colore(page, p.proietta({ ...g, y: 1.58 }))).toEqual(VISI[posto])
          expect(await colore(page, p.proietta({ ...g, y: 1.3 }))).toEqual([34, 53, 76])
        }
        const { x: xPortiere } = istantaneaIniziale(scenario).portiere!.centro
        expect(await colore(page, p.proietta({ x: xPortiere, y: 1.94, z: 0 }))).toEqual([255, 217, 184])
        expect(await colore(page, p.proietta({ x: xPortiere, y: 1.3, z: 0 }))).toEqual([255, 197, 61])
      }
      await controlla()
      const ferma = await immagine(page)
      await page.clock.runFor(2000)
      expect((await immagine(page)) === ferma, 'nulla si muove prima del tiro').toBe(true)

      // S9.4: comandi interi, grandi abbastanza, senza scorrere
      for (const id of ['#barra', '#scena', '#pallone', '#tira']) await expect(page.locator(id)).toBeInViewport({ ratio: 1 })
      for (const id of ['#pallone', '#tira']) {
        const r = (await page.locator(id).boundingBox())!
        expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44)
      }
      expect(
        await page.evaluate(() => {
          const d = document.documentElement
          return [d.scrollWidth - d.clientWidth, d.scrollHeight - d.clientHeight]
        }),
      ).toEqual([0, 0])

      await calcia(page, ms, { u, v })
      const letti = await dati(page)
      const atteso = simulaTiro(scenario, { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(ms) })
      await finoAllEsito(page)
      expect(await dati(page)).toMatchObject({
        fase: 'esito', modalita: 'punizioni', esito: atteso.esito, uscita: atteso.uscita ?? '', gol: atteso.esito === 'Gol' ? '1' : '0',
      })
      await expect(page.locator('#esito')).toBeInViewport({ ratio: 1 })
      // Il riquadro sta sotto i piedi della barriera
      const piedi = Math.max(...scenario.barriera.giocatori.map((g) => p.proietta(g).y))
      expect((await page.locator('#esito').boundingBox())!.y).toBeGreaterThan(48 + piedi)
    })
  })
}

test('S7.2 "Barriera" a metà del salto: riquadro, giocatori a terra entro 0,94 s senza scatti, pallone che cade in verticale', async ({ page }) => {
  const SEED = 36
  await apriRegistrando(page, SEED, 'punizioni')
  await calcia(page, 600, { u: -0.4, v: -0.4 })
  const partenza = await page.evaluate(() => {
    ;(window as Finestra).fotogrammi.length = 0
    return performance.now()
  })
  const letti = await dati(page)
  const scenario = creaScenario('punizioni', mescola(SEED, 0))
  const tiro = creaTiro(scenario, { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(600) })
  while (!tiro.finito()) tiro.passo()
  const finale = tiro.istantanea()
  // Il caso voluto: giocatori in alto e pallone fermo in aria, lontano dalla porta
  expect(finale.esito).toBe('Barriera')
  expect(finale.barriera![0]!.y).toBeGreaterThan(0.35)
  expect(finale.pallone.posizione.y).toBeGreaterThan(2)
  expect(finale.pallone.posizione.z).toBeGreaterThan(2)

  await finoAllEsito(page, 20)
  await expect(page.locator('#esito .titolo')).toHaveText('Barriera')
  await expect(page.locator('#esito .frase')).toHaveText('La barriera ha deviato il pallone.')
  await expect(page.locator('#esito .icona')).toHaveCSS('background-color', 'rgb(255, 159, 90)')
  await expect(page.locator('#esito .icona')).toBeVisible()
  await page.clock.runFor(1500)

  const fotogrammi = await page.evaluate(() => (window as Finestra).fotogrammi)
  const p = creaProiezione('punizioni', scenario.partenza, 360, 368)
  const perGiocatore = (secondi: number) =>
    figuraBarriera(piediBarriera(scenario, secondi)!).map((parti) =>
      parti.flatMap(({ contorno }) => contorno),
    )
  const contorni = (secondi: number) =>
    perGiocatore(secondi)
      // Dal giocatore più lontano al più vicino
      .sort((a, b) => a[0]!.z - b[0]!.z)
      .flatMap((punti) => punti.map(p.proietta))
  let inAria = 0
  for (const { t, esito, barriera, contornoBarriera } of fotogrammi) {
    // La scena mostra un passo prima dell'istante reale; l'esito non può tornare indietro dalla fine del tiro
    const secondi = Math.max((t - partenza) / 1000 - DT, esito ? finale.tempo : 0)
    const attesi = contorni(secondi)
    expect(barriera).toHaveLength(attesi.length)
    const scarto = Math.max(...attesi.map((a, i) => Math.hypot(a.x - barriera[i]!.x, a.y - barriera[i]!.y)))
    // In aria l'immagine di ciascuno si sposta tutta insieme e a pixel interi
    const tolleranza = secondi > scenario.barriera.ritardo && secondi < fineSalto(scenario.barriera) ? 0.75 : 0.1
    expect(scarto, `a ${t - partenza} ms`).toBeLessThan(tolleranza)
    // Il bordo che segnala l'esito compare con lui e scende con i giocatori
    const segnale = esito ? perGiocatore(secondi).flat().map(p.proietta) : []
    expect(contornoBarriera).toHaveLength(segnale.length)
    expect(Math.max(0, ...segnale.map((a, i) => Math.hypot(a.x - contornoBarriera[i]!.x, a.y - contornoBarriera[i]!.y)))).toBeLessThan(tolleranza)
    if (esito && (t - partenza) / 1000 - DT < fineSalto(scenario.barriera)) inAria++
  }
  expect(inAria, 'fotogrammi dopo l\'esito con i giocatori in aria').toBeGreaterThan(10)
  const aTerra = contorni(0)
  const primaATerra = fotogrammi.filter((f) => f.t - partenza >= 940 + 17)
  expect(primaATerra.length).toBeGreaterThan(5)
  for (const { barriera } of primaATerra) expect(Math.max(...barriera.map((q, i) => Math.abs(q.y - aTerra[i]!.y)))).toBeLessThan(1e-6)

  // Il pallone scende lungo la verticale fino a terra
  const dopo = fotogrammi.filter((f) => f.esito).map((f) => f.pallone!)
  const { x, z } = finale.pallone.posizione
  const arrivo = p.proietta({ x, y: 0.11, z })
  dopo.forEach((q, i) => {
    expect(q.x).toBeCloseTo(arrivo.x, 6)
    if (i > 0) expect(q.y).toBeGreaterThanOrEqual(dopo[i - 1]!.y)
  })
  expect(arrivo.y - dopo[0]!.y).toBeGreaterThan(50)
  expect(dopo.at(-1)!.y).toBeCloseTo(arrivo.y, 6)

  // Sullo schermo: giallo tutto attorno, da 1,5 a 4,5 px oltre il contorno, e poi più nulla
  const GIALLO = [255, 197, 61]
  const punti = perGiocatore(fineSalto(scenario.barriera)).map((q) => q.map(p.proietta))
  const estremo = (scelta: (...n: number[]) => number, asse: 'x' | 'y', forme = punti) => scelta(...forme.flat().map((q) => q[asse]))
  const [sinistra, destra] = [estremo(Math.min, 'x'), estremo(Math.max, 'x')]
  for (const [x, verso] of [[sinistra, -1], [destra, 1]] as const) {
    // I gomiti sono il punto più largo
    const { y } = punti.flat().find((q) => q.x === x)!
    expect(await colore(page, { x: x + verso * 3, y })).toEqual(GIALLO)
    expect(await colore(page, { x: x + verso * 5.5, y })).not.toEqual(GIALLO)
  }
  for (const giocatore of punti) {
    const cima = estremo(Math.min, 'y', [giocatore])
    const x = giocatore.find((q) => q.y === cima)!.x
    expect(await colore(page, { x, y: cima - 3 })).toEqual(GIALLO)
    expect(await colore(page, { x, y: cima - 5.5 })).not.toEqual(GIALLO)
  }

  // Nel tiro successivo è sparito
  await dopoLEsito(page)
  expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '2' })
  const nuovo = await page.evaluate(() => (window as Finestra).fotogrammi.at(-1)!)
  expect(nuovo.contornoBarriera).toEqual([])
  expect(nuovo.barriera.length).toBeGreaterThan(0)
})

test('S7.2 design §9 con il movimento ridotto, a pallone già fermo, i giocatori finiscono comunque il salto', async ({ page }) => {
  // Senza scia, e con il portiere già fermo da un po', è il salto a tenere viva la scena fino alla fine
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const SEED = 610
  await apriRegistrando(page, SEED, 'punizioni')
  await calcia(page, 900, { u: -0.4, v: 0.6 })
  await finoAllEsito(page, 20)
  expect(await dati(page)).toMatchObject({ esito: 'Barriera' })
  await page.clock.runFor(1000)
  const fotogrammi = await page.evaluate(() => (window as Finestra).fotogrammi)
  const piedi = fotogrammi.map(({ barriera }) => Math.max(...barriera.map((q) => q.y)))
  const alLEsito = fotogrammi.findIndex((f) => f.esito !== '')
  // Il pallone è fermo dall'esito, i giocatori scendono fino a dov'erano prima del tiro
  expect(fotogrammi.at(-1)!.pallone).toEqual(fotogrammi[alLEsito]!.pallone)
  expect(piedi[0]! - piedi[alLEsito]!).toBeGreaterThan(10)
  expect(piedi.at(-1)).toBeCloseTo(piedi[0]!, 6)
})
