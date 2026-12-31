import { expect, test, type Page } from '@playwright/test'
import { fineSalto } from '../../src/avversari/barriera'
import { mescola } from '../../src/comune/casuale'
import type { Modalita } from '../../src/comune/tipi'
import { potenzaDopo } from '../../src/gioco/potenza'
import { TINTE_PORTIERE } from '../../src/rendering/aspetto-figure'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { istantaneaIniziale, piediBarriera } from '../../src/simulazione/tiro'
import { apriTiro } from '../supporto/apertura'
import { campioni, coloreIn, figureViste, leggiScena, type Colore } from '../supporto/figure'
import { tiroMostrato } from '../supporto/movimento'
import { senzaPubblico } from '../supporto/pubblico'
import { dalContorno, dentroIlContorno, type Punto } from '../supporto/sagome'
import { calcia } from '../supporto/serie'

const DT = 1 / 240
const componenti = (esadecimale: string) => [1, 3, 5].map((i) => parseInt(esadecimale.slice(i, i + 2), 16)) as Colore
const scarto = (a: Colore, b: Colore) => Math.max(...a.map((c, i) => Math.abs(c - b[i]!)))
const immagine = (page: Page) => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())

async function apri(page: Page, seed: number, modalita: Modalita, larghezza: number) {
  await senzaPubblico(page)
  await page.clock.install({ time: 0 })
  await apriTiro(page, { seed, modalita })
  await page.clock.pauseAt(60_000)
  await expect.poll(() => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(larghezza * 2)
}

/** Calcia e dà il tiro atteso, più una funzione che porta l'orologio all'istante `s` e dà quello che la scena mostra. */
async function tira(page: Page, seed: number, modalita: Modalita, { u, v, ms }: { u: number; v: number; ms: number }, ridotto = false) {
  await calcia(page, ms, { u, v })
  const letti = await page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
  const scenario = creaScenario(modalita as 'punizioni', mescola(seed, 0))
  const tiro = tiroMostrato(scenario, { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(ms) }, { ridotto })
  const partenza = await page.evaluate(() => performance.now())
  await page.evaluate(() => {
    const c = CanvasRenderingContext2D.prototype
    const crea = c.createLinearGradient
    c.createLinearGradient = function (...a) {
      if (this.canvas.id === 'scena') Object.assign(window, { ultimoDisegno: performance.now() })
      return crea.apply(this, a)
    }
  })
  let trascorsi = 0
  const vaiA = async (s: number) => {
    const ms = Math.round(1000 * s)
    await page.clock.runFor(ms - trascorsi)
    trascorsi = ms
    // La scena mostra un passo prima dell'istante dell'ultimo fotogramma
    return ((await page.evaluate(() => (window as unknown as { ultimoDisegno: number }).ultimoDisegno)) - partenza) / 1000 - DT
  }
  return { ...tiro, scenario, vaiA }
}

// S16 ha otto pose: qui quelle che `s17-figure` non guarda, ognuna in un formato diverso
for (const { nome, modalita, seed, u, v, ms, width, height, scena, ridotto } of [
  { nome: 'raccolta da terra', modalita: 'rigori', seed: 1, u: 0, v: 0, ms: 700, width: 320, height: 568, scena: 320, ridotto: false },
  { nome: 'presa, caduta e rialzata', modalita: 'punizioni', seed: 5, u: 0.3, v: 0.1, ms: 540, width: 430, height: 932, scena: 628, ridotto: false },
  { nome: 'presa, caduta e rialzata', modalita: 'rigori', seed: 26, u: -0.5, v: -0.4, ms: 700, width: 360, height: 640, scena: 368, ridotto: false },
  { nome: 'presa con il movimento ridotto', modalita: 'rigori', seed: 26, u: -0.5, v: -0.4, ms: 700, width: 390, height: 844, scena: 540, ridotto: true },
] as const) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height }, contextOptions: { reducedMotion: ridotto ? 'reduce' : 'no-preference' } })

    test(`S17.8 ${modalita}, ${nome}: capelli, pelle e divisa hanno le stesse tinte in ogni posa`, async ({ page }) => {
      await apri(page, seed, modalita, width)
      const { portiere: m, corpo, pallone, scenario, vaiA } = await tira(page, seed, modalita, { u, v, ms }, ridotto)
      expect(m.presa).not.toBeNull()
      const p = creaProiezione(modalita, scenario.partenza, width, scena)
      const istanti: [string, number][] = []
      if (m.aTerra === null) istanti.push(['chinato', m.stacco + 0.25], ['si raddrizza', (m.stacco + 0.25 + m.fine) / 2])
      else istanti.push(['in caduta', (m.stacco + m.aTerra) / 2], ['a terra', m.aTerra + 0.05])
      if (m.inizioRialzata !== null) for (const quota of [0.3, 0.55, 0.8]) istanti.push([`rialzata ${quota}`, m.inizioRialzata + quota * (m.fine - m.inizioRialzata)])
      istanti.push(['alla fine', m.esito + 1.95])
      expect(m.inizioRialzata === null, 'si rialza solo chi è caduto, senza movimento ridotto').toBe(ridotto || m.aTerra === null)

      for (const [posa, istante] of istanti) {
        const t = await vaiA(istante)
        const q = p.proietta(pallone(t))
        const raggio = 0.11 * p.scala(pallone(t)) + 2
        const letti = campioni(figureViste(p, corpo(t)), (z) => Math.hypot(z.x - q.x, z.y - q.y) < raggio)
        const vista = await leggiScena(page)
        for (const { parte, materiale, inOmbra, punto } of letti) {
          const colore = coloreIn(vista, punto)
          expect(scarto(colore, componenti(TINTE_PORTIERE[materiale][inOmbra ? 1 : 0])), `${posa}, ${parte}${inOmbra ? ' in ombra' : ''}: ${colore}`).toBeLessThanOrEqual(3)
        }
        const visti = new Set(letti.map(({ materiale }) => materiale))
        for (const materiale of ['maglia', 'pantaloncini', 'calzettoni', 'pelle', 'capelli'] as const) expect(visti, posa).toContain(materiale)
      }
      expect(await page.locator('#gioco').getAttribute('data-esito')).toBe('Parata')
    })
  })
}

for (const { width, height, scena } of [
  { width: 320, height: 568, scena: 320 },
  { width: 390, height: 844, scena: 540 },
]) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    test('S6.6 S17.5 nel salto i giocatori sono gli stessi pixel che a terra, solo più in alto, e seguono la simulazione entro mezzo pixel', async ({ page }) => {
      const seed = 1954
      await apri(page, seed, 'punizioni', width)
      const scenario = creaScenario('punizioni', mescola(seed, 0))
      const p = creaProiezione('punizioni', scenario.partenza, width, scena)
      const { barriera } = scenario
      const aTerra = piediBarriera(scenario, 0)!
      const figure = figureViste(p, istantaneaIniziale(scenario).portiere!, aTerra)
      // Tutti i pixel pieni di ogni giocatore, comprese le linee tra un pezzo e l'altro: una copia sfocata le cambierebbe
      const punti = figure.flatMap(({ chi, pezzi }, n) => {
        if (chi === 'portiere') return []
        const davanti = figure.slice(n + 1).flatMap((f) => f.pezzi)
        const vertici = pezzi.flatMap(({ contorno }) => contorno)
        const [xs, ys] = [vertici.map(({ x }) => x), vertici.map(({ y }) => y)]
        const trovati: { chi: number; punto: Punto }[] = []
        for (let x = Math.floor(Math.min(...xs)) + 0.25; x < Math.max(...xs); x += 0.5)
          for (let y = Math.floor(Math.min(...ys)) + 0.25; y < Math.max(...ys); y += 0.5) {
            const punto = { x, y }
            if (!pezzi.some((z) => dentroIlContorno(punto, z.contorno) && dalContorno(punto, z.contorno) > 0.5)) continue
            if (davanti.some((z) => dentroIlContorno(punto, z.contorno) || dalContorno(punto, z.contorno) < 2.5)) continue
            trovati.push({ chi, punto })
          }
        return trovati
      })
      expect(new Set(punti.map(({ chi }) => chi)).size).toBe(4)
      expect(punti.length).toBeGreaterThan(1500)
      const prima = await leggiScena(page)
      const { vaiA } = await tira(page, seed, 'punizioni', { u: 0.4, v: 0.5, ms: 300 })
      let massimo = 0
      for (const quota of [0.1, 0.25, 0.5, 0.75, 0.9]) {
        const t = await vaiA(barriera.ritardo + quota * (fineSalto(barriera) - barriera.ritardo))
        const vista = await leggiScena(page)
        const piedi = piediBarriera(scenario, t)!
        // In pixel della scena, che ha densità 2
        const su = aTerra.map((q, posto) => Math.round(2 * (p.proietta(q).y - p.proietta(piedi[posto]!).y)))
        massimo = Math.max(massimo, ...su)
        const diversi = punti.filter(({ chi, punto }) => scarto(coloreIn(vista, { x: punto.x, y: punto.y - su[chi]! / 2 }), coloreIn(prima, punto)) > 0)
        expect(diversi.length, `pixel diversi su ${punti.length}, quota ${quota}`).toBe(0)
      }
      expect(massimo).toBeGreaterThan(20)
    })
  })
}

for (const { zona, seed } of [{ zona: 'sinistra', seed: 3445 }, { zona: 'centro', seed: 1954 }, { zona: 'destra', seed: 99 }])
  test(`S17.5 punizione da ${zona}: dopo la rotazione del telefono barriera e portiere sono identici`, async ({ page }) => {
    await apri(page, seed, 'punizioni', 360)
    const prima = await immagine(page)
    for (const [width, height] of [[640, 360], [360, 640]] as const) {
      await page.setViewportSize({ width, height })
      await expect.poll(() => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(width * 2)
      await expect(page.locator('#ruota-telefono')).toBeVisible({ visible: width > height })
      await page.clock.runFor(100)
    }
    expect((await immagine(page)) === prima, 'stessa scena').toBe(true)
  })
