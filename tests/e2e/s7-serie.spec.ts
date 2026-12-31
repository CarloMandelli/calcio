import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import type { Esito } from '../../src/comune/tipi'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { simulaTiro } from '../../src/simulazione/tiro'
import { apriTiro } from '../supporto/apertura'
import { dito } from '../supporto/gesti'
import { registraProblemi } from '../supporto/problemi'
import { ridisegniMassimi, senzaPubblico } from '../supporto/pubblico'
import { ATTESA, calcia, dopoLEsito, DOPPIO_TOCCO, finoAllaFine, finoAllEsito, finoAllUltimoEsito, FOTOGRAMMA_RADO, fotogrammiRadi, prossimoTiro, traRigiocaE } from '../supporto/serie'

/** Con questo seed ognuno dei primi sei tiri, dal centro, può essere gol oppure no: dipende dalla potenza. */
const SEED = 2959
const FORMATI = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 390, height: 844 },
]
const SERIE: { gol: number; esiti: ('Gol' | 'altro')[] }[] = [
  { gol: 0, esiti: ['altro', 'altro', 'altro', 'altro', 'altro'] },
  { gol: 3, esiti: ['Gol', 'altro', 'Gol', 'Gol', 'altro'] },
  { gol: 5, esiti: ['Gol', 'Gol', 'Gol', 'Gol', 'Gol'] },
]

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
const immagine = (page: Page) => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())

async function apri(page: Page, seed = SEED) {
  await page.clock.install({ time: 0 })
  await apriTiro(page, { seed })
  await page.clock.pauseAt(60_000)
  await scenaLarga(page, page.viewportSize()!.width)
}

/** La scena è stata ridisegnata alla larghezza indicata. */
const scenaLarga = (page: Page, larghezza: number) =>
  expect.poll(() => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(larghezza * 2)

async function ruota(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height })
  await scenaLarga(page, width)
  await expect(page.locator('#ruota-telefono')).toBeVisible({ visible: width > height })
}

/** Quanto premere, con il punto al centro, perché il tiro con quell'indice sia un gol oppure no. */
function pressionePer(indice: number, voluto: 'Gol' | 'altro'): { ms: number; esito: Esito } {
  for (let ms = 240; ms <= 1200; ms += 40) {
    const comando = { u: 0, v: 0, potenza: potenzaDopo(ms) }
    const { esito } = simulaTiro(creaScenario('rigori', mescola(SEED, indice)), comando)
    if ((esito === 'Gol') === (voluto === 'Gol')) return { ms, esito }
  }
  throw new Error(`Nessun tiro "${voluto}" con indice ${indice}`)
}

/**
 * S7.5 S9.4: numero del tiro e gol sono giusti, interi sullo schermo e non coperti, e la pagina non scorre. Legge tutto
 * in una volta: una serie intera chiama questa funzione 26 volte e in CI ogni richiesta a WebKit costa.
 */
async function controllaBarra(page: Page, fase: string, tiro: number, gol: number) {
  const letto = await page.evaluate(() => {
    const d = document.documentElement
    return {
      dati: { ...document.querySelector<HTMLElement>('#gioco')!.dataset },
      scritte: [...document.querySelectorAll('#barra p')].map((e) => {
        const { left, top, right, bottom } = e.getBoundingClientRect()
        // Il centro e i quattro angoli, appena dentro: scoperti e non tagliati
        const punti = [[(left + right) / 2, (top + bottom) / 2], ...[left + 1, right - 1].flatMap((x) => [[x, top + 1], [x, bottom - 1]])]
        return {
          testo: e.textContent,
          intera: right > left && bottom > top && left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight,
          scoperta: punti.every(([x, y]) => document.elementFromPoint(x!, y!) === e),
        }
      }),
      scorrimento: [d.scrollWidth - d.clientWidth, d.scrollHeight - d.clientHeight],
    }
  })
  expect(letto.dati).toMatchObject({ fase, tiro: String(tiro), gol: String(gol) })
  expect(letto.scritte, `barra in ${fase}`).toEqual(
    [`Tiro ${tiro} di 5`, `Gol ${gol}`].map((testo) => ({ testo, intera: true, scoperta: true })),
  )
  expect(letto.scorrimento).toEqual([0, 0])
}

const scorrimento = (page: Page) =>
  page.evaluate(() => {
    const d = document.documentElement
    return [d.scrollWidth - d.clientWidth, d.scrollHeight - d.clientHeight]
  })

for (const { width, height } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    for (const { gol: totale, esiti } of SERIE) {
      test(`S7.4 S7.5 S7.6 S7.7 S9.4 S10.1 S10.2 S10.3 S13.5 una serie da ${totale} gol, dal primo tiro a "Rigioca"`, async ({ page, baseURL }) => {
        // La serie non si può dividere: fotogrammi radi e il doppio del limite predefinito
        test.setTimeout(60_000)
        const problemi = registraProblemi(page, new URL(baseURL!).host)
        await senzaPubblico(page)
        await apri(page)
        await fotogrammiRadi(page)
        const scenaIniziale = await immagine(page)
        let gol = 0
        for (const [indice, voluto] of esiti.entries()) {
          const tiro = indice + 1
          await controllaBarra(page, 'mira', tiro, gol)
          // Un tiro annullato non conta
          const { d, p } = { d: dito(page, undefined, '#tira'), p: (await page.locator('#tira').boundingBox())! }
          const centro = { x: p.x + p.width / 2, y: p.y + p.height / 2 }
          await d.appoggia(centro)
          await page.clock.runFor(60)
          await controllaBarra(page, 'carica', tiro, gol)
          await d.alza(centro)
          await controllaBarra(page, 'mira', tiro, gol)

          const { ms, esito } = pressionePer(indice, voluto)
          await calcia(page, ms)
          await controllaBarra(page, 'volo', tiro, gol)
          await finoAllEsito(page, 20)
          if (esito === 'Gol') gol++
          expect((await dati(page)).esito).toBe(esito)
          await controllaBarra(page, 'esito', tiro, gol)
          await expect(page.getByText('Riprova')).toHaveCount(0)

          // finoAllEsito arriva 0-20 ms dopo la comparsa; il tiro nuovo al primo fotogramma utile
          await page.clock.runFor(ATTESA - 20)
          expect((await dati(page)).fase).toBe('esito')
          await page.clock.runFor(20 + FOTOGRAMMA_RADO)
          expect((await dati(page)).fase).toBe(tiro < 5 ? 'mira' : 'fine')
          await expect(page.locator('#esito')).toBeEmpty()
          expect(await dati(page)).toMatchObject({ esito: '', uscita: '', potenza: '0', u: '0', v: '0' })
        }

        expect(gol).toBe(totale)
        expect(await dati(page)).toMatchObject({ fase: 'fine', tiro: '5', gol: String(totale) })
        const titolo = page.getByRole('heading', { level: 1 })
        await expect(titolo).toHaveText('Serie finita')
        const risultato = page.getByText(`${totale} su 5`, { exact: true })
        await expect(page.getByRole('button')).toHaveText(['Rigioca', 'Cambia modalità'])
        const rigioca = page.getByRole('button', { name: 'Rigioca', exact: true })
        const cambia = page.getByRole('button', { name: 'Cambia modalità', exact: true })
        for (const elemento of [titolo, risultato, page.getByText('Rigori', { exact: true }).last(), rigioca, cambia]) {
          await expect(elemento).toBeInViewport({ ratio: 1 })
        }
        await expect(titolo).toHaveCSS('font-size', '24px')
        await expect(risultato).toHaveCSS('font-size', '72px')
        expect(await rigioca.boundingBox()).toEqual({ x: 16, y: height - 24 - 56 - 12 - 56, width: width - 32, height: 56 })
        expect(await cambia.boundingBox()).toEqual({ x: 16, y: height - 24 - 56, width: width - 32, height: 56 })
        expect(await scorrimento(page)).toEqual([0, 0])
        for (const nascosto of ['#barra p', '#scena', '#tira', '#pallone', '#esito']) {
          await expect(page.locator(nascosto).first()).toBeHidden()
        }

        await rigioca.tap()
        await controllaBarra(page, 'mira', 1, 0)
        expect(await dati(page)).toMatchObject({ modalita: 'rigori', seed: String(SEED), esito: '', u: '0', v: '0' })
        await expect(page.locator('#fine')).toBeHidden()
        await expect(page.locator('#tira')).toBeEnabled()
        expect((await immagine(page)) === scenaIniziale, 'scena senza residui, stesso prato').toBe(true)
        expect(problemi).toEqual([])
      })
    }
  })
}

test('S7.4 S7.7 la seconda serie usa seed nuovi e conta da zero', async ({ page }) => {
  await apri(page)
  await finoAllUltimoEsito(page)
  await prossimoTiro(page)
  const { ms } = pressionePer(5, 'Gol')
  await calcia(page, ms)
  await finoAllEsito(page)
  expect(await dati(page)).toMatchObject({ esito: 'Gol', tiro: '1', gol: '1' })
})

test('S9.3 ruotando prima del tiro numero e gol restano; a esito mostrato l\'attesa aspetta il ritorno', async ({ page }) => {
  await apri(page)
  await calcia(page, pressionePer(0, 'Gol').ms)
  await finoAllEsito(page, 20)
  await prossimoTiro(page)
  const prima = await dati(page)
  expect(prima).toMatchObject({ fase: 'mira', tiro: '2', gol: '1' })
  await ruota(page, 640, 360)
  await page.clock.runFor(5000)
  await ruota(page, 360, 640)
  expect(await dati(page)).toEqual(prima)
  await controllaBarra(page, 'mira', 2, 1)

  // Metà attesa, rotazione lunga, poi l'altra metà
  await calcia(page, pressionePer(1, 'Gol').ms)
  await finoAllEsito(page, 20)
  await page.clock.runFor(1000)
  await ruota(page, 640, 360)
  await page.clock.runFor(10_000)
  expect(await dati(page)).toMatchObject({ fase: 'esito', tiro: '2', gol: '2' })
  await ruota(page, 360, 640)
  await controllaBarra(page, 'esito', 2, 2)
  await page.clock.runFor(900)
  expect((await dati(page)).fase).toBe('esito')
  await page.clock.runFor(200)
  await controllaBarra(page, 'mira', 3, 2)
})

test('S9.3 S9.4 ruotando sulla fine serie il velo la copre e al ritorno il risultato è lo stesso', async ({ page }) => {
  await apri(page)
  await finoAllaFine(page)
  const prima = await dati(page)
  const r = (await page.locator('#rigioca').boundingBox())!
  await ruota(page, 640, 360)
  await expect(page.locator('#ruota-telefono h1')).toBeFocused()
  // Tocchi e tasti sul velo, dove sotto c'è "Rigioca"
  const sotto = (await page.locator('#rigioca').boundingBox())!
  await page.touchscreen.tap(sotto.x + sotto.width / 2, sotto.y + sotto.height / 2)
  for (const tasto of ['Tab', 'Enter', 'Space']) await page.keyboard.press(tasto)
  await page.clock.runFor(5000)
  expect(await dati(page)).toEqual(prima)

  await ruota(page, 360, 640)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Serie finita')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  expect(await dati(page)).toEqual(prima)
  expect(await page.locator('#rigioca').boundingBox()).toEqual(r)
  await page.locator('#rigioca').tap()
  await controllaBarra(page, 'mira', 1, 0)
})

test('S7.6 un dito rimasto sul pallone o su "Tira" dall\'esito non tocca il tiro successivo', async ({ page }) => {
  await apri(page)
  const pallone = (await page.locator('#pallone').boundingBox())!
  const tira = (await page.locator('#tira').boundingBox())!
  const suPallone = { x: pallone.x + pallone.width * 0.7, y: pallone.y + pallone.height * 0.3 }
  const suTira = { x: tira.x + tira.width / 2, y: tira.y + tira.height / 2 }
  for (const [comando, p] of [['#pallone', suPallone], ['#azione', suTira]] as const) {
    await calcia(page, 360)
    await finoAllEsito(page)
    const d = dito(page, undefined, comando)
    await d.appoggia(p)
    await dopoLEsito(page)
    await d.sposta({ x: p.x - 5, y: p.y + 5 })
    await page.clock.runFor(600)
    const atteso = { fase: 'mira', u: '0', v: '0', potenza: '0' }
    expect(await dati(page), comando).toMatchObject(atteso)
    await expect(page.locator('#copia-pallone')).toBeHidden()
    await d.alza(p)
    expect(await dati(page), comando).toMatchObject(atteso)
  }
  // Un gesto nuovo risponde subito
  await calcia(page, 600, { u: 0.4, v: -0.2 })
  expect(Number((await dati(page)).u)).toBeCloseTo(0.4, 1)
})

test('S7.7 doppio tocco su "Rigioca", sopra il pallone: il punto resta al centro e parte una serie sola', async ({ page }) => {
  await apri(page)
  await finoAllaFine(page)
  await page.clock.runFor(1000)
  const p = await traRigiocaE(page, '#pallone')
  await page.touchscreen.tap(p.x, p.y)
  await page.clock.runFor(120)
  await page.touchscreen.tap(p.x, p.y)
  expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '1', gol: '0', u: '0', v: '0' })
  await expect(page.locator('#effetto')).toHaveText('Tocca il pallone')
  // Un tocco dopo la pausa vale
  await page.clock.runFor(DOPPIO_TOCCO)
  await page.touchscreen.tap(p.x, p.y)
  expect(Number((await dati(page)).v)).toBeGreaterThan(0.2)
})

test('S7.7 S15.8 S15.18 a serie finita e dopo "Rigioca" non resta acceso nulla', async ({ page }) => {
  await page.addInitScript(() => {
    const conti = { fotogrammi: 0, timer: 0, dissolvenze: 0, ascoltatori: 0 }
    Object.assign(window, { conti })
    const { addEventListener } = EventTarget.prototype
    EventTarget.prototype.addEventListener = function (...a: Parameters<typeof addEventListener>) {
      conti.ascoltatori++
      addEventListener.apply(this, a)
    }
    const { animate } = Element.prototype
    Element.prototype.animate = function (...a: Parameters<typeof animate>) {
      conti.dissolvenze++
      return animate.apply(this, a)
    }
  })
  await apri(page)
  // Dopo l'orologio simulato, che sostituisce le stesse funzioni
  await page.evaluate(() => {
    const { conti } = window as unknown as { conti: Record<string, number> }
    const { requestAnimationFrame: fotogramma, setTimeout: timer } = window
    window.requestAnimationFrame = (f) => (conti.fotogrammi!++, fotogramma.call(window, f))
    window.setTimeout = ((...a: Parameters<typeof timer>) => (conti.timer!++, timer.apply(window, a))) as typeof timer
  })
  const conti = () => page.evaluate(() => ({ ...(window as unknown as { conti: Record<string, number> }).conti }))
  const elementi = () => page.locator('#gioco *').count()
  const { ascoltatori } = await conti()
  expect(ascoltatori).toBeGreaterThan(0)
  const elementiIniziali = await elementi()
  // L'ultimo è un gol: finita la serie, anche l'esultanza del pubblico deve fermarsi (S15.8)
  await finoAllUltimoEsito(page, pressionePer(4, 'Gol').ms)
  expect((await dati(page)).esito).toBe('Gol')
  await dopoLEsito(page)
  const finita = await conti()
  expect(finita.ascoltatori, 'cinque tiri non aggiungono ascoltatori').toBe(ascoltatori)
  expect(await elementi(), 'né elementi').toBe(elementiIniziali)
  // I fotogrammi radi passano da setTimeout
  expect(finita.fotogrammi! + finita.timer!).toBeGreaterThan(100)
  expect(finita.dissolvenze, 'una per ogni tiro preparato dopo un esito').toBe(4)
  const fine = await dati(page)
  await page.clock.runFor(10_000)
  expect(await dati(page)).toEqual(fine)
  expect(await conti()).toEqual(finita)

  await page.locator('#rigioca').tap()
  const nuova = await dati(page)
  // In mira si muove solo il pubblico, 12 volte al secondo: un timer e un fotogramma ciascuna, senza crescere nel tempo
  let prima = finita
  for (let i = 0; i < 2; i++) {
    await page.clock.runFor(5000)
    const { fotogrammi, timer, ...altro } = await conti()
    for (const [nome, quanti] of [['fotogrammi', fotogrammi! - prima.fotogrammi!], ['timer', timer! - prima.timer!]] as const) {
      expect(quanti, nome).toBeGreaterThan(40)
      expect(quanti, nome).toBeLessThanOrEqual(ridisegniMassimi(5000))
    }
    // "Rigioca" non aggiunge ascoltatori
    expect(altro).toEqual({ dissolvenze: finita.dissolvenze, ascoltatori: finita.ascoltatori })
    prima = await conti()
  }
  expect(await dati(page)).toEqual(nuova)
  expect(await elementi()).toBe(elementiIniziali)
})

/** Cinque punizioni da zone diverse con questo seed, e la prima della serie successiva. */
const PUNIZIONI = {
  seed: 99,
  tiri: [
    { u: -0.2, v: 0, ms: 480, gol: true },
    { u: 0.8, v: -0.3, ms: 240, gol: false },
    { u: -0.4, v: 0.3, ms: 900, gol: true },
    { u: 0, v: -0.8, ms: 1200, gol: false },
    { u: -0.2, v: -0.3, ms: 480, gol: true },
  ],
}

test('S7.4 S7.7 S10.1 S10.2 S10.3 una serie intera di punizioni: cinque tiri, punteggio giusto, "Rigioca" ne apre un\'altra', async ({ page, baseURL }) => {
  test.setTimeout(60_000)
  const problemi = registraProblemi(page, new URL(baseURL!).host)
  const { seed, tiri } = PUNIZIONI
  await page.clock.install({ time: 0 })
  await apriTiro(page, { seed, modalita: 'punizioni' })
  await page.clock.pauseAt(60_000)
  await scenaLarga(page, 360)
  await fotogrammiRadi(page)
  let gol = 0
  for (const [indice, { u, v, ms, gol: voluto }] of tiri.entries()) {
    const tiro = indice + 1
    await controllaBarra(page, 'mira', tiro, gol)
    await calcia(page, ms, { u, v })
    const letti = await dati(page)
    const comando = { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(ms) }
    const atteso = simulaTiro(creaScenario('punizioni', mescola(seed, indice)), comando)
    expect(atteso.esito === 'Gol', `tiro ${tiro}: ${atteso.esito}`).toBe(voluto)
    await finoAllEsito(page, 20)
    if (voluto) gol++
    expect(await dati(page)).toMatchObject({ modalita: 'punizioni', esito: atteso.esito, uscita: atteso.uscita ?? '' })
    await controllaBarra(page, 'esito', tiro, gol)
    await dopoLEsito(page, 20)
  }
  expect(gol).toBe(3)
  expect(await dati(page)).toMatchObject({ fase: 'fine', modalita: 'punizioni', tiro: '5', gol: '3' })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Serie finita')
  await expect(page.getByText('3 su 5', { exact: true })).toBeInViewport({ ratio: 1 })
  await expect(page.locator('#fine').getByText('Punizioni', { exact: true })).toBeInViewport({ ratio: 1 })

  await page.locator('#rigioca').tap()
  await controllaBarra(page, 'mira', 1, 0)
  expect(await dati(page)).toMatchObject({ modalita: 'punizioni', seed: String(seed), esito: '', uscita: '', u: '0', v: '0' })
  // Una punizione nuova, non la prima di prima: i giocatori sono dove li mette il seed successivo
  const { partenza, barriera } = creaScenario('punizioni', mescola(seed, tiri.length))
  const p = creaProiezione('punizioni', partenza, 360, 368)
  const teste = barriera.giocatori.map((g) => p.proietta({ ...g, y: 1.58 }))
  // Una lettura sola: con più letture Chromium scrive un avviso in console, che qui conta come problema
  const colori = await page.locator('#scena').evaluate((e, punti) => {
    const { width, height } = e as HTMLCanvasElement
    const { data } = (e as HTMLCanvasElement).getContext('2d')!.getImageData(0, 0, width, height)
    return punti.map(({ x, y }) => {
      const i = 4 * (Math.round(y * 2) * width + Math.round(x * 2))
      return [...data.slice(i, i + 3)]
    })
  }, teste)
  expect(colori.length).toBeGreaterThan(0)
  // Al viso di ciascuno: sempre gli stessi giocatori al loro posto (S17.5)
  expect(colori).toEqual([[240, 195, 160], [255, 217, 184], [138, 90, 60], [217, 164, 124]].slice(0, colori.length))
  expect(problemi).toEqual([])
})
