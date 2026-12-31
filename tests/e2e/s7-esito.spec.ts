import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, simulaTiro } from '../../src/simulazione/tiro'
import { apriTiro } from '../supporto/apertura'
import { dito, type PuntoSchermo } from '../supporto/gesti'
import { tiroMostrato } from '../supporto/movimento'
import { riconosciFascia, ridisegniMassimi, senzaPubblico, type FinestraFascia } from '../supporto/pubblico'
import { ATTESA, dopoLEsito, DOPPIO_TOCCO, finoAllaFine, finoAllEsito, finoAllUltimoEsito, prossimoTiro, traRigiocaE } from '../supporto/serie'

const PARTENZA = { x: 0, y: 0.11, z: 11 }

const ESITI = [
  { esito: 'Gol', titolo: 'Gol!', frase: 'Il pallone è in rete.', fondo: 'rgb(91, 227, 138)', seed: 4, u: 0, v: 0, ms: 360 },
  { esito: 'Parata', titolo: 'Parata', frase: 'Il portiere ha bloccato il pallone.', fondo: 'rgb(255, 197, 61)', seed: 1, u: 0, v: 0, ms: 360 },
  { esito: 'Parata', titolo: 'Parata', frase: 'Il portiere ha deviato il pallone.', fondo: 'rgb(255, 197, 61)', seed: 0, u: 0.4, v: -0.2, ms: 600 },
  { esito: 'Palo', titolo: 'Palo', frase: 'Il pallone ha colpito il palo o la traversa.', fondo: 'rgb(255, 255, 255)', seed: 68, u: 0, v: 0, ms: 360 },
  { esito: 'Fuori', titolo: 'Fuori', frase: 'Sopra la traversa.', fondo: 'rgb(175, 193, 212)', seed: 1, u: -0.5, v: -0.5, ms: 1500 },
] as const

const FORMATI = [
  { width: 360, height: 640, scena: 368, pannello: 224, tira: { x: 200, y: 488, width: 144, height: 136 } },
  { width: 390, height: 844, scena: 540, pannello: 256, tira: { x: 232, y: 660, width: 142, height: 168 } },
]

/** Orologio fermo: il tempo del gioco passa solo con `runFor`. */
async function apri(page: Page, seed: number) {
  await page.clock.install({ time: 0 })
  await apriTiro(page, { seed })
  await page.clock.pauseAt(60_000)
}

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
const rettangolo = async (page: Page, selettore: string) => (await page.locator(selettore).boundingBox())!
const immagine = (page: Page) => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())

async function centro(page: Page, selettore: string): Promise<PuntoSchermo> {
  const r = await rettangolo(page, selettore)
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
}

async function scegliPunto(page: Page, u: number, v: number) {
  const r = await rettangolo(page, '#pallone')
  const p = { x: r.x + (r.width / 2) * (1 + u), y: r.y + (r.height / 2) * (1 - v) }
  await dito(page).appoggia(p)
  await dito(page).alza(p)
}

async function tira(page: Page, ms: number) {
  const p = await centro(page, '#tira')
  const d = dito(page, undefined, '#tira')
  await d.appoggia(p)
  await page.clock.runFor(ms)
  await d.alza(p)
}

async function colore(page: Page, { x, y }: PuntoSchermo) {
  return page.locator('#scena').evaluate(
    (e, { x, y }) => {
      const c = e as HTMLCanvasElement
      const scala = c.width / c.clientWidth
      return [...c.getContext('2d')!.getImageData(Math.floor(x * scala), Math.floor(y * scala), 1, 1).data.slice(0, 3)]
    },
    { x, y },
  )
}

for (const { width, height, scena, pannello, tira: misure } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    for (const { esito, titolo, frase, fondo, seed, u, v, ms } of ESITI) {
      test(`S7.2 S7.3 S9.4 ${esito}, "${frase}": riquadro con titolo, frase, icona e segnale; resta 2 s`, async ({ page }) => {
        await apri(page, seed)
        const riquadro = page.getByRole('status')
        await expect(riquadro).toHaveAttribute('id', 'esito')
        await expect(riquadro).toBeEmpty()
        const fermo = await rettangolo(page, '#tira')
        if (u !== 0 || v !== 0) await scegliPunto(page, u, v)
        await tira(page, ms)

        // Il riquadro e data-esito cambiano nello stesso momento, entro 6 s. Vicino all'esito le letture sono ogni 10 ms:
        // più sotto serve sapere quando è comparso
        const { portiere } = tiroMostrato(creaScenario('rigori', mescola(seed, 0)), await comandoLetto(page, ms))
        let trascorsi = 0
        for (let passo = 50; trascorsi <= 6000; trascorsi += passo) {
          const letti = await page.evaluate(() => ({
            esito: document.querySelector<HTMLElement>('#gioco')!.dataset.esito,
            uscita: document.querySelector<HTMLElement>('#gioco')!.dataset.uscita,
            testo: document.querySelector('#esito')!.textContent!.trim(),
            gol: document.querySelector<HTMLElement>('#gioco')!.dataset.gol,
          }))
          expect(letti.testo !== '').toBe(letti.esito !== '')
          expect(letti.gol).toBe(letti.esito === 'Gol' ? '1' : '0')
          expect(letti.uscita).toBe(letti.esito === 'Fuori' ? 'sopra' : '')
          if (letti.esito) break
          passo = trascorsi + 50 < portiere.esito * 1000 ? 50 : 10
          await page.clock.runFor(passo)
        }
        expect(trascorsi).toBeLessThanOrEqual(6000)
        expect(await dati(page)).toMatchObject({ fase: 'esito', esito, tiro: '1', gol: esito === 'Gol' ? '1' : '0' })

        const controlla = async () => {
          await expect(riquadro.locator('.titolo')).toHaveText(titolo)
          await expect(riquadro.locator('.frase')).toHaveText(frase)
          await expect(riquadro.locator('svg')).toHaveCSS('background-color', fondo)
          await expect(riquadro).toBeInViewport({ ratio: 1 })
        }
        await controlla()
        const attese = { x: 16, y: 48 + scena - 12 - 104, width: width - 32, height: 104 }
        const misurato = await rettangolo(page, '#esito')
        for (const lato of ['x', 'y', 'width', 'height'] as const) {
          expect(Math.abs(misurato[lato] - attese[lato]), lato).toBeLessThanOrEqual(1)
        }
        const icona = await rettangolo(page, '#esito svg')
        expect([icona.width, icona.height]).toEqual([56, 56])
        // I testi stanno nel riquadro, la frase al massimo su due righe
        expect((await rettangolo(page, '#esito .frase')).height).toBeLessThanOrEqual(41)
        expect(await riquadro.evaluate((e) => e.scrollHeight <= e.clientHeight && e.scrollWidth <= e.clientWidth)).toBe(true)

        // "Tira" resta al suo posto, disattivato; "Riprova" non esiste più
        await expect(page.getByRole('button')).toHaveCount(1)
        const pulsante = page.getByRole('button', { name: 'Tira', exact: true })
        await expect(pulsante).toBeInViewport({ ratio: 1 })
        await expect(pulsante).toBeDisabled()
        expect(await rettangolo(page, '#tira')).toEqual(fermo)
        for (const lato of ['x', 'y', 'width', 'height'] as const) {
          expect(Math.abs(fermo[lato] - misure[lato]), lato).toBeLessThanOrEqual(2)
        }
        expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true)
        expect(height - 48 - scena).toBe(pannello)

        // Segnali nella scena, a pallone e scia fermi
        await page.clock.runFor(1950)
        const p = creaProiezione('rigori', PARTENZA, width, scena)
        const palo = await colore(page, p.proietta({ x: -3.72, y: 1.2, z: 0 }))
        expect(palo).toEqual(esito === 'Palo' ? [255, 197, 61] : [255, 255, 255])
        // Il portiere si è rialzato. Di fianco alle gambe, 2,5 px oltre il bordo della capsula: più su ci sono le mani
        const { da, a, raggio } = portiere.portiere(portiere.fine).capsula
        const l = Math.hypot(a.x - da.x, a.y - da.y)
        const fianco = p.proietta({ x: da.x + (a.x - da.x) * 0.2, y: da.y + (a.y - da.y) * 0.2, z: 0 })
        const scarto = raggio * p.scala({ x: 0, y: 0, z: 0 }) + 2.5
        const contorno = await colore(page, { x: fianco.x - ((a.y - da.y) / l) * scarto, y: fianco.y - ((a.x - da.x) / l) * scarto })
        if (esito === 'Parata') expect(contorno).toEqual([255, 255, 255])
        else expect(contorno).not.toEqual([255, 255, 255])

        // 1980-1990 ms dopo la comparsa c'è ancora, 40 ms dopo no
        await page.clock.runFor(30)
        await controlla()
        expect(await dati(page)).toMatchObject({ fase: 'esito', esito })
        await page.clock.runFor(40)
        expect((await dati(page)).fase).toBe('mira')
        await expect(riquadro).toBeEmpty()
        await expect(pulsante).toBeEnabled()
      })
    }
  })
}

async function comandoLetto(page: Page, ms: number) {
  const { u, v } = await dati(page)
  return { u: Number(u), v: Number(v), potenza: potenzaDopo(ms) }
}

// Dodici tiri, tre per test, tutti nella prima serie: il passaggio da "Rigioca" è in s7-serie.
for (const [gruppo, seed] of [42, 44, 45, 43].entries()) test(`S2.3 S7.6 tre tiri di seguito, seed ${seed}: ogni nuovo tiro riporta all'inizio con il seed successivo, senza accumuli`, async ({ page }) => {
  test.setTimeout(60_000)
  await page.clock.install({ time: 0 })
  await senzaPubblico(page)
  await riconosciFascia(page)
  await page.addInitScript(() => {
    // Disegni di tutta la scena e, a parte, della sola fascia del pubblico
    const conti = { ascoltatori: 0, disegni: 0, fasce: 0 }
    Object.assign(window, { conti })
    const { addEventListener } = EventTarget.prototype
    EventTarget.prototype.addEventListener = function (...a: Parameters<typeof addEventListener>) {
      conti.ascoltatori++
      addEventListener.apply(this, a)
    }
    // La sfumatura del cielo si crea una volta per disegno della scena
    const { createLinearGradient } = CanvasRenderingContext2D.prototype
    CanvasRenderingContext2D.prototype.createLinearGradient = function (...a) {
      conti[(window as FinestraFascia).fascia ? 'fasce' : 'disegni']++
      return createLinearGradient.apply(this, a)
    }
  })
  await apriTiro(page, { seed })
  await page.clock.pauseAt(60_000)
  const conti = () => page.evaluate(() => ({ ...(window as unknown as { conti: { ascoltatori: number; disegni: number; fasce: number } }).conti }))
  await scegliPunto(page, 0, 0)
  await expect.poll(async () => (await conti()).disegni).toBeGreaterThan(0)
  const stato = async () => ({
    dati: await dati(page),
    scena: await immagine(page),
    testi: await page.locator('#gioco').innerText(),
    pallone: await page.locator('#pallone').getAttribute('aria-label'),
    segno: await centro(page, '#segno'),
  })
  // Il primo tocco è solo vicino al centro: i valori esatti si confrontano dopo il primo nuovo tiro
  const { scena: scenaIniziale } = await stato()
  let iniziale: Awaited<ReturnType<typeof stato>> | undefined
  const { ascoltatori } = await conti()
  const elementi = await page.locator('#gioco *').count()
  const esiti = new Set<string>()
  let gol = 0

  for (let indice = 0; indice < 3; indice++) {
    const comando = gruppo * 3 + indice
    const [u, v, ms] = [[0, 0, 360], [0.5, -0.4, 700], [-0.5, -0.5, 1500], [0, 0.3, 1000]][comando % 4] as [number, number, number]
    await scegliPunto(page, u, v)
    // Un tiro annullato non consuma il seed
    if (comando % 3 === 1) {
      await tira(page, 60)
      expect((await dati(page)).fase).toBe('mira')
    }
    await tira(page, ms)
    const previsto = simulaTiro(creaScenario('rigori', mescola(seed, indice)), await comandoLetto(page, ms))
    const prima = (await conti()).disegni
    await page.clock.runFor(200)
    // Un solo ciclo di disegno: al massimo un fotogramma ogni 16 ms
    expect((await conti()).disegni - prima, `tiro ${indice}`).toBeLessThanOrEqual(14)
    await finoAllEsito(page)
    expect(await dati(page), `tiro ${indice}`).toMatchObject({ esito: previsto.esito, uscita: previsto.uscita ?? '' })
    esiti.add(previsto.esito)
    if (previsto.esito === 'Gol') gol++

    await prossimoTiro(page)
    const { testi, ...dopo } = await stato()
    const tiro = String(indice + 2)
    expect(testi).toContain(`Tiro ${tiro} di 5`)
    expect(testi).toContain(`Gol ${gol}`)
    expect(dopo.dati).toEqual({
      fase: 'mira', modalita: 'rigori', seed: String(seed), tiro, gol: String(gol), esito: '', uscita: '', potenza: '0', u: '0', v: '0',
    })
    expect(dopo.scena === scenaIniziale, `scena dopo il tiro ${indice}`).toBe(true)
    // Numero e gol sono già controllati: tutto il resto è uguale a ogni tiro
    const resto = {
      ...dopo,
      dati: { ...dopo.dati, tiro: '', gol: '' },
      testi: testi.replace(/Tiro \d/, 'Tiro').replace(/Gol \d/, 'Gol'),
    }
    iniziale ??= resto
    expect(resto).toEqual(iniziale)
    await expect(page.locator('#tira')).toBeEnabled()

    // Fermo: si muove solo il pubblico, al suo ritmo, e nessun altro ciclo di disegno è rimasto acceso
    const { disegni, fasce } = await conti()
    await page.clock.runFor(1000)
    const poi = await conti()
    expect(poi).toMatchObject({ ascoltatori, disegni })
    expect(poi.fasce - fasce).toBeGreaterThan(6)
    expect(poi.fasce - fasce).toBeLessThanOrEqual(ridisegniMassimi(1000))
    expect(await immagine(page) === scenaIniziale).toBe(true)
  }
  expect(await page.locator('#gioco *').count()).toBe(elementi)
  expect(esiti.size).toBeGreaterThanOrEqual(2)
})

test.describe('320 × 568 con un carattere di sistema largo', () => {
  test.use({ viewport: { width: 320, height: 568 }, screen: { width: 320, height: 568 } })

  test('S3.3 i testi non allargano il rettangolo di "Tira", nemmeno a esito mostrato', async ({ page }) => {
    await apri(page, 4)
    const fermo = await rettangolo(page, '#tira')
    await page.addStyleTag({ content: '#azione .faccia { letter-spacing: 6px }' })
    const p = await centro(page, '#tira')
    const d = dito(page, undefined, '#tira')
    expect(await rettangolo(page, '#tira')).toEqual(fermo)
    await d.appoggia(p)
    await d.sposta({ x: 5, y: 5 })
    await expect(page.locator('#tira .scritta')).toHaveText('Annulla')
    expect(await rettangolo(page, '#tira')).toEqual(fermo)
    await d.alza({ x: 5, y: 5 })
    await tira(page, 360)
    await finoAllEsito(page)
    expect(await rettangolo(page, '#tira')).toEqual(fermo)
  })
})

test('al tiro successivo, se il pallone non è mai stato toccato, torna l\'invito', async ({ page }) => {
  await apri(page, 4)
  await tira(page, 360)
  await finoAllEsito(page)
  await expect(page.locator('#effetto')).toHaveText('Va al centro, basso')
  await prossimoTiro(page)
  await expect(page.locator('#effetto')).toHaveText('Tocca il pallone')
  await expect(page.locator('#tira')).toHaveText('TiraTieni premuto')
  await expect(page.locator('#riga-potenza')).toHaveText('Potenza')
})

test('doppio tocco su "Rigioca": il secondo tocco, anche tenuto, non carica né annulla; dopo una pausa "Tira" risponde', async ({ page }) => {
  await apri(page, 4)
  await finoAllaFine(page)
  await page.clock.runFor(1000)
  const { d, p } = { d: dito(page, undefined, '#tira'), p: await traRigiocaE(page, '#tira') }
  await page.touchscreen.tap(p.x, p.y)
  expect((await dati(page)).fase).toBe('mira')
  await page.clock.runFor(120)
  await d.appoggia(p)
  await page.clock.runFor(600)
  expect((await dati(page)).fase).toBe('mira')
  await d.alza(p)
  expect(await dati(page)).toMatchObject({ fase: 'mira', potenza: '0' })
  await expect(page.locator('#tira')).toHaveText('TiraTieni premuto')

  // Subito dopo un tocco ignorato è ancora la stessa raffica (design §2)
  await d.appoggia(p)
  await page.clock.runFor(600)
  await d.alza(p)
  expect(await dati(page)).toMatchObject({ fase: 'mira', potenza: '0' })
  // Dopo la pausa vale
  await page.clock.runFor(DOPPIO_TOCCO)
  await d.appoggia(p)
  await page.clock.runFor(600)
  await d.alza(p)
  expect(await dati(page)).toMatchObject({ fase: 'volo', potenza: '50' })
})

test('"Tira" risponde 300 ms dopo "Rigioca"', async ({ page }) => {
  await apri(page, 4)
  await finoAllaFine(page)
  await page.clock.runFor(1000)
  await page.locator('#rigioca').tap()
  await page.clock.runFor(DOPPIO_TOCCO)
  await tira(page, 600)
  expect(await dati(page)).toMatchObject({ fase: 'volo', potenza: '50' })
})

// Ogni caso arriva alla fine di una serie, cinque tiri: un test per caso.
test('un tocco iniziato a esito mostrato non salta la fine serie', async ({ page }) => {
  await apri(page, 4)
  const sotto = dito(page, undefined, '#gioco')
  const clic = () => page.locator('#rigioca').dispatchEvent('click')
  await finoAllUltimoEsito(page)
  // Dito appoggiato durante l'esito e alzato a serie finita
  const p = await centro(page, '#tira')
  await sotto.appoggia(p)
  await dopoLEsito(page)
  await sotto.alza(p)
  await clic()
  expect((await dati(page)).fase).toBe('fine')
  // I tocchi che seguono subito sono ancora la stessa raffica (design §2), quello dopo una pausa no
  for (const [pausa, fase] of [[100, 'fine'], [100, 'fine'], [DOPPIO_TOCCO, 'mira']] as const) {
    await page.clock.runFor(pausa)
    await sotto.appoggia(p)
    await sotto.alza(p)
    await clic()
    expect((await dati(page)).fase).toBe(fase)
  }
})

test('il secondo tocco di un doppio tocco, con il primo a esito mostrato, non salta la fine serie', async ({ page }) => {
  await apri(page, 4)
  await finoAllUltimoEsito(page)
  const sopra = await centro(page, '#tira')
  // finoAllUltimoEsito arriva 0-20 ms dopo la comparsa
  await page.clock.runFor(ATTESA - 100)
  expect((await dati(page)).fase).toBe('esito')
  await page.touchscreen.tap(sopra.x, sopra.y)
  await page.clock.runFor(150)
  expect((await dati(page)).fase).toBe('fine')
  const q = await traRigiocaE(page, '#tira')
  // Il terzo segue subito il secondo: è ancora la stessa raffica (design §2)
  for (let i = 0; i < 2; i++) {
    await page.touchscreen.tap(q.x, q.y)
    expect((await dati(page)).fase).toBe('fine')
  }
  await page.clock.runFor(DOPPIO_TOCCO)
  await page.touchscreen.tap(q.x, q.y)
  expect((await dati(page)).fase).toBe('mira')
})

test('senza tocchi durante l\'esito "Rigioca" vale appena compare', async ({ page }) => {
  await apri(page, 4)
  await finoAllaFine(page)
  await page.locator('#rigioca').tap()
  expect((await dati(page)).fase).toBe('mira')
})

test('tocchi reali: tenere premuto in volo fino all\'esito non salta il riquadro', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'solo Chromium permette di simulare gesti a tocco reali')
  await apri(page, 4)
  const cdp = await page.context().newCDPSession(page)
  const p = await centro(page, '#tira')
  const tocca = (type: 'touchStart' | 'touchEnd') =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchStart' ? [p] : [] })
  await tira(page, 360)
  await tocca('touchStart')
  await finoAllEsito(page)
  await tocca('touchEnd')
  // Il clic, se il browser lo genera, arriva poco dopo il rilascio
  await page.waitForTimeout(100)
  expect((await dati(page)).fase).toBe('esito')
  // Nemmeno un tocco nuovo abbrevia l'attesa
  await page.clock.runFor(400)
  await tocca('touchStart')
  await tocca('touchEnd')
  await page.waitForTimeout(100)
  expect(await dati(page)).toMatchObject({ fase: 'esito', tiro: '1' })
  await prossimoTiro(page)
  expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '2' })
})

test('"Rigioca" funziona anche da tastiera', async ({ page }) => {
  await apri(page, 4)
  await finoAllaFine(page)
  await page.clock.runFor(400)
  await page.locator('#rigioca').focus()
  await page.keyboard.press('Enter')
  expect((await dati(page)).fase).toBe('mira')
})

/** Registra le dissolvenze avviate dal codice, che durano meno di una lettura del test. */
async function registraDissolvenze(page: Page) {
  await page.addInitScript(() => {
    const dissolvenze: unknown[] = []
    Object.assign(window, { dissolvenze })
    const { animate } = Element.prototype
    Element.prototype.animate = function (...a: Parameters<typeof animate>) {
      dissolvenze.push([this.id, a[1]])
      return animate.apply(this, a)
    }
  })
}
const dissolvenze = (page: Page) => page.evaluate(() => (window as unknown as { dissolvenze: unknown[] }).dissolvenze)

for (const ridotto of [false, true]) {
  test.describe(ridotto ? 'movimento ridotto' : 'movimento normale', () => {
    test.use({ contextOptions: { reducedMotion: ridotto ? 'reduce' : 'no-preference' } })

    test(`scia e dissolvenze ${ridotto ? 'non ci sono' : 'ci sono'}`, async ({ page }) => {
      await senzaPubblico(page)
      await registraDissolvenze(page)
      await apri(page, 4)
      expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(ridotto)
      const p = creaProiezione('rigori', PARTENZA, 360, 368)
      await tira(page, 360)
      await page.clock.runFor(400)
      // Il pallone va dritto: 0,1 s fa era qui
      const comando = { u: 0, v: 0, potenza: 0.3 }
      const tiro = creaTiro(creaScenario('rigori', mescola(4, 0)), comando)
      while (tiro.istantanea().tempo < 0.3) tiro.passo()
      const { x, y } = p.proietta(tiro.istantanea().pallone.posizione)
      const [centrale, accanto] = [await colore(page, { x, y }), await colore(page, { x: x + 40, y })]
      if (ridotto) expect(centrale).toEqual(accanto)
      else expect(centrale[0]! - accanto[0]!).toBeGreaterThan(60)

      await finoAllEsito(page, 20)
      const riquadro = page.locator('#esito')
      await expect(riquadro).toHaveCSS('animation-name', ridotto ? 'none' : 'compari')
      if (!ridotto) await expect(riquadro).toHaveCSS('animation-duration', '0.15s')
      // Il pallone completa il movimento in entrambi i casi; che la scia manchi lo controlla s7-fine-tiro
      const subito = await immagine(page)
      await page.clock.runFor(1930)
      const dopo = await immagine(page)
      expect(dopo === subito).toBe(false)
      await page.clock.runFor(40)
      expect(await immagine(page) === dopo).toBe(true)
      expect(await dissolvenze(page)).toEqual([])

      await prossimoTiro(page)
      expect(await dissolvenze(page)).toEqual(ridotto ? [] : [['scena-precedente', 200]])
      await expect(page.locator('#scena-precedente')).toHaveCSS('opacity', '0')
    })
  })
}

test('fuori inquadratura un triangolo bianco segue il pallone, finché compare l\'esito', async ({ page }) => {
  await apri(page, 42)
  await scegliPunto(page, 0, -0.8)
  await tira(page, 1200)
  const comando = await comandoLetto(page, 1200)
  const p = creaProiezione('rigori', PARTENZA, 360, 368)
  const tiro = creaTiro(creaScenario('rigori', mescola(42, 0)), comando)
  let uscita = 0
  while (tiro.istantanea().esito === null) {
    tiro.passo()
    const { tempo, pallone } = tiro.istantanea()
    if (!uscita && p.proietta(pallone.posizione).y < -5) uscita = tempo
  }
  expect(uscita).toBeGreaterThan(0)

  // Triangolo alto 16 px con la punta a 8 px dal bordo; accanto alla punta si vede il cielo
  const triangolo = async () => ({
    corpo: await colore(page, { x: 180, y: 19 }),
    base: await colore(page, { x: 185, y: 22 }),
    lato: await colore(page, { x: 187, y: 11 }),
  })
  const bianco = [255, 255, 255]
  await page.clock.runFor(uscita * 1000 - 60)
  expect((await triangolo()).base).not.toEqual(bianco)
  await page.clock.runFor(100)
  expect((await dati(page)).fase).toBe('volo')
  const visto = await triangolo()
  expect(visto).toMatchObject({ corpo: bianco, base: bianco })
  expect(visto.lato[2]).toBeLessThan(80)
  await finoAllEsito(page)
  expect((await dati(page)).esito).toBe('Fuori')
  expect((await triangolo()).base).not.toEqual(bianco)
})
