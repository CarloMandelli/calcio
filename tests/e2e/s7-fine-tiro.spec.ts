import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { interpola } from '../../src/comune/vettori'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaFineTiro, visibili, type Situazione } from '../../src/rendering/fine-tiro'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro } from '../../src/simulazione/tiro'
import { dito } from '../supporto/gesti'
import { MISURE } from '../supporto/misure'

const PARTENZA = { x: 0, y: 0.11, z: 11 }
const DT = 1 / 240

const FORMATI = [
  { width: 360, height: 640, scena: 368 },
  { width: 390, height: 844, scena: 540 },
]

type Tiro = { nome: string; situazione: Situazione; rete: boolean; seed: number; u: number; v: number; ms: number }
const GOL: Tiro = { nome: 'gol rasoterra', situazione: 'A', rete: true, seed: 0, u: 0.5, v: 0.2, ms: 1200 }
const TIRI: Tiro[] = [
  GOL,
  { nome: 'gol alto', situazione: 'A', rete: true, seed: 2, u: -0.75, v: -0.27, ms: 1200 },
  { nome: 'gol dopo un palo', situazione: 'A', rete: true, seed: 2, u: 0.78, v: -0.1, ms: 150 },
  { nome: 'gol che non arriva alla rete', situazione: 'A', rete: false, seed: 12, u: 0.4, v: -0.5, ms: 360 },
  { nome: 'fuori sopra la traversa', situazione: 'B', rete: false, seed: 0, u: 0.4, v: -0.5, ms: 900 },
  { nome: 'palo oltre la traversa', situazione: 'B', rete: false, seed: 2, u: 0.4, v: -0.5, ms: 600 },
  { nome: 'parata sopra la traversa', situazione: 'B', rete: false, seed: 4, u: 0.65, v: -0.4, ms: 900 },
  { nome: 'parata a lato', situazione: 'B', rete: false, seed: 287, u: 0.672, v: -0.434, ms: 838 },
  { nome: 'palo che torna in campo', situazione: 'C', rete: false, seed: 2, u: 0.7, v: -0.38, ms: 900 },
  { nome: 'parata respinta', situazione: 'C', rete: false, seed: 0, u: 0.5, v: 0.2, ms: 360 },
  { nome: 'parata trattenuta', situazione: 'D', rete: false, seed: 3748714503, u: 0.4, v: -0.6, ms: 360 },
]

type Punto = { x: number; y: number }
/** Ciò che il gioco ha disegnato in un fotogramma. */
type Fotogramma = { t: number; esito: string; pallone: Punto | null; ombra: Punto | null; rete: string; portiere: string; scia: number }
type Finestra = typeof window & { fotogrammi: Fotogramma[]; esitoVisto: number }

/** Orologio fermo e registrazione dei disegni sul canvas, riconosciuti dal colore. */
async function apri(page: Page, seed: number) {
  await page.clock.install({ time: 0 })
  await page.addInitScript(() => {
    const finestra = window as Finestra
    finestra.fotogrammi = []
    let tracciato: Punto[] = []
    let arco: Punto | null = null
    const c = CanvasRenderingContext2D.prototype
    const { createLinearGradient, beginPath, moveTo, lineTo, arc, stroke } = c
    const fill = c.fill as (this: CanvasRenderingContext2D) => void
    const ultimo = () => finestra.fotogrammi.at(-1)!
    c.createLinearGradient = function (...a) {
      const esito = document.querySelector<HTMLElement>('#gioco')?.dataset.esito ?? ''
      finestra.fotogrammi.push({ t: performance.now(), esito, pallone: null, ombra: null, rete: '', portiere: '', scia: 0 })
      return createLinearGradient.apply(this, a)
    }
    c.beginPath = function () {
      tracciato = []
      beginPath.call(this)
    }
    c.moveTo = function (x, y) {
      tracciato.push({ x, y })
      moveTo.call(this, x, y)
    }
    c.lineTo = function (x, y) {
      tracciato.push({ x, y })
      lineTo.call(this, x, y)
    }
    c.arc = function (...a) {
      arco = { x: a[0], y: a[1] }
      arc.apply(this, a)
    }
    c.fill = function (this: CanvasRenderingContext2D) {
      const n = tracciato.length
      if (this.fillStyle === '#f4f6f8') ultimo().pallone = arco
      if (this.fillStyle === '#0b2a16' && n > 0) {
        const media = (asse: 'x' | 'y') => tracciato.reduce((s, q) => s + q[asse], 0) / n
        ultimo().ombra = { x: media('x'), y: media('y') }
      }
      if (this.fillStyle === '#ffc53d') ultimo().portiere += JSON.stringify(tracciato)
      if (this.fillStyle === '#ffffff' && this.globalAlpha < 1) ultimo().scia++
      fill.call(this)
    } as typeof c.fill
    c.stroke = function (this: CanvasRenderingContext2D) {
      if (this.strokeStyle === '#afc1d4') ultimo().rete = JSON.stringify(tracciato)
      ;(stroke as (this: CanvasRenderingContext2D) => void).call(this)
    } as typeof c.stroke
  })
  await page.goto(`./?seed=${seed}`)
  await page.clock.pauseAt(60_000)
  await expect.poll(() => page.evaluate(() => (window as Finestra).fotogrammi.length)).toBeGreaterThan(0)
}

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
const immagine = (page: Page) => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())
const quantiDisegni = (page: Page) => page.evaluate(() => (window as Finestra).fotogrammi.length)

/** Tira e dà il tiro simulato, il movimento atteso e l'istante della partenza. */
async function tira(page: Page, { u, v, ms, seed, situazione }: Tiro, indice = 0) {
  const pallone = (await page.locator('#pallone').boundingBox())!
  const punto = { x: pallone.x + (pallone.width / 2) * (1 + u), y: pallone.y + (pallone.height / 2) * (1 - v) }
  await dito(page).appoggia(punto)
  await dito(page).alza(punto)
  const r = (await page.locator('#tira').boundingBox())!
  const centro = { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  const d = dito(page, undefined, '#tira')
  await d.appoggia(centro)
  await page.clock.runFor(ms)
  await d.alza(centro)
  const partenza = await page.evaluate(() => {
    const finestra = window as Finestra
    finestra.fotogrammi.length = 0
    new MutationObserver(() => (finestra.esitoVisto ??= performance.now())).observe(document.querySelector('#gioco')!, {
      attributeFilter: ['data-esito'],
    })
    return performance.now()
  })
  const letti = await dati(page)
  const comando = { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(ms) }
  const tiro = creaTiro(creaScenario('rigori', mescola(seed, indice)), comando)
  while (tiro.istantanea().esito === null) tiro.passo()
  const finale = tiro.istantanea()
  const movimento = creaFineTiro(finale, MISURE)
  expect(movimento.situazione).toBe(situazione)
  return { finale, movimento, partenza, comando }
}

/** Fino a `ms` dopo la fine della simulazione. */
const finoA = (page: Page, tempo: number, ms: number) => page.clock.runFor(Math.round(tempo * 1000 + ms))

async function registrati(page: Page) {
  return page.evaluate(() => {
    const { fotogrammi, esitoVisto } = window as Finestra
    return { fotogrammi, esitoVisto }
  })
}

const distanza = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y)

for (const { width, height, scena } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    for (const caso of TIRI) {
      test(`S7.1 S7.2 S7.3 ${caso.nome}: situazione ${caso.situazione}`, async ({ page }) => {
        await apri(page, caso.seed)
        const { finale, movimento, partenza } = await tira(page, caso)
        await finoA(page, finale.tempo, 2000)
        const ferma = await immagine(page)
        const disegni = await quantiDisegni(page)
        await page.clock.runFor(3000)
        expect((await immagine(page)) === ferma, 'scena ferma da 2 s dopo l\'esito').toBe(true)
        expect(await quantiDisegni(page)).toBe(disegni)

        // data-esito appena la simulazione finisce, con il riquadro
        const { fotogrammi, esitoVisto } = await registrati(page)
        expect((await dati(page)).esito).toBe(finale.esito)
        await expect(page.locator('#esito .titolo')).toBeVisible()
        const ritardo = esitoVisto - partenza - finale.tempo * 1000
        expect(ritardo).toBeGreaterThan(-1)
        expect(ritardo).toBeLessThanOrEqual(21)

        const p = creaProiezione('rigori', PARTENZA, width, scena)
        const alto = p.proietta({ x: -3.78, y: 2.56, z: 0 })
        const basso = p.proietta({ x: 3.78, y: 0, z: 0 })
        const inPorta = ({ x, y }: Punto) => x >= alto.x && x <= basso.x && y >= alto.y && y <= basso.y
        const dopo = fotogrammi.filter((f) => f.esito !== '')
        expect(dopo.length).toBeGreaterThan(20)
        const reteFerma = fotogrammi[0]!.rete
        const portiere = dopo[0]!.portiere
        const mossi: number[] = []
        for (const f of dopo) {
          const t = Math.max(0, (f.t - partenza) / 1000 - DT - finale.tempo)
          const attesi = visibili(movimento, t, p, MISURE)
          // Ai bordi delle regole basta un millisecondo di differenza
          if ([-0.002, 0.002].every((e) => visibili(movimento, Math.max(0, t + e), p, MISURE).pallone === attesi.pallone)) {
            expect(f.pallone !== null, `pallone disegnato a ${t}`).toBe(attesi.pallone)
          }
          if (f.pallone) expect(distanza(f.pallone, p.proietta(movimento.posizione(t))), `pallone a ${t}`).toBeLessThan(1)
          if (caso.situazione === 'B') {
            for (const q of [f.pallone, f.ombra]) if (q) expect(inPorta(q), `in porta a ${t}`).toBe(false)
          }
          if (caso.situazione === 'D') expect(f.pallone).toEqual(dopo[0]!.pallone)
          expect(f.portiere === portiere, `portiere a ${t}`).toBe(true)
          if (f.rete !== reteFerma) mossi.push(t)
        }
        expect(fotogrammi.filter((f) => f.esito === '').every((f) => f.rete === reteFerma)).toBe(true)

        // La rete si muove per 400 ms da quando il pallone la tocca, più o meno un fotogramma
        expect(movimento.toccoRete !== null).toBe(caso.rete)
        if (movimento.toccoRete) {
          const { tempo } = movimento.toccoRete
          expect(mossi[0]!).toBeGreaterThanOrEqual(tempo - 0.002)
          expect(mossi[0]!).toBeLessThan(tempo + 0.02)
          expect(mossi.at(-1)!).toBeLessThan(tempo + 0.402)
          expect(mossi.at(-1)!).toBeGreaterThan(tempo + 0.38)
        } else expect(mossi).toEqual([])
      })
    }
  })
}

test('S7.2 D16: un pallone tornato in campo e ancora in aria sparisce a 1,5 s, poi la scena è ferma', async ({ page }) => {
  await apri(page, 0)
  const { finale, movimento, partenza } = await tira(page, {
    nome: 'palo che torna in campo, alto',
    situazione: 'C',
    rete: false,
    seed: 0,
    u: 0,
    v: -0.35,
    ms: 1120,
  })
  expect(finale.esito).toBe('Palo')
  expect(movimento.posizione(1.5).y, 'a 1,5 s è ancora in aria').toBeGreaterThan(1)

  await finoA(page, finale.tempo, 2000)
  expect((await dati(page)).esito).toBe('Palo')
  const ferma = await immagine(page)
  await page.clock.runFor(1000)
  expect((await immagine(page)) === ferma, 'scena ferma da 2 s dopo l\'esito').toBe(true)

  const dopo = (await registrati(page)).fotogrammi
    .filter((f) => f.esito !== '')
    .map((f) => ({ ...f, secondi: (f.t - partenza) / 1000 - DT - finale.tempo }))
  // Attorno a 1,5 s basta un millisecondo di differenza
  const prima = dopo.filter((f) => f.secondi < 1.498)
  const poi = dopo.filter((f) => f.secondi > 1.502)
  expect(prima.at(-1)!.secondi).toBeGreaterThan(1.45)
  expect(poi.length).toBeGreaterThan(0)
  for (const f of prima) expect(f.pallone && f.ombra, `pallone e ombra a ${f.secondi}`).not.toBeNull()
  for (const f of poi) expect([f.pallone, f.ombra], `pallone e ombra a ${f.secondi}`).toEqual([null, null])
})

test('il passaggio dal volo al movimento finale non ha scatti', async ({ page }) => {
  await apri(page, GOL.seed)
  const { finale } = await tira(page, GOL)
  await finoA(page, finale.tempo, 60)
  const { fotogrammi } = await registrati(page)
  const primo = fotogrammi.findIndex((f) => f.esito !== '')
  // Passo per passo, attorno all'esito: ogni spostamento è simile al precedente
  const velocita = (i: number) => {
    const [a, b] = [fotogrammi[i - 1]!, fotogrammi[i]!]
    return distanza(a.pallone!, b.pallone!) / (b.t - a.t)
  }
  for (let i = primo - 1; i <= primo + 1; i++) {
    const rapporto = velocita(i) / velocita(i - 1)
    expect(rapporto, `fotogramma ${i - primo}`).toBeGreaterThan(0.75)
    expect(rapporto, `fotogramma ${i - primo}`).toBeLessThan(1.25)
  }
})

for (const ms of [20, 200, 900]) {
  test(`D15 "Riprova" ${ms} ms dopo l'esito interrompe il movimento`, async ({ page }) => {
    await apri(page, GOL.seed)
    const iniziale = await immagine(page)
    const reteIniziale = (await registrati(page)).fotogrammi.at(-1)!.rete
    const { finale } = await tira(page, GOL)
    await finoA(page, finale.tempo, ms)
    expect((await dati(page)).fase).toBe('esito')
    await page.locator('#riprova').tap()
    expect((await dati(page)).fase).toBe('mira')
    expect((await immagine(page)) === iniziale).toBe(true)
    const disegni = await quantiDisegni(page)
    await page.clock.runFor(2500)
    expect(await quantiDisegni(page), 'nessun ciclo rimasto acceso').toBe(disegni)
    expect((await immagine(page)) === iniziale).toBe(true)

    // Il tiro dopo parte dal dischetto con la rete ferma
    const { comando, partenza } = await tira(page, { ...GOL, u: 0, v: -0.2, ms: 900 }, 1)
    await page.clock.runFor(100)
    const { fotogrammi } = await registrati(page)
    const p = creaProiezione('rigori', PARTENZA, 360, 368)
    const tiro = creaTiro(creaScenario('rigori', mescola(GOL.seed, 1)), comando)
    const passi = [tiro.istantanea().pallone.posizione]
    for (let i = 0; i < 30; i++) {
      tiro.passo()
      passi.push(tiro.istantanea().pallone.posizione)
    }
    expect(fotogrammi.length).toBeGreaterThan(3)
    for (const f of fotogrammi) {
      const n = Math.max(0, (f.t - partenza) / 1000 / DT - 1)
      const atteso = p.proietta(interpola(passi[Math.floor(n)]!, passi[Math.floor(n) + 1]!, n % 1))
      expect(distanza(f.pallone!, atteso)).toBeLessThan(1)
    }
    expect(fotogrammi.every((f) => f.rete === reteIniziale)).toBe(true)
  })
}

test('pagina nascosta durante il movimento finale: al rientro riprende da dov\'era e finisce', async ({ page }) => {
  await apri(page, 2)
  const alto = TIRI[1]!
  const { finale, movimento } = await tira(page, alto)
  await finoA(page, finale.tempo, 300)
  // Con la pagina nascosta il browser non dà fotogrammi: il prossimo arriva dopo 20 s
  await page.evaluate(() => {
    const normale = window.requestAnimationFrame
    window.requestAnimationFrame = (f) => {
      window.requestAnimationFrame = normale
      return window.setTimeout(() => f(performance.now()), 20_000)
    }
  })
  await page.clock.runFor(19_900)
  const { pallone: prima, t: fermo } = (await registrati(page)).fotogrammi.at(-1)!
  await page.clock.runFor(200)
  const { fotogrammi } = await registrati(page)
  const ripresa = fotogrammi.findIndex((f) => f.t > fermo + 1000)
  // La pausa vale un solo fotogramma da 0,1 s
  const p = creaProiezione('rigori', PARTENZA, 360, 368)
  expect(distanza(prima!, fotogrammi[ripresa]!.pallone!)).toBeLessThan(15)
  expect(distanza(fotogrammi[ripresa]!.pallone!, p.proietta(movimento.posizione(1.5)))).toBeGreaterThan(10)
  await page.clock.runFor(2000)
  const ultimo = (await registrati(page)).fotogrammi.at(-1)!
  expect(distanza(ultimo.pallone!, p.proietta(movimento.posizione(1.5)))).toBeLessThan(0.01)
  expect(ultimo.rete).toBe(fotogrammi[0]!.rete)
  expect(await dati(page)).toMatchObject({ fase: 'esito', esito: 'Gol' })
})

test.describe('movimento ridotto', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  test('niente onda né scia, ma il pallone completa il movimento', async ({ page }) => {
    await apri(page, GOL.seed)
    const { finale, movimento } = await tira(page, GOL)
    await finoA(page, finale.tempo, 2000)
    const { fotogrammi } = await registrati(page)
    expect(movimento.toccoRete).not.toBeNull()
    expect(new Set(fotogrammi.map((f) => f.rete)).size).toBe(1)
    expect(fotogrammi.every((f) => f.scia === 0)).toBe(true)
    const p = creaProiezione('rigori', PARTENZA, 360, 368)
    expect(distanza(fotogrammi.at(-1)!.pallone!, p.proietta(movimento.posizione(1.5)))).toBeLessThan(0.01)
    const dopo = fotogrammi.filter((f) => f.esito !== '')
    expect(new Set(dopo.map((f) => `${f.pallone!.x} ${f.pallone!.y}`)).size).toBeGreaterThan(3)
  })
})

test('con il movimento normale la scia segue il pallone dopo l\'esito e poi si spegne', async ({ page }) => {
  await apri(page, 2)
  const { finale } = await tira(page, TIRI[1]!)
  await finoA(page, finale.tempo, 2000)
  const dopo = (await registrati(page)).fotogrammi.filter((f) => f.esito !== '')
  // A 0,6 s i punti del volo sono spariti: ciò che si vede è del movimento finale
  const tardi = dopo.filter((f) => f.t - dopo[0]!.t > 600 && f.t - dopo[0]!.t < 700)
  expect(tardi.length).toBeGreaterThan(0)
  expect(tardi.every((f) => f.scia > 0)).toBe(true)
  expect(dopo.at(-1)!.scia).toBe(0)
})
