import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import type { Comando } from '../../src/comune/tipi'
import { percentuale, potenzaDopo } from '../../src/gioco/potenza'
import type { PortiereVisto } from '../../src/rendering/figura-portiere'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, simulaTiro } from '../../src/simulazione/tiro'
import { apriTiro } from '../supporto/apertura'
import { dito, type PuntoSchermo } from '../supporto/gesti'
import { senzaPubblico } from '../supporto/pubblico'
import { dopoLEsito, finoAllEsito } from '../supporto/serie'
import { tiroMostrato } from '../supporto/movimento'

const FORMATI = [
  { width: 360, height: 640, potenza: { x: 200, y: 456, width: 144, height: 24 }, tira: { x: 200, y: 488, width: 144, height: 136 } },
  { width: 390, height: 844, potenza: { x: 232, y: 628, width: 142, height: 24 }, tira: { x: 232, y: 660, width: 142, height: 168 } },
]

/** Apre la pagina con l'orologio fermo: da qui il tempo passa solo con `runFor`. */
async function apriFermo(page: Page, seed = 42) {
  await page.clock.install({ time: 0 })
  await apriTiro(page, { seed })
  await page.clock.pauseAt(60_000)
}

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
const rettangolo = async (page: Page, selettore: string) => (await page.locator(selettore).boundingBox())!

async function centro(page: Page, selettore: string): Promise<PuntoSchermo> {
  const r = await rettangolo(page, selettore)
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
}

async function suTira(page: Page) {
  return { d: dito(page, undefined, '#tira'), dentro: await centro(page, '#tira') }
}

async function scegliPunto(page: Page, u: number, v: number, puntatore?: { pointerId: number; isPrimary: boolean }) {
  const r = await rettangolo(page, '#pallone')
  const p = { x: r.x + (r.width / 2) * (1 + u), y: r.y + (r.height / 2) * (1 - v) }
  const d = dito(page, puntatore)
  await d.appoggia(p)
  await d.alza(p)
}

/** Preme "Tira" per `ms` e rilascia sul pulsante. */
async function tira(page: Page, ms: number) {
  const { d, dentro } = await suTira(page)
  await d.appoggia(dentro)
  await page.clock.runFor(ms)
  await d.alza(dentro)
}

async function attesoAnnullo(page: Page) {
  expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '1', potenza: '0', esito: '' })
  await expect(page.locator('#tira')).toHaveText('TiraTiro annullato')
  await expect(page.locator('#riga-potenza')).toHaveText('Potenza')
}

async function attesoVolo(page: Page, potenza: number) {
  expect(await dati(page)).toMatchObject({ fase: 'volo', tiro: '1', potenza: String(potenza), esito: '' })
}

test('S3.1 la barra segue la potenza: sale, scende e ricomincia', async ({ page }) => {
  await apriFermo(page)
  const barra = page.getByRole('meter', { name: 'Potenza', exact: true })
  await expect(barra).toHaveAttribute('aria-valuenow', '0')
  const interno = (await rettangolo(page, '#potenza')).width - 2

  const { d, dentro } = await suTira(page)
  await d.appoggia(dentro)
  let trascorsi = 0
  for (const ms of [60, 300, 600, 768, 1200, 1500, 2100, 2340, 2700]) {
    await page.clock.runFor(ms - trascorsi)
    trascorsi = ms
    const mostrata = Number(await barra.getAttribute('aria-valuenow'))
    // L'ultimo fotogramma può avere fino a 16 ms, cioè 1,4 punti.
    expect(Math.abs(mostrata - potenzaDopo(ms) * 100), `a ${ms} ms`).toBeLessThanOrEqual(2)
    expect((await dati(page)).potenza).toBe(String(mostrata))
    await expect(page.locator('#riga-potenza')).toHaveText(mostrata < 10 ? `${mostrata}%: annulla` : `Potenza ${mostrata}%`)
    const riempimento = await rettangolo(page, '#potenza .riempimento')
    expect(Math.abs(riempimento.width - (interno * mostrata) / 100)).toBeLessThanOrEqual(1)
    await expect(page.locator('#potenza .riempimento')).toHaveCSS(
      'background-color',
      mostrata < 10 ? 'rgb(175, 193, 212)' : 'rgb(255, 197, 61)',
    )
  }
})

// 121 e 2279 ms: l'ultimo fotogramma disegnato è ancora sotto, o già sopra, un valore diverso da quello del rilascio.
for (const ms of [120, 121, 437, 600, 1200, 1783, 2279, 2400 + 600]) {
  test(`S3.2 premendo per ${ms} ms il tiro parte con la potenza di quell'istante`, async ({ page }) => {
    await apriFermo(page)
    await tira(page, ms)
    const attesa = percentuale(potenzaDopo(ms))
    await attesoVolo(page, attesa)
    await page.clock.runFor(300)
    await expect(page.locator('#riga-potenza')).toHaveText(`Potenza ${attesa}%`)
    await expect(page.locator('#tira')).toHaveText('Tira')
  })
}

test('S3.3 S2.3 sotto il 10% il tiro è annullato, l\'avviso dura 1,2 s e il punto resta modificabile', async ({ page }) => {
  await apriFermo(page)
  await scegliPunto(page, 0.5, -0.25)
  const { u, v } = await dati(page)
  for (const ms of [0, 60, 119, 2281, 2400]) {
    await tira(page, ms)
    await attesoAnnullo(page)
    expect(await dati(page)).toMatchObject({ u, v })
  }
  await page.clock.runFor(1190)
  await expect(page.locator('#tira')).toHaveText('TiraTiro annullato')
  await page.clock.runFor(20)
  await expect(page.locator('#tira')).toHaveText('TiraTieni premuto')

  await scegliPunto(page, -0.25, 0.5)
  const dopo = await dati(page)
  expect(Number(dopo.u)).toBeCloseTo(-0.25, 1)
  expect(Number(dopo.v)).toBeCloseTo(0.5, 1)
})

test('S3.3 durante l\'avviso di annullo una nuova pressione carica e tira', async ({ page }) => {
  await apriFermo(page)
  await tira(page, 60)
  await attesoAnnullo(page)
  await page.clock.runFor(500)
  const { d, dentro } = await suTira(page)
  await d.appoggia(dentro)
  // L'avviso precedente scadrebbe durante questa carica
  await page.clock.runFor(900)
  await expect(page.locator('#tira')).toHaveText('TiraRilascia per tirare')
  await d.alza(dentro)
  await attesoVolo(page, 75)
})

test('S3.3 conta dove si alza il dito: fuori annulla, sul bordo e negli angoli tira', async ({ page }) => {
  await apriFermo(page)
  const r = await rettangolo(page, '#tira')
  const { d, dentro } = await suTira(page)
  const fuori = [
    { x: r.x - 1, y: dentro.y },
    { x: r.x + r.width + 1, y: dentro.y },
    { x: dentro.x, y: r.y - 1 },
    { x: dentro.x, y: r.y + r.height + 1 },
    { x: 5, y: 5 },
  ]
  for (const p of fuori) {
    await d.appoggia(dentro)
    await page.clock.runFor(600)
    // Senza pointermove: decide solo pointerup
    await d.alza(p)
    await attesoAnnullo(page)
  }
  await d.appoggia(dentro)
  await page.clock.runFor(600)
  await d.alza({ x: r.x + 1, y: r.y + 1 })
  await attesoVolo(page, 50)
})

test('S3.3 uscendo il pulsante avvisa, la carica continua e rientrando si può tirare', async ({ page }) => {
  await apriFermo(page)
  const { d, dentro } = await suTira(page)
  await d.appoggia(dentro)
  await expect(page.locator('#tira')).toHaveText('TiraRilascia per tirare')
  await page.clock.runFor(300)
  await d.sposta({ x: dentro.x, y: 200 })
  await expect(page.locator('#tira')).toHaveText('AnnullaRilascia per annullare')
  await expect(page.getByRole('button', { name: 'Tira', exact: true })).toBeVisible()
  await page.clock.runFor(300)
  expect(Number((await dati(page)).potenza)).toBeGreaterThanOrEqual(48)
  await d.sposta(dentro)
  await expect(page.locator('#tira')).toHaveText('TiraRilascia per tirare')
  await page.clock.runFor(300)
  await d.alza(dentro)
  await attesoVolo(page, 75)
})

for (const [width, height] of [[320, 568], [360, 640], [390, 844], [430, 932]] as const) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    test('S3.3 con il dito fuori l\'avviso sta su due righe e nessun testo di "Tira" tocca il bordo', async ({ page }) => {
      await apriFermo(page)
      const fermo = await rettangolo(page, '#tira')
      /** Righe dell'avviso come sono disegnate e il loro spazio minimo dal bordo, in px. */
      const avviso = () =>
        page.locator('#tira').evaluate((e) => {
          const testo = e.querySelector('.aiuto')!.firstChild as Text
          const righe = new Map<number, string>()
          const faccia = e.querySelector('.faccia')!
          const f = faccia.getBoundingClientRect()
          const bordo = parseFloat(getComputedStyle(faccia).borderLeftWidth)
          let spazio = Infinity
          const intervallo = document.createRange()
          for (let i = 0; i < testo.length; i++) {
            intervallo.setStart(testo, i)
            intervallo.setEnd(testo, i + 1)
            const r = intervallo.getBoundingClientRect()
            if (r.width === 0) continue
            righe.set(Math.round(r.top), (righe.get(Math.round(r.top)) ?? '') + testo.data[i])
            spazio = Math.min(spazio, r.left - f.left - bordo, f.right - bordo - r.right, f.bottom - bordo - r.bottom)
          }
          return { righe: [...righe.values()], spazio }
        })
      const controlla = async (...righe: string[]) => {
        const letto = await avviso()
        // A 320 px un carattere di sistema largo, come quello della CI, può mandare a capo i testi di una riga.
        if (width >= 360 || righe.length === 2) expect(letto.righe.map((r) => r.trim())).toEqual(righe)
        expect(letto.spazio, righe.join(' ')).toBeGreaterThanOrEqual(1)
        expect(await rettangolo(page, '#tira')).toEqual(fermo)
      }
      await controlla('Tieni premuto')
      const { d, dentro } = await suTira(page)
      await d.appoggia(dentro)
      await controlla('Rilascia per tirare')
      await page.clock.runFor(600)
      await d.sposta({ x: 5, y: 5 })
      await controlla('Rilascia per', 'annullare')
      await d.alza({ x: 5, y: 5 })
      await controlla('Tiro annullato')
    })
  })
}

test('S2.3 senza aver toccato il pallone la riga invita a farlo in mira e descrive il punto usato dal tiro in poi', async ({ page }) => {
  await apriFermo(page)
  const attesa = async (fase: string, riga: string) => {
    expect((await dati(page)).fase).toBe(fase)
    await expect(page.locator('#effetto')).toHaveText(riga)
    await expect(page.locator('#pallone')).toHaveAttribute('aria-label', `Pallone da colpire. ${riga}`)
  }
  await attesa('mira', 'Tocca il pallone')
  const { d, dentro } = await suTira(page)
  await d.appoggia(dentro)
  await attesa('carica', 'Va al centro, basso')
  await page.clock.runFor(60)
  await d.alza(dentro)
  await attesa('mira', 'Tocca il pallone')

  await d.appoggia(dentro)
  await page.clock.runFor(600)
  await attesa('carica', 'Va al centro, basso')
  await d.alza(dentro)
  await attesa('volo', 'Va al centro, basso')
  await finoAllEsito(page)
  await attesa('esito', 'Va al centro, basso')
})

test('S7.3 un pallone che si ferma sul portiere è subito una parata', async ({ page }) => {
  await apriFermo(page, 228)
  await scegliPunto(page, 0.4, -0.6)
  await tira(page, 360)
  await attesoVolo(page, 30)
  await page.clock.runFor(2000)
  expect(await dati(page)).toMatchObject({ fase: 'esito', esito: 'Parata' })
})

test('gli angoli di "Tira" sentono il tocco', async ({ page }) => {
  await apriTiro(page, { seed: 42 })
  const r = await rettangolo(page, '#tira')
  const colpiti = await page.evaluate(
    (punti) => punti.map(([x, y]) => document.elementFromPoint(x!, y!)?.id),
    [
      [r.x + 1, r.y + 1],
      [r.x + r.width - 1, r.y + 1],
      [r.x + 1, r.y + r.height - 1],
      [r.x + r.width - 1, r.y + r.height - 1],
    ],
  )
  expect(colpiti).toEqual(['tira', 'tira', 'tira', 'tira'])
})

test('pointercancel e pagina nascosta annullano la carica; il dito che si alza dopo non tira', async ({ page }) => {
  await apriFermo(page)
  const { d, dentro } = await suTira(page)
  const nascondi = (nascosta: boolean) =>
    page.evaluate((nascosta) => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: nascosta })
      document.dispatchEvent(new Event('visibilitychange'))
    }, nascosta)

  for (const interrompi of [() => d.interrompi(dentro), () => nascondi(true)]) {
    await d.appoggia(dentro)
    await page.clock.runFor(600)
    await interrompi()
    await attesoAnnullo(page)
    await nascondi(false)
    await d.alza(dentro)
    await attesoAnnullo(page)
  }

  // Un tiro già in volo prosegue
  await tira(page, 600)
  await page.clock.runFor(100)
  await nascondi(true)
  await d.interrompi(dentro)
  await attesoVolo(page, 50)
  await nascondi(false)
  await finoAllEsito(page)
})

test('un secondo dito non carica, non sposta la carica e non la conclude', async ({ page }) => {
  await apriFermo(page)
  const { d, dentro } = await suTira(page)
  const secondo = dito(page, { pointerId: 8, isPrimary: false }, '#tira')
  await secondo.appoggia(dentro)
  expect((await dati(page)).fase).toBe('mira')
  await d.appoggia(dentro)
  await page.clock.runFor(600)
  await secondo.sposta({ x: 5, y: 5 })
  await secondo.alza({ x: 5, y: 5 })
  await secondo.interrompi({ x: 5, y: 5 })
  await expect(page.locator('#tira')).toHaveText('TiraRilascia per tirare')
  await d.alza(dentro)
  await attesoVolo(page, 50)
})

test('S2.3 S3.4 da quando si preme "Tira" all\'esito il punto non cambia; in volo "Tira" non risponde', async ({ page }) => {
  await apriFermo(page)
  await scegliPunto(page, 0.5, -0.25)
  const { u, v } = await dati(page)
  const segno = await centro(page, '#segno')
  const provaPunto = async () => {
    // Un altro puntatore: con lo stesso si alzerebbe il dito da "Tira"
    await scegliPunto(page, -0.5, 0.5, { pointerId: 8, isPrimary: true })
    await expect(page.locator('#copia-pallone')).toBeHidden()
    expect(await dati(page)).toMatchObject({ u, v })
    expect(await centro(page, '#segno')).toEqual(segno)
  }

  const { d, dentro } = await suTira(page)
  await d.appoggia(dentro)
  await page.clock.runFor(600)
  await provaPunto()
  expect((await dati(page)).fase).toBe('carica')
  await d.alza(dentro)

  await expect(page.locator('#tira')).toBeDisabled()
  for (let i = 0; i < 4; i++) {
    await attesoVolo(page, 50)
    await provaPunto()
    await tira(page, 40)
    await page.touchscreen.tap(dentro.x, dentro.y)
  }
  await finoAllEsito(page)
  const { esito, fase } = await dati(page)
  expect(fase).toBe('esito')
  const comando = { u: Number(u), v: Number(v), potenza: 0.5 }
  expect(esito).toBe(simulaTiro(creaScenario('rigori', mescola(42, 0)), comando).esito)
})

// Un tiro per ogni esito, con il portiere che va a sinistra, al centro e a destra
const TIRI = [
  { seed: 4, u: 0, v: 0, ms: 360, atteso: 'Gol', portiere: 'sinistra' },
  { seed: 1, u: 0, v: 0, ms: 360, atteso: 'Parata', portiere: 'centro' },
  { seed: 68, u: 0, v: 0, ms: 360, atteso: 'Palo', portiere: 'centro' },
  { seed: 5, u: 0.53, v: 0, ms: 1200, atteso: 'Parata', portiere: 'sinistra' },
  { seed: 9, u: -0.59, v: -0.1, ms: 700, atteso: 'Parata', portiere: 'destra' },
  { seed: 1, u: -0.5, v: -0.5, ms: 1500, atteso: 'Fuori', portiere: 'destra' },
] as const

/** Lo stesso tiro simulato dal test, `secondi` dopo la partenza o alla fine. */
function simulato(seed: number, comando: Comando, secondi = Infinity) {
  const tiro = creaTiro(creaScenario('rigori', mescola(seed, 0)), comando)
  while (tiro.istantanea().tempo < secondi && tiro.istantanea().esito === null) tiro.passo()
  return tiro.istantanea()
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

const PALLONE = [244, 246, 248]
const MAGLIA = [255, 197, 61]

for (const { seed, u, v, ms, atteso, portiere } of TIRI) {
  test(`S7.3 seed ${seed}, punto ${u} ${v}, ${ms} ms: ${atteso}, portiere a ${portiere}, come in simulaTiro`, async ({ page }) => {
    await senzaPubblico(page)
    await apriFermo(page, seed)
    await scegliPunto(page, u, v)
    await tira(page, ms)
    const letti = await dati(page)
    const comando = { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(ms) }
    const previsto = simulaTiro(creaScenario('rigori', mescola(seed, 0)), comando)
    expect(previsto.esito).toBe(atteso)

    // Il disegno segue la simulazione: si guardano i colori dove dovrebbero essere pallone e petto del portiere
    const p = creaProiezione('rigori', { x: 0, y: 0.11, z: 11 }, 360, 368)
    const { portiere: mossa, pallone } = tiroMostrato(creaScenario('rigori', mescola(seed, 0)), comando)
    const maglia = ({ capsula: { da, a } }: PortiereVisto, quota: number, lato = 0) =>
      p.proietta({ x: da.x + (a.x - da.x) * quota + lato, y: da.y + (a.y - da.y) * quota, z: 0 })
    await page.clock.runFor(250)
    const inVolo = simulato(seed, comando, 0.25)
    expect(await colore(page, p.proietta(inVolo.pallone.posizione)), 'pallone in volo').toEqual(PALLONE)

    // Dopo una presa l'esito compare prima che la simulazione finisca (S16.12)
    const durata = mossa.esito * 1000
    await page.clock.runFor(durata - 250 - 30)
    await attesoVolo(page, percentuale(comando.potenza))
    await page.clock.runFor(60)
    expect(await dati(page)).toMatchObject({ fase: 'esito', esito: previsto.esito, tiro: '1' })
    expect(durata).toBeLessThanOrEqual(6000)

    const fine = simulato(seed, comando)
    if (atteso !== 'Fuori') {
      expect(await colore(page, p.proietta(pallone(mossa.esito + 0.02))), 'pallone alla fine').toEqual(PALLONE)
    }
    // Al centro il corpo resta verticale, ai lati si distende
    const { da, a } = fine.portiere!.capsula
    expect(a.x - da.x < -0.5 ? 'sinistra' : a.x - da.x > 0.5 ? 'destra' : 'centro').toBe(portiere)
    // Il petto; con una presa lo copre il pallone, e la maglia si guarda dopo, a movimento finito
    if (!mossa.presa) expect(await colore(page, maglia(mossa.portiere(mossa.esito + 0.025), 0.65)), 'maglia del portiere').toEqual(MAGLIA)

    // Il pallone completa il movimento nel disegno; dopo 1,9 s tutto resta fermo
    await page.clock.runFor(1900)
    // Due parate finiscono di lato, fuori dall'inquadratura, se il pallone non è trattenuto
    const arrivo = p.proietta(pallone(mossa.esito + 1.9))
    expect(arrivo.x > 0 && arrivo.x < 360).toBe(mossa.presa !== null || ![5, 9].includes(seed))
    // In piedi: una gamba, che nemmeno il pallone al petto copre
    expect(await colore(page, maglia(mossa.portiere(mossa.fine), 0.2, 0.1)), 'maglia del portiere in piedi').toEqual(MAGLIA)
    if (atteso !== 'Fuori' && arrivo.x > 0 && arrivo.x < 360) {
      expect(await colore(page, arrivo), 'pallone fermo').toEqual(PALLONE)
    }
    const scena = () => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())
    const prima = await scena()
    await page.clock.runFor(50)
    expect(await scena()).toBe(prima)
    await expect(page.locator('#tira')).toBeDisabled()
    await dopoLEsito(page)
    expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '2', gol: atteso === 'Gol' ? '1' : '0' })
  })
}

for (const { width, height, potenza, tira: misure } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    test('S9.4 "Tira" e barra hanno le misure del design e il pulsante non cambia mai', async ({ page }) => {
      await apriFermo(page)
      for (const [selettore, attese] of [
        ['#potenza', potenza],
        ['#tira', misure],
      ] as const) {
        const r = await rettangolo(page, selettore)
        for (const lato of ['x', 'y', 'width', 'height'] as const) {
          expect(Math.abs(r[lato] - attese[lato]), `${selettore} ${lato}: ${r[lato]}`).toBeLessThanOrEqual(2)
        }
        await expect(page.locator(selettore)).toBeInViewport({ ratio: 1 })
      }

      const fermo = await rettangolo(page, '#tira')
      const controlla = async (stato: string) => {
        expect(await rettangolo(page, '#tira'), stato).toEqual(fermo)
        // Anche ciò che si vede riempie sempre lo stesso rettangolo, e i testi ci stanno
        expect(await rettangolo(page, '#tira .faccia'), stato).toEqual(fermo)
        expect(await page.locator('#tira .faccia').evaluate((e) => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight), stato).toBe(true)
      }
      const { d, dentro } = await suTira(page)
      await d.appoggia(dentro)
      await controlla('zona di annullo')
      await page.clock.runFor(600)
      await controlla('in carica')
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

test('con l\'orologio vero il tiro arriva all\'esito entro 6 s', async ({ page }) => {
  await apriTiro(page, { seed: 4 })
  const { d, dentro } = await suTira(page)
  await d.appoggia(dentro)
  await page.waitForTimeout(500)
  await d.alza(dentro)
  // Il volo può finire prima di questa lettura
  await expect(page.locator('#gioco')).toHaveAttribute('data-fase', /volo|esito/)
  await expect(page.locator('#gioco')).toHaveAttribute('data-fase', 'esito', { timeout: 6000 })
})

test('S9.5 "Tira" rifiuta gesti del browser, selezione e menu contestuale', async ({ page }) => {
  await apriTiro(page, { seed: 42 })
  const pulsante = page.locator('#tira')
  await expect(pulsante).toHaveCSS('touch-action', 'none')
  expect(await pulsante.evaluate((e) => getComputedStyle(e).webkitUserSelect)).toBe('none')
  const annullato = await pulsante.evaluate(
    (e) => !e.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })),
  )
  expect(annullato).toBe(true)
})

test('S9.5 S3.3 tocchi reali: pressione lunga, uscita, rientro e tiro senza scorrere, ingrandire o selezionare', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'solo Chromium permette di simulare gesti a tocco reali')
  await apriTiro(page, { seed: 42 })
  // Una pagina che potrebbe scorrere: altrimenti il controllo non proverebbe nulla.
  await page.evaluate(() => {
    const coda = document.createElement('div')
    coda.style.height = '3000px'
    document.body.append(coda)
  })
  const cdp = await page.context().newCDPSession(page)
  const tocca = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...touchPoints: PuntoSchermo[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const scorri = async (da: PuntoSchermo, a: PuntoSchermo) => {
    for (let i = 1; i <= 10; i++) await tocca('touchMove', { x: da.x + ((a.x - da.x) * i) / 10, y: da.y + ((a.y - da.y) * i) / 10 })
  }
  const effetti = () =>
    page.evaluate(() => ({ y: scrollY, zoom: visualViewport!.scale, selezione: String(getSelection()) }))
  const fermo = { y: 0, zoom: 1, selezione: '' }
  const { dentro } = await suTira(page)
  const fuori = { x: dentro.x, y: 150 }
  const gioco = page.locator('#gioco')
  const pulsante = page.locator('#tira')

  // Pressione lunga, poi fuori: annullo
  await tocca('touchStart', dentro)
  await page.waitForTimeout(900)
  await expect(gioco).toHaveAttribute('data-fase', 'carica')
  await scorri(dentro, fuori)
  await expect(pulsante).toHaveText('AnnullaRilascia per annullare')
  await tocca('touchEnd')
  await expect(gioco).toHaveAttribute('data-fase', 'mira')
  await expect(pulsante).toHaveText('TiraTiro annullato')
  expect(await effetti()).toEqual(fermo)

  // Fuori e di nuovo dentro: il tiro parte
  await tocca('touchStart', dentro)
  await scorri(dentro, fuori)
  await scorri(fuori, dentro)
  await expect(pulsante).toHaveText('TiraRilascia per tirare')
  // Sopra l'80% mancano almeno 0,8 s alla zona di annullo: il rilascio non può finirci
  await expect
    .poll(async () => Number(await gioco.getAttribute('data-potenza')), { intervals: [50] })
    .toBeGreaterThan(80)
  await tocca('touchEnd')
  // Con l'orologio vero il volo può finire prima di questa lettura
  await expect(gioco).toHaveAttribute('data-fase', /volo|esito/)
  await tocca('touchStart', dentro)
  await scorri(dentro, fuori)
  await tocca('touchEnd')
  await expect(gioco).toHaveAttribute('data-fase', 'esito', { timeout: 6000 })
  expect(await effetti()).toEqual(fermo)
})
