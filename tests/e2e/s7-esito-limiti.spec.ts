import { expect, test, type CDPSession, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, simulaTiro } from '../../src/simulazione/tiro'
import { apriTiro } from '../supporto/apertura'
import { dito, type PuntoSchermo } from '../supporto/gesti'
import { senzaPubblico } from '../supporto/pubblico'
import { DOPPIO_TOCCO, finoAllaFine, finoAllEsito, finoAllUltimoEsito, prossimoTiro, traRigiocaE } from '../supporto/serie'

const PARTENZA = { x: 0, y: 0.11, z: 11 }

const TIRI = [
  { esito: 'Gol', titolo: 'Gol!', frase: 'Il pallone è in rete.', seed: 7001, u: 0.3, v: -0.3, ms: 900 },
  { esito: 'Parata', titolo: 'Parata', frase: 'Il portiere ha deviato il pallone.', seed: 7000, u: 0.3, v: -0.3, ms: 900 },
  { esito: 'Palo', titolo: 'Palo', frase: 'Il pallone ha colpito il palo o la traversa.', seed: 7003, u: 0.5, v: -0.396, ms: 900 },
  { esito: 'Fuori', titolo: 'Fuori', frase: 'Sopra la traversa.', seed: 7000, u: -0.2, v: -0.6, ms: 900 },
] as const

/** Altezza della scena = altezza − barra − pannello (design §3). */
const FORMATI = [
  { width: 320, height: 568, scena: 320 },
  { width: 360, height: 640, scena: 368 },
  { width: 390, height: 844, scena: 540 },
  { width: 430, height: 932, scena: 628 },
]

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
const rettangolo = async (page: Page, selettore: string) => (await page.locator(selettore).boundingBox())!

async function centro(page: Page, selettore: string): Promise<PuntoSchermo> {
  const r = await rettangolo(page, selettore)
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
}

/** Orologio fermo: il tempo del gioco passa solo con `runFor`. */
async function apri(page: Page, seed: number) {
  await page.clock.install({ time: 0 })
  await apriTiro(page, { seed })
  await page.clock.pauseAt(60_000)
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

async function comandoLetto(page: Page, ms: number) {
  const { u, v } = await dati(page)
  return { u: Number(u), v: Number(v), potenza: potenzaDopo(ms) }
}

for (const { width, height, scena } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    for (const { esito, titolo, frase, seed, u, v, ms } of TIRI) {
      test(`S7.2 S9.4 ${esito}: riquadro leggibile sotto la porta, anche con un carattere largo`, async ({ page }) => {
        await apri(page, seed)
        const azione = await rettangolo(page, '#tira')
        await scegliPunto(page, u, v)
        await tira(page, ms)
        const comando = await comandoLetto(page, ms)
        await finoAllEsito(page)
        expect((await dati(page)).esito).toBe(esito)
        expect(simulaTiro(creaScenario('rigori', mescola(seed, 0)), comando).esito).toBe(esito)

        const p = creaProiezione('rigori', PARTENZA, width, scena)
        const terra = 48 + p.proietta({ x: 0, y: 0, z: 0 }).y
        for (const carattere of ['', 'Verdana, "DejaVu Sans", sans-serif']) {
          if (carattere) await page.addStyleTag({ content: `body { font-family: ${carattere} !important }` })
          await expect(page.locator('#esito .titolo')).toHaveText(titolo)
          await expect(page.locator('#esito .frase')).toHaveText(frase)
          const riquadro = await rettangolo(page, '#esito')
          expect(riquadro.y, 'sotto la linea di porta').toBeGreaterThan(terra)
          expect(riquadro.height).toBe(104)
          // Ingombro vero dei testi, riga per riga
          const righe = await page.locator('#esito').evaluate((e) =>
            [...e.querySelectorAll('p')].flatMap((paragrafo) => {
              const r = document.createRange()
              r.selectNodeContents(paragrafo)
              return [...r.getClientRects()].map(({ left, right, top, bottom }) => ({ left, right, top, bottom }))
            }),
          )
          expect(righe.length).toBeGreaterThanOrEqual(2)
          for (const r of righe) {
            expect(r.left).toBeGreaterThanOrEqual(riquadro.x + 12 + 56)
            expect(r.right).toBeLessThanOrEqual(riquadro.x + riquadro.width)
            expect(r.top).toBeGreaterThanOrEqual(riquadro.y)
            expect(r.bottom).toBeLessThanOrEqual(riquadro.y + riquadro.height)
          }
          expect(await rettangolo(page, '#tira')).toEqual(azione)
          expect(
            await page.locator('#tira .faccia').evaluate((e) => {
              const r = document.createRange()
              r.selectNodeContents(e)
              return r.getBoundingClientRect().width <= e.clientWidth
            }),
          ).toBe(true)
        }
      })
    }
  })
}

// 24 tiri, sei per test: in CI, in un test solo, arrivavano a 72 s su 120. Seed e comandi di ogni gruppo danno tutti
// e quattro gli esiti. Che nulla si accumuli lo provano i sei tiri di fila di s7-esito.
const GRUPPI = [
  { seed: 90_210, tiri: [[0.3, -0.3, 300], [0.5, -0.385, 900], [-0.2, -0.6, 1200], [-0.4, 0.2, 1700], [0, 0.7, 2100], [0.3, -0.3, 500]] },
  { seed: 90_225, tiri: [[0.5, -0.45, 650], [-0.2, -0.6, 1700], [-0.4, 0.2, 900], [0, 0.7, 1200], [0.3, -0.3, 1700], [0.5, -0.4, 2100]] },
  { seed: 90_213, tiri: [[-0.2, -0.6, 500], [-0.4, 0.2, 650], [0, 0.7, 300], [0.3, -0.3, 900], [0.5, -0.325, 1200], [-0.2, -0.6, 300]] },
  { seed: 90_211, tiri: [[-0.4, 0.2, 2100], [0, 0.7, 500], [0.3, -0.3, 650], [0.33, -0.71, 300], [-0.2, -0.6, 900], [-0.4, 0.2, 1200]] },
] as const

for (const [gruppo, { seed, tiri }] of GRUPPI.entries()) {
  test(`S7.4 S7.5 sei tiri con annulli in mezzo, seed ${seed}: ogni esito è quello simulato, gli annulli non contano e lo stato torna quello iniziale`, async ({ page }) => {
    test.setTimeout(120_000)
    await senzaPubblico(page)
    await apri(page, seed)
    const immagine = () => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())
    // Finché la scena non è disegnata il canvas ha la misura predefinita, 300 px
    await expect.poll(() => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(720)
    const iniziale = await dati(page)
    const scenaIniziale = await immagine()
    const visti = new Set<string>()
    let gol = 0
    const barra = page.locator('#barra p')
    for (const [indice, [u, v, ms]] of tiri.entries()) {
      // Annulli di ogni tipo: troppo breve, dito fuori, gesto interrotto. Ogni gruppo li prova tutti.
      const tipo = (gruppo * tiri.length + indice) % 4
      const d = dito(page, undefined, '#tira')
      const p = await centro(page, '#tira')
      if (tipo === 1) await tira(page, 80)
      if (tipo === 2) {
        await d.appoggia(p)
        await page.clock.runFor(500)
        await d.sposta({ x: 5, y: 60 })
        await d.alza({ x: 5, y: 60 })
      }
      if (tipo === 3) {
        await d.appoggia(p)
        await page.clock.runFor(500)
        await d.interrompi(p)
      }
      const tiro = (indice % 5) + 1
      expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: String(tiro), gol: String(gol) })
      await expect(barra).toHaveText([`Tiro ${tiro} di 5`, `Gol ${gol}`])
      await scegliPunto(page, u, v)
      await tira(page, ms)
      const atteso = simulaTiro(creaScenario('rigori', mescola(seed, indice)), await comandoLetto(page, ms))
      await finoAllEsito(page)
      expect(await dati(page), `tiro ${indice}`).toMatchObject({ esito: atteso.esito, uscita: atteso.uscita ?? '' })
      visti.add(atteso.esito)
      if (atteso.esito === 'Gol') gol++
      expect(await dati(page), `tiro ${indice}`).toMatchObject({ tiro: String(tiro), gol: String(gol) })
      await expect(barra).toHaveText([`Tiro ${tiro} di 5`, `Gol ${gol}`])
      await prossimoTiro(page)
      if (tiro === 5) gol = 0
      expect(await dati(page), `dopo il tiro ${indice}`).toEqual({ ...iniziale, tiro: String((tiro % 5) + 1), gol: String(gol) })
      expect((await immagine()) === scenaIniziale, `scena dopo il tiro ${indice}`).toBe(true)
      await page.clock.runFor(400)
    }
    expect([...visti].sort()).toEqual(['Fuori', 'Gol', 'Palo', 'Parata'])
  })
}

test.describe('fuori inquadratura a 320 × 568', () => {
  test.use({ viewport: { width: 320, height: 568 }, screen: { width: 320, height: 568 } })

  test('design §4 il triangolo segue il pallone anche quando non è al centro', async ({ page }) => {
    await apri(page, 7000)
    await scegliPunto(page, 0.25, -0.75)
    await tira(page, 1200)
    const comando = await comandoLetto(page, 1200)
    const p = creaProiezione('rigori', PARTENZA, 320, 320)
    const tiro = creaTiro(creaScenario('rigori', mescola(7000, 0)), comando)
    const fuori: { ms: number; x: number }[] = []
    while (tiro.istantanea().esito === null) {
      tiro.passo()
      const { tempo, pallone } = tiro.istantanea()
      const q = p.proietta(pallone.posizione)
      if (q.y < -12) fuori.push({ ms: tempo * 1000, x: q.x })
    }
    expect(fuori.length).toBeGreaterThan(20)
    const meta = fuori[Math.floor(fuori.length / 2)]!
    expect(Math.abs(meta.x - 160)).toBeGreaterThan(20)
    await page.clock.runFor(Math.round(meta.ms))
    expect((await dati(page)).fase).toBe('volo')
    // Baricentro dei pixel bianchi nella striscia da 8 a 24 px dall'alto
    const x = await page.locator('#scena').evaluate((e) => {
      const c = e as HTMLCanvasElement
      const scala = c.width / c.clientWidth
      const { data, width } = c.getContext('2d')!.getImageData(0, 8 * scala, c.width, 16 * scala)
      let somma = 0
      let n = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255) {
          somma += (i / 4) % width
          n++
        }
      }
      return somma / n / scala
    })
    // Tolleranza: un fotogramma di movimento
    expect(Math.abs(x - meta.x)).toBeLessThanOrEqual(5)
  })
})

test('design §9 l\'esito è annunciato una volta sola, con titolo e frase, senza l\'icona', async ({ page }) => {
  await apri(page, 7001)
  await page.evaluate(() => {
    const cambi: string[] = []
    Object.assign(window, { cambi })
    const e = document.querySelector('#esito')!
    new MutationObserver(() => cambi.push([...e.querySelectorAll('p')].map((p) => p.textContent).join(' '))).observe(e, {
      childList: true, subtree: true, characterData: true,
    })
  })
  await scegliPunto(page, 0.3, -0.3)
  await tira(page, 900)
  await finoAllEsito(page)
  await page.clock.runFor(1800)
  await expect(page.getByRole('status')).toMatchAriaSnapshot(`
    - status:
      - paragraph: Gol!
      - paragraph: Il pallone è in rete.
  `)
  expect(await page.evaluate(() => (window as unknown as { cambi: string[] }).cambi)).toEqual(['Gol! Il pallone è in rete.'])
})

/**
 * Il browser riconosce tocco breve, pressione lunga e trascinamento con il proprio orologio: durante i gesti si aspetta
 * davvero. L'orologio del gioco resta simulato, così la serie che precede non dura 20 s.
 */
test.describe('"Rigioca" con tocchi reali', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'solo Chromium permette di simulare gesti a tocco reali')

  /** Passa lo stesso tempo per il browser e per il gioco. */
  async function aspetta(page: Page, ms: number) {
    await page.waitForTimeout(ms)
    await page.clock.runFor(ms)
  }
  const tocca = (cdp: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', p?: PuntoSchermo) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] })
  const fase = (page: Page) => page.locator('#gioco').getAttribute('data-fase')
  const aspettaFase = (page: Page, attesa: string) => expect(page.locator('#gioco')).toHaveAttribute('data-fase', attesa)
  /** Serie finita, con il punto in cui "Rigioca" copre "Tira". */
  async function prepara(page: Page) {
    await apri(page, 7001)
    await finoAllaFine(page)
    return { cdp: await page.context().newCDPSession(page), p: await traRigiocaE(page, '#tira') }
  }
  /** Nessun pulsante resta muto: si può ancora cominciare una serie e completare un tiro. */
  async function siGiocaAncora(page: Page, cdp: CDPSession, p: PuntoSchermo) {
    await aspetta(page, 400)
    if ((await fase(page)) === 'fine') {
      await tocca(cdp, 'touchStart', p)
      await tocca(cdp, 'touchEnd')
      await aspettaFase(page, 'mira')
      await aspetta(page, 400)
    }
    expect(await dati(page)).toMatchObject({ tiro: '1', gol: '0' })
    await tocca(cdp, 'touchStart', p)
    await aspettaFase(page, 'carica')
    await aspetta(page, 500)
    await tocca(cdp, 'touchEnd')
    await aspettaFase(page, 'volo')
    await finoAllEsito(page)
  }

  test('un tocco appena finisce la serie basta', async ({ page }) => {
    const { cdp, p } = await prepara(page)
    await tocca(cdp, 'touchStart', p)
    await tocca(cdp, 'touchEnd')
    await aspettaFase(page, 'mira')
    await siGiocaAncora(page, cdp, p)
  })

  test('un doppio tocco comincia la serie e non tira', async ({ page }) => {
    const { cdp, p } = await prepara(page)
    for (let i = 0; i < 2; i++) {
      await tocca(cdp, 'touchStart', p)
      await tocca(cdp, 'touchEnd')
      await aspetta(page, 80)
    }
    await aspetta(page, 500)
    expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '1' })
    await expect(page.locator('#tira')).toHaveText('TiraTieni premuto')
    await siGiocaAncora(page, cdp, p)
  })

  for (const ms of [300, 700, 1500]) {
    test(`una pressione di ${ms} ms vale come un tocco e non tira`, async ({ page }) => {
      const { cdp, p } = await prepara(page)
      await aspetta(page, 400)
      await tocca(cdp, 'touchStart', p)
      await aspetta(page, ms)
      expect(await fase(page), 'finché il dito è giù').toBe('fine')
      await tocca(cdp, 'touchEnd')
      await aspettaFase(page, 'mira')
      await aspetta(page, 500)
      expect(await fase(page)).toBe('mira')
      await siGiocaAncora(page, cdp, p)
    })
  }

  test('il dito già appoggiato quando finisce la serie non la fa ripartire', async ({ page }) => {
    await apri(page, 7001)
    await finoAllUltimoEsito(page)
    const cdp = await page.context().newCDPSession(page)
    const r = await rettangolo(page, '#tira')
    const p = { x: r.x + r.width / 2, y: r.y + 30 }
    await tocca(cdp, 'touchStart', p)
    await aspetta(page, 500)
    await page.clock.runFor(2000)
    expect(await fase(page)).toBe('fine')
    expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id, p)).toBe('rigioca')
    await tocca(cdp, 'touchEnd')
    await aspetta(page, 500)
    expect(await fase(page)).toBe('fine')
    await siGiocaAncora(page, cdp, p)
  })

  test('trascinare il dito fuori da "Rigioca" non fa ripartire la serie', async ({ page }) => {
    const { cdp, p } = await prepara(page)
    await aspetta(page, DOPPIO_TOCCO + 100)
    await tocca(cdp, 'touchStart', p)
    for (let i = 1; i <= 8; i++) await tocca(cdp, 'touchMove', { x: p.x - i * 18, y: p.y - i * 18 })
    await tocca(cdp, 'touchEnd')
    await aspetta(page, 500)
    expect(await fase(page)).toBe('fine')
    await siGiocaAncora(page, cdp, p)
  })
})
