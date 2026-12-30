import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import type { Vec3 } from '../../src/comune/tipi'
import { interpola } from '../../src/comune/vettori'
import { DT } from '../../src/fisica/costanti'
import { percentuale, potenzaDopo } from '../../src/gioco/potenza'
import { creaFineTiro } from '../../src/rendering/fine-tiro'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, simulaTiro } from '../../src/simulazione/tiro'
import { apriTiro } from '../supporto/apertura'
import { dito, type PuntoSchermo } from '../supporto/gesti'
import { riconosciFascia, type FinestraFascia } from '../supporto/pubblico'
import { finoAllEsito, prossimoTiro } from '../supporto/serie'
import { MISURE } from '../supporto/misure'

type Disegno = { t: number; x: number; y: number }
type Finestra = FinestraFascia & { palloni: Disegno[]; esitoVisto: number }

/**
 * Orologio fermo e, se indicato, fotogrammi con le durate date, in ms, ripetute in ciclo.
 * Registra dove e quando il gioco disegna il pallone, tranne quando ridisegna solo la fascia del pubblico.
 */
async function prepara(page: Page, durate?: number[]) {
  await page.clock.install({ time: 0 })
  await riconosciFascia(page)
  await page.addInitScript((durate) => {
    const palloni: Disegno[] = []
    ;(window as Finestra).palloni = palloni
    const { arc } = CanvasRenderingContext2D.prototype
    // Il gioco riempie sempre il tracciato corrente, senza argomenti
    const fill = CanvasRenderingContext2D.prototype.fill as (this: CanvasRenderingContext2D) => void
    let ultimo = { x: 0, y: 0 }
    CanvasRenderingContext2D.prototype.arc = function (...a: Parameters<typeof arc>) {
      ultimo = { x: a[0], y: a[1] }
      arc.apply(this, a)
    }
    CanvasRenderingContext2D.prototype.fill = function (this: CanvasRenderingContext2D) {
      if (this.fillStyle === '#f4f6f8' && !(window as Finestra).fascia) palloni.push({ t: performance.now(), ...ultimo })
      fill.call(this)
    }
    if (!durate) return
    let i = 0
    window.requestAnimationFrame = (f) => window.setTimeout(() => f(performance.now()), durate[i++ % durate.length])
    window.cancelAnimationFrame = (id) => window.clearTimeout(id)
  }, durate)
}

async function apri(page: Page, seed = 42) {
  await apriTiro(page, { seed })
  await expect(page.locator('#gioco')).toHaveAttribute('data-fase', 'mira')
}

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
const rettangolo = async (page: Page, selettore: string) => (await page.locator(selettore).boundingBox())!

async function centro(page: Page, selettore: string): Promise<PuntoSchermo> {
  const r = await rettangolo(page, selettore)
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
}

async function tira(page: Page, ms: number, fine?: PuntoSchermo) {
  const p = await centro(page, '#tira')
  const d = dito(page, undefined, '#tira')
  await d.appoggia(p)
  await page.clock.runFor(ms)
  await d.alza(fine ?? p)
}

const COMANDI = [
  { u: 0, v: 0, ms: 360 },
  { u: 0.53, v: 0, ms: 1200 },
  { u: -0.59, v: -0.1, ms: 700 },
  { u: -0.5, v: -0.5, ms: 1500 },
  { u: 0.4, v: -0.6, ms: 2400 + 900 },
  { u: 0, v: 0.7, ms: 120 },
]

const RITMI: Record<string, number[] | undefined> = {
  '60 al secondo': undefined,
  '30 al secondo': [33, 33, 34],
  irregolari: [5, 90, 17, 1, 60, 33],
}

// 24 tiri per ritmo, con i seed da 0 a 23. Ogni test ne fa sei, uno per comando: WebKit su Linux disegna senza
// scheda grafica e in CI i 24 tiri a 60 fotogrammi al secondo, in un test solo, arrivavano al limite di tempo.
const PRIMI_SEED = [0, 6, 12, 18]

for (const [ritmo, durate] of Object.entries(RITMI)) for (const primo of PRIMI_SEED) {
  const ultimo = primo + COMANDI.length - 1
  test(`S7.3 S4.8 tiri con fotogrammi ${ritmo}, seed ${primo}-${ultimo}: esito, durata e posizioni disegnate di simulaTiro`, async ({ page }) => {
    test.setTimeout(120_000)
    await prepara(page, durate)
    await apriTiro(page)
    await page.clock.pauseAt(60_000)
    const p = creaProiezione('rigori', { x: 0, y: 0.11, z: 11 }, 360, 368)
    const esiti = new Set<string>()

    for (let seed = primo; seed <= ultimo; seed++) {
      const { u, v, ms } = COMANDI[seed % COMANDI.length]!
      await apri(page, seed)
      const r = await rettangolo(page, '#pallone')
      const punto = { x: r.x + (r.width / 2) * (1 + u), y: r.y + (r.height / 2) * (1 - v) }
      await dito(page).appoggia(punto)
      await dito(page).alza(punto)
      await tira(page, ms)
      const partenza = await page.evaluate(() => {
        const finestra = window as Finestra
        finestra.palloni.length = 0
        new MutationObserver(() => (finestra.esitoVisto = performance.now())).observe(document.querySelector('#gioco')!, {
          attributeFilter: ['data-esito'],
        })
        return performance.now()
      })
      const letti = await dati(page)
      const caso = `seed ${seed}, ${u} ${v}, ${ms} ms`
      expect(letti, caso).toMatchObject({ fase: 'volo', potenza: String(percentuale(potenzaDopo(ms))) })

      const comando = { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(ms) }
      const scenario = creaScenario('rigori', mescola(seed, 0))
      const previsto = simulaTiro(scenario, comando)
      const fotogramma = Math.max(16, ...(durate ?? []))
      // Fino all'esito, poi fino a un istante prima che si prepari il tiro successivo
      await page.clock.runFor(Math.ceil(previsto.tempo * 1000) + fotogramma + 5)
      expect(await dati(page), caso).toMatchObject({ fase: 'esito', esito: previsto.esito, tiro: '1' })
      await page.clock.runFor(await page.evaluate(() => Math.floor((window as Finestra).esitoVisto + 1999 - performance.now())))
      expect((await dati(page)).fase, caso).toBe('esito')
      esiti.add(previsto.esito)

      const tiro = creaTiro(scenario, comando)
      const passi: Vec3[] = [tiro.istantanea().pallone.posizione]
      while (tiro.istantanea().esito === null) {
        tiro.passo()
        passi.push(tiro.istantanea().pallone.posizione)
      }
      const { palloni, esitoVisto } = await page.evaluate(() => {
        const { palloni, esitoVisto } = window as Finestra
        return { palloni, esitoVisto }
      })
      expect(palloni.filter(({ t }) => t < esitoVisto).length, caso).toBeGreaterThan(5)
      // L'esito compare al primo fotogramma utile
      const ritardo = esitoVisto - partenza - previsto.tempo * 1000
      expect(ritardo, caso).toBeGreaterThan(-1)
      expect(ritardo, caso).toBeLessThanOrEqual(fotogramma + 5)
      // Poi si ridisegna solo per il movimento finale e la scia, che durano al massimo 1,9 s
      expect(palloni.at(-1)!.t - esitoVisto, caso).toBeLessThanOrEqual(1900 + fotogramma + 5)

      const movimento = creaFineTiro(tiro.istantanea(), MISURE)
      palloni.forEach(({ t, x, y }, i) => {
        // Il disegno interpola tra gli ultimi due passi: è indietro di un passo, anche nel movimento finale
        const secondi = Math.max(0, (t - partenza) / 1000 - DT)
        const passo = secondi / DT
        const n = Math.floor(passo)
        const dopo = passi[n + 1]
        const atteso = p.proietta(
          dopo ? interpola(passi[n]!, dopo, passo - n) : movimento.posizione(Math.max(0, secondi - previsto.tempo)),
        )
        expect(Math.hypot(x - atteso.x, y - atteso.y), `${caso}, fotogramma ${i}`).toBeLessThanOrEqual(1)
      })
    }
    expect(esiti.size).toBeGreaterThanOrEqual(3)
  })
}

test('S3.2 S3.3 con fotogrammi molto lenti contano i tempi di pressione e rilascio, anche nel secondo ciclo', async ({ page }) => {
  await prepara(page, [250, 20, 700])
  await apriTiro(page)
  await page.clock.pauseAt(60_000)
  for (const [ms, parte] of [
    [119, false],
    [120, true],
    [500, true],
    [2280, true],
    [2281, false],
    [2519, false],
    [2520, true],
    [3333, true],
    [4680, true],
    [4681, false],
  ] as const) {
    await apri(page)
    await tira(page, ms)
    const attesi = parte ? { fase: 'volo', potenza: String(percentuale(potenzaDopo(ms))) } : { fase: 'mira', potenza: '0' }
    expect(await dati(page), `${ms} ms`).toMatchObject({ ...attesi, tiro: '1' })
    await expect(page.locator('#riga-potenza')).toHaveText(parte ? `Potenza ${attesi.potenza}%` : 'Potenza')
    await expect(page.locator('#tira')).toHaveText(parte ? 'Tira' : 'TiraTiro annullato')
  }
})

test('S7.3 un volo rimasto fermo per una lunga pausa riprende e finisce con lo stesso esito', async ({ page }) => {
  await prepara(page, [16])
  await apriTiro(page)
  await page.clock.pauseAt(60_000)
  await apri(page, 4)
  await tira(page, 360)
  await page.clock.runFor(200)
  // Con la pagina nascosta il browser non dà fotogrammi: il prossimo arriva dopo 20 s
  await page.evaluate(() => {
    const normale = window.requestAnimationFrame
    window.requestAnimationFrame = (f) => {
      window.requestAnimationFrame = normale
      return window.setTimeout(() => f(performance.now()), 20_000)
    }
  })
  await page.clock.runFor(19_900)
  expect(await dati(page)).toMatchObject({ fase: 'volo', esito: '' })
  await page.clock.runFor(200)
  // La pausa vale un solo fotogramma da 0,1 s: il tiro non salta alla fine
  expect(await dati(page)).toMatchObject({ fase: 'volo', esito: '' })
  await finoAllEsito(page)
  const previsto = simulaTiro(creaScenario('rigori', mescola(4, 0)), { u: 0, v: 0, potenza: 0.3 })
  expect(await dati(page)).toMatchObject({ fase: 'esito', esito: previsto.esito })
})

for (const [width, height] of [[320, 568], [360, 640], [390, 844]] as const) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    test('S3.3 il bordo esatto di "Tira" è dentro, un pixel oltre è fuori', async ({ page }) => {
      await prepara(page)
      await apriTiro(page)
      await page.clock.pauseAt(60_000)
      await apri(page)
      const { x, y, width: l, height: a } = await rettangolo(page, '#tira')
      const mezzo = { x: x + l / 2, y: y + a / 2 }
      for (const fuori of [
        { x: x - 1, y: mezzo.y },
        { x: x + l + 1, y: mezzo.y },
        { x: mezzo.x, y: y - 1 },
        { x: mezzo.x, y: y + a + 1 },
      ]) {
        await tira(page, 600, fuori)
        expect((await dati(page)).fase, JSON.stringify(fuori)).toBe('mira')
      }
      for (const bordo of [{ x, y }, { x: x + l, y: y + a }]) {
        await apri(page)
        await tira(page, 600, bordo)
        expect((await dati(page)).fase, JSON.stringify(bordo)).toBe('volo')
      }
    })

    test('S9.4 "Tira" non cambia rettangolo in nessuno stato e i testi ci stanno', async ({ page }) => {
      await prepara(page)
      await apriTiro(page)
      await page.clock.pauseAt(60_000)
      await apri(page)
      const fermo = await rettangolo(page, '#tira')
      await expect(page.locator('#tira')).toBeInViewport({ ratio: 1 })
      const controlla = async (stato: string) => {
        expect(await rettangolo(page, '#tira'), stato).toEqual(fermo)
        const contenuto = await page.locator('#tira .faccia').evaluate((e) => ({
          largo: e.scrollWidth <= e.clientWidth,
          alto: e.scrollHeight <= e.clientHeight,
        }))
        expect(contenuto, stato).toEqual({ largo: true, alto: true })
        expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight), stato).toBe(true)
      }
      const d = dito(page, undefined, '#tira')
      const p = await centro(page, '#tira')
      await controlla('mira')
      await d.appoggia(p)
      await controlla('zona di annullo')
      await page.clock.runFor(1200)
      await controlla('carica al 100%')
      await d.sposta({ x: 5, y: 5 })
      await controlla('dito fuori')
      await d.alza({ x: 5, y: 5 })
      await controlla('annullato')
      await tira(page, 600)
      await controlla('volo')
      await finoAllEsito(page)
      await controlla('esito')
    })
  })
}

test('tocchi reali: due dita su pallone e "Tira", doppio tocco rapido, gesto interrotto, tocchi in volo', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'solo Chromium permette di simulare gesti a tocco reali')
  await prepara(page)
  await apriTiro(page)
  await page.clock.pauseAt(60_000)
  await apri(page)
  const cdp = await page.context().newCDPSession(page)
  const tocca = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', dita: Record<number, PuntoSchermo> = {}) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: Object.entries(dita).map(([id, p]) => ({ ...p, id: Number(id) })),
    })
  const pulsante = await centro(page, '#tira')
  const r = await rettangolo(page, '#pallone')
  const suPallone = (u: number, v: number) => ({ x: r.x + (r.width / 2) * (1 + u), y: r.y + (r.height / 2) * (1 - v) })
  const attendiPunto = async (u: number, v: number) => {
    const letti = await dati(page)
    expect(Number(letti.u)).toBeCloseTo(u, 1)
    expect(Number(letti.v)).toBeCloseTo(v, 1)
  }

  // Un dito trascina il punto, il secondo preme "Tira": non carica, e il punto segue ancora il primo
  await tocca('touchStart', { 1: suPallone(0.3, 0.3) })
  await tocca('touchStart', { 1: suPallone(0.3, 0.3), 2: pulsante })
  await page.clock.runFor(600)
  expect((await dati(page)).fase).toBe('mira')
  await tocca('touchMove', { 1: suPallone(-0.4, 0.2), 2: pulsante })
  await attendiPunto(-0.4, 0.2)
  await tocca('touchEnd')
  expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '1', esito: '' })
  await expect(page.locator('#copia-pallone')).toBeHidden()

  // Doppio tocco rapido: due annulli, niente zoom
  for (let i = 0; i < 2; i++) {
    await tocca('touchStart', { 1: pulsante })
    await page.clock.runFor(40)
    await tocca('touchEnd')
    await page.clock.runFor(60)
    expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '1', potenza: '0' })
    await expect(page.locator('#tira')).toHaveText('TiraTiro annullato')
  }
  expect(await page.evaluate(() => visualViewport!.scale)).toBe(1)

  // Il sistema interrompe la carica
  await tocca('touchStart', { 1: pulsante })
  await page.clock.runFor(600)
  expect((await dati(page)).fase).toBe('carica')
  await tocca('touchCancel')
  expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '1', potenza: '0' })

  // Un secondo dito sul pallone durante la carica non sposta il punto
  await tocca('touchStart', { 1: pulsante })
  await tocca('touchStart', { 1: pulsante, 2: suPallone(0.6, -0.4) })
  await page.clock.runFor(600)
  await tocca('touchMove', { 1: pulsante, 2: suPallone(0.5, 0.5) })
  await attendiPunto(-0.4, 0.2)
  await tocca('touchEnd')
  expect(await dati(page)).toMatchObject({ fase: 'volo', potenza: '50' })

  // In volo i tocchi non fanno nulla
  const { u, v } = await dati(page)
  const previsto = simulaTiro(creaScenario('rigori', mescola(42, 0)), { u: Number(u), v: Number(v), potenza: 0.5 })
  for (const p of [pulsante, suPallone(0.5, -0.5)]) {
    await tocca('touchStart', { 1: p })
    await page.clock.runFor(150)
    await tocca('touchEnd')
    expect(await dati(page)).toMatchObject({ fase: 'volo', potenza: '50', u, v, tiro: '1' })
  }
  await finoAllEsito(page)
  // A esito mostrato il pallone da colpire non risponde
  await tocca('touchStart', { 1: suPallone(0.5, -0.5) })
  await page.clock.runFor(600)
  await tocca('touchEnd')
  expect(await dati(page)).toMatchObject({ fase: 'esito', esito: previsto.esito, u, v, potenza: '50', tiro: '1' })
  // Nemmeno "Tira": il nuovo rigore si prepara da solo
  await tocca('touchStart', { 1: pulsante })
  await page.clock.runFor(200)
  await tocca('touchEnd')
  expect(await dati(page)).toMatchObject({ fase: 'esito', tiro: '1' })
  await prossimoTiro(page)
  expect(await dati(page)).toMatchObject({ esito: '', u: '0', v: '0', potenza: '0', tiro: '2' })
})
