import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import type { Modalita } from '../../src/comune/tipi'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro } from '../../src/simulazione/tiro'
import { apriTiro, scalda } from '../supporto/apertura'
import { contrasto, luminanzaDi, type Pixel } from '../supporto/prato'
import { registraProblemi } from '../supporto/problemi'
import { contaDisegni, immaginePubblico, leggiPubblico, misuraPubblico, osservaPubblico, ridisegniMassimi } from '../supporto/pubblico'
import { ATTESA, calcia, finoAllaFine, finoAllEsito, nascondi } from '../supporto/serie'

const FORMATI = [
  { width: 320, height: 568, scena: 320 },
  { width: 360, height: 640, scena: 368 },
  { width: 390, height: 844, scena: 540 },
  { width: 430, height: 932, scena: 628 },
]
/** Le scene di s13-prato, con un tiro da 720 ms che segna. */
const SCENE = [
  { nome: 'rigore', modalita: 'rigori', seed: 42, gol: { u: -0.7, v: -0.2 } },
  { nome: 'punizione da sinistra', modalita: 'punizioni', seed: 3445, gol: { u: -0.3, v: 0.3 } },
  { nome: 'punizione dal centro', modalita: 'punizioni', seed: 1954, gol: { u: -0.5, v: 0.3 } },
  { nome: 'punizione da destra', modalita: 'punizioni', seed: 99, gol: { u: -0.3, v: 0.1 } },
] as const
const PRESSIONE = 720

// Valori di design §4, "Pubblico", scritti qui e non letti dal codice
const ABITI = ['#2C3E5C', '#5C2B33', '#2E4B3E', '#4A3A5C', '#5E4530', '#3A4854', '#1E2A3A', '#55524C', '#264C58', '#6A3B34']
const FONDO = '#1A2838'
const BUIO = { colore: '#0A121C', sotto: 0.14, sopra: 0.42 }
const PARAPETTO = { colore: [34, 56, 77], bordo: [58, 80, 104], altezza: { rigori: 0.44, punizioni: 0.26 }, massima: { rigori: 12, punizioni: 8 } }
const TRIBUNA = { x: 0, y: 5, z: -12 }

type Colore = [number, number, number]
const componenti = (esadecimale: string) => [1, 3, 5].map((i) => parseInt(esadecimale.slice(i, i + 2), 16)) as Colore
const colore = ({ dati, larghezza }: Pixel, x: number, y: number) => [...dati.subarray(4 * (y * larghezza + x), 4 * (y * larghezza + x) + 3)] as Colore
const vicino = (a: Colore, b: Colore, tolleranza: number) => a.every((c, i) => Math.abs(c - b[i]!) <= tolleranza)

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
const scenaLarga = (page: Page, larghezza: number) =>
  expect.poll(() => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(larghezza * 2)

/** Apre un tiro con l'orologio già fermo: il pubblico è al suo primo istante e tutto si ripete uguale. */
async function apriFermo(page: Page, seed: number, modalita: Modalita) {
  await page.clock.install({ time: 0 })
  await apriTiro(page, { seed, modalita })
  await page.clock.pauseAt(60_000)
  await apriTiro(page, { seed, modalita })
  await scenaLarga(page, page.viewportSize()!.width)
}

for (const { width, height, scena } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    for (const { nome, modalita, seed, gol } of SCENE) {
      test(`S15.1 S15.3 S15.11-S15.15 ${nome}: tribuna piena, contrasti, luminosità e tutto il resto fermo`, async ({ page, baseURL }) => {
        test.setTimeout(60_000)
        const problemi = registraProblemi(page, new URL(baseURL!).host)
        await scalda(page)
        await osservaPubblico(page)
        await apriFermo(page, seed, modalita)
        const p = creaProiezione(modalita, creaScenario(modalita, mescola(seed, 0)).partenza, width, scena)
        const scala = p.scala({ x: 0, y: 0, z: TRIBUNA.z })
        const cima = p.proietta(TRIBUNA).y
        const { leggi, misure, fotografa, cambiati } = await misuraPubblico(page, { cima, fine: p.yOrizzonte })

        // Parapetto (D48): liscio, da un bordo all'altro, fino al prato
        const { pubblico, alto } = await leggiPubblico(page)
        // Ciò che si misura è proprio ciò che si vede: al bordo, sopra il prato, non c'è altro davanti. La sfumatura del cielo
        // può arrotondarsi in modo diverso
        const bordo = await page.locator('#scena').evaluate((e) => {
          const c = Object.assign(document.createElement('canvas'), { width: 1, height: (e as HTMLCanvasElement).height }).getContext('2d')!
          c.drawImage(e as HTMLCanvasElement, -5, 0)
          return [...c.getImageData(0, 0, 1, c.canvas.height).data]
        })
        for (let y = 0; y < pubblico.altezza - 1; y++) {
          expect(vicino(colore(pubblico, 5, y), bordo.slice(4 * (y + alto)) as Colore, 2), `riga ${y}`).toBe(true)
        }
        const fine = Math.floor(p.yOrizzonte * 2) - alto
        let parapetto = fine
        while (vicino(colore(pubblico, 5, parapetto - 1), PARAPETTO.colore as Colore, 0)) parapetto--
        parapetto -= 2
        /** Pixel del parapetto di un altro colore: 1 px CSS di bordo e poi una tinta sola. */
        const macchie = (letto: Pixel) => {
          let quante = 0
          for (let y = parapetto; y < fine; y++) {
            const atteso = (y < parapetto + 2 ? PARAPETTO.bordo : PARAPETTO.colore) as Colore
            for (let x = 0; x < letto.larghezza; x++) if (!vicino(colore(letto, x, y), atteso, 0)) quante++
          }
          return quante
        }
        expect(macchie(pubblico), 'parapetto liscio').toBe(0)
        const altezza = p.yOrizzonte - (parapetto + alto) / 2
        expect(altezza).toBeLessThanOrEqual(PARAPETTO.massima[modalita])
        expect(Math.abs(altezza - PARAPETTO.altezza[modalita] * scala)).toBeLessThanOrEqual(1)

        // S15.1 S15.3: sopra il parapetto niente vuoti più larghi di uno spettatore, e abiti di almeno 5 colori
        const inizio = Math.round(cima * 2) - alto
        const altezzaTribuna = Math.round((p.yOrizzonte + 1) * 2) - alto - inizio
        const scurito = (esadecimale: string, y: number) => {
          const quota = BUIO.sopra + ((BUIO.sotto - BUIO.sopra) * (y - inizio)) / altezzaTribuna
          return componenti(esadecimale).map((c, i) => c * (1 - quota) + componenti(BUIO.colore)[i]! * quota) as Colore
        }
        let vuoto = 0
        const perAbito = new Map<string, number>()
        // Dalle spalle della fila più alta, il cui collo sta al massimo 0,8 m sotto la cima: più su si vede tra le teste
        for (let y = Math.max(0, inizio + Math.round(0.95 * scala * 2)); y < parapetto; y++) {
          const [fondo, abiti] = [scurito(FONDO, y), ABITI.map((a) => [a, scurito(a, y)] as const)]
          let tratto = 0
          for (let x = 0; x < pubblico.larghezza; x++) {
            const letto = colore(pubblico, x, y)
            // Stretto: un abito è quasi del colore del fondo
            tratto = vicino(letto, fondo, 1) ? tratto + 1 : 0
            vuoto = Math.max(vuoto, tratto)
            const abito = abiti.find(([, atteso]) => vicino(letto, atteso, 3))
            if (abito) perAbito.set(abito[0], (perAbito.get(abito[0]) ?? 0) + 1)
          }
        }
        expect(vuoto / 2, 'vuoto più largo').toBeLessThan(0.45 * scala)
        expect([...perAbito.values()].filter((quanti) => quanti > 100).length, 'abiti diversi').toBeGreaterThanOrEqual(5)

        // Dieci secondi di mira
        const contrasti = async (quando: string) => {
          const m = await misure()
          test.info().annotations.push({ type: `${nome}, ${quando}`, description: JSON.stringify(m, (_, v) => (typeof v === 'number' ? Number(v.toPrecision(4)) : v)) })
          // S15.13: il riquadro più chiaro è il peggiore, perché gli elementi sono più chiari
          for (const [elemento, tinta, minimo] of [
            ['pallone', '#F4F6F8', 4.5],
            ['maglia', '#FFC53D', 3],
            ['guanti', '#7DD3F5', 3],
            ['guanti in ombra', '#66C4EA', 3],
            ['bordo della barriera e filo della testa del portiere', '#F4F6F8', 3],
          ] as const) {
            expect(contrasto(luminanzaDi(tinta), m.riquadro), `${quando}: ${elemento}`).toBeGreaterThanOrEqual(minimo)
          }
          expect(m.rete, `${quando}: rete`).toBeGreaterThanOrEqual(2)
          // S15.14
          expect(contrasto(luminanzaDi('#F4F6F8'), m.punto), `${quando}: punto più chiaro`).toBeGreaterThanOrEqual(3)
          return m
        }
        await fotografa()
        for (let i = 0; i < 50; i++) {
          await page.clock.runFor(200)
          await leggi()
        }
        const mira = await contrasti('in mira')
        expect(mira.letture).toBe(50)
        expect(mira.variazione, 'S15.15 in mira').toBeLessThanOrEqual(0.1)
        // S15.11: fuori dalla zona del pubblico, prato compreso, non cambia nulla
        const fermi = await cambiati()
        expect(fermi.fuori, 'in mira').toBe(0)
        expect(fermi.dentro).toBeGreaterThan(500)

        // Attraverso la rete il pubblico si vede; nelle punizioni la porta sta sotto l'orizzonte
        const traversa = [-3, -2, -1.2, 1.2, 2, 3].map((x) => p.proietta({ x, y: 2.5, z: 0 }))
        const pali = () =>
          page.locator('#scena').evaluate((e, punti) => {
            // Una copia piccola: leggere più volte la scena fa scrivere un avviso in console
            const c = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })!
            return punti.map(({ x, y }) => {
              c.drawImage(e as HTMLCanvasElement, -Math.floor(x * 2), -Math.floor(y * 2 - 1))
              return [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)]
            })
          }, traversa)
        const bianca = traversa.map(() => [255, 255, 255])

        await calcia(page, PRESSIONE, gol)
        await finoAllEsito(page, 20)
        expect((await dati(page)).esito).toBe('Gol')
        for (let i = 0; i < 24; i++) {
          await page.clock.runFor(i < 18 ? 50 : 150)
          await leggi()
          // S15.12: la traversa resta davanti a braccia e saltelli
          if (i % 6 === 0) expect(await pali(), `traversa, lettura ${i}`).toEqual(bianca)
        }
        const esultanza = await contrasti('nell\'esultanza')
        expect(esultanza.salto, 'S15.15 niente lampeggi').toBeLessThan(0.1)
        expect(macchie((await leggiPubblico(page)).pubblico), 'parapetto fermo').toBe(0)

        // S15.11 da 1,95 s dopo l'esito, che è comparso da 1800-1820 ms
        await page.clock.runFor(150)
        await fotografa()
        await page.clock.runFor(25)
        expect((await dati(page)).fase).toBe('esito')
        expect((await cambiati()).fuori, 'dopo il gol').toBe(0)
        expect(problemi).toEqual([])
      })
    }
  })
}

/** Istanti a metà tra due aggiornamenti del pubblico, 12 al secondo: un fotogramma di ritardo non cambia ciò che si vede. */
const MEZZA_TACCA = 1000 / 24

const PROVE = [
  { modalita: 'rigori', seed: 2, gol: { u: 0.4, v: -0.33, ms: 600 }, altro: { u: 0, v: -0.8, ms: 1200 } },
  { modalita: 'punizioni', seed: 1954, gol: { u: 0.4, v: -0.38, ms: 600 }, altro: { u: -0.7, v: -0.24, ms: 600 } },
] as const

for (const { modalita, seed, gol, altro } of PROVE) {
  test(`S15.5-S15.9 ${modalita}: ondeggia uguale con e senza tiro, qualunque sia; solo il gol lo fa esultare, dall'esito al tiro successivo`, async ({ page }) => {
    test.setTimeout(60_000)
    await osservaPubblico(page)
    /** Ciò che si vede a ogni aggiornamento: fase, esito e immagine del pubblico. Il tiro, se c'è, comincia dopo mezzo secondo. */
    const registra = async (tiro?: { u: number; v: number; ms: number }, passo = 1) => {
      await apriTiro(page, { seed, modalita })
      const inizio = await page.evaluate(() => performance.now())
      const letti: { fase: string; esito: string; immagine: string }[] = []
      let adesso = inizio
      const finoA = async (ms: number) => {
        await page.clock.runFor(Math.round(inizio + ms - adesso))
        adesso = await page.evaluate(() => performance.now())
      }
      if (tiro) {
        await finoA(500)
        await calcia(page, tiro.ms, tiro)
        adesso = await page.evaluate(() => performance.now())
      }
      const primo = tiro ? 7 + Math.ceil((tiro.ms / 1000) * 12) : 0
      for (let n = primo; n < 60; n += passo) {
        await finoA((2 * n + 1) * MEZZA_TACCA)
        const { fase, esito } = await dati(page)
        letti[n] = { fase: fase!, esito: esito!, immagine: await immaginePubblico(page) }
      }
      return letti
    }
    await page.clock.install({ time: 0 })
    await apriTiro(page, { seed, modalita })
    await page.clock.pauseAt(60_000)
    const senza = await registra()
    const diversi = new Set(senza.map((l) => l.immagine)).size
    expect(diversi, 'in mira si muove a ogni aggiornamento').toBeGreaterThan(55)

    for (const tiro of [altro, gol]) {
      // Senza esultanza basta un aggiornamento sì e uno no
      const letti = await registra(tiro, tiro === gol ? 1 : 2)
      const conEsito = letti.filter((l) => l?.fase === 'esito')
      expect(conEsito[0]!.esito === 'Gol').toBe(tiro === gol)
      expect(letti.filter((l) => l?.fase === 'volo').length).toBeGreaterThan(1)
      const comparso = letti.findIndex((l) => l?.fase === 'esito')
      letti.forEach((l, n) => {
        const nome = `${l.esito || l.fase}, aggiornamento ${n - comparso} dall'esito`
        if (l.fase === 'esito' && l.esito === 'Gol') {
          // Il primo può cadere prima che qualcuno si muova; entro 0,3 s l'esultanza è cominciata
          if (n >= comparso + 2) expect(l.immagine === senza[n]!.immagine, nome).toBe(false)
        } else if (l.fase !== 'mira' || modalita === 'rigori') {
          // Nelle punizioni il tiro successivo parte da un altro punto e la tribuna si vede da lì
          expect(l.immagine === senza[n]!.immagine, nome).toBe(true)
        }
      })
      // S15.8: l'attesa resta di 2 s, 24 aggiornamenti
      const nuovo = letti.findIndex((l, n) => n > comparso && l?.fase === 'mira')
      if (nuovo > 0) expect(Math.abs(nuovo - comparso - 24)).toBeLessThanOrEqual(tiro === gol ? 1 : 2)
      if (tiro === gol) expect(nuovo).toBeGreaterThan(0)
    }
  })
}

test('S15.12 il pallone in aria passa davanti al pubblico', async ({ page }) => {
  await osservaPubblico(page)
  await apriFermo(page, 42, 'rigori')
  const scenario = creaScenario('rigori', mescola(42, 0))
  const p = creaProiezione('rigori', scenario.partenza, 360, 368)
  await calcia(page, 900, { u: 0.3, v: -0.45 })
  const { u, v } = await dati(page)
  const tiro = creaTiro(scenario, { u: Number(u), v: Number(v), potenza: potenzaDopo(900) })
  const [cima, fondo] = [p.proietta(TRIBUNA).y + 6, p.yOrizzonte - 16]
  let istante = 0
  while (!tiro.finito() && !istante) {
    tiro.passo()
    const { tempo, pallone } = tiro.istantanea()
    const { y } = p.proietta(pallone.posizione)
    if (tempo > 0.15 && y > cima && y < fondo) istante = tempo
  }
  expect(istante).toBeGreaterThan(0)
  await page.clock.runFor(Math.round(istante * 1000) + 5)
  expect((await dati(page)).fase).toBe('volo')
  const { x, y } = p.proietta(tiro.istantanea().pallone.posizione)
  const letto = await page.locator('#scena').evaluate((e, q) => {
    const { data } = (e as HTMLCanvasElement).getContext('2d')!.getImageData(Math.floor(q.x * 2), Math.floor(q.y * 2), 1, 1)
    return [...data.slice(0, 3)]
  }, { x, y })
  expect(letto).toEqual([244, 246, 248])
})

async function ruota(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height })
  await scenaLarga(page, width)
  await expect(page.locator('#ruota-telefono')).toBeVisible({ visible: width > height })
}

test('S15.18 nella scelta, sotto il velo e con la pagina nascosta non si anima; al ritorno riprende da dov\'era', async ({ page }) => {
  await osservaPubblico(page)
  const disegni = await contaDisegni(page)
  const durante = async (ms: number) => {
    const prima = await disegni()
    await page.clock.runFor(ms)
    return (await disegni()) - prima
  }
  await page.clock.install({ time: 0 })
  await page.goto('./?seed=2')
  await expect(page.locator('#gioco')).toHaveAttribute('data-fase', 'scelta')
  await page.clock.pauseAt(60_000)
  expect(await durante(3000), 'nella scelta').toBe(0)
  await apriTiro(page, { seed: 2 })
  await scenaLarga(page, 360)

  const inMira = async () => {
    const quanti = await durante(1000)
    expect(quanti, 'in mira').toBeGreaterThan(6)
    expect(quanti, 'in mira').toBeLessThanOrEqual(ridisegniMassimi(1000))
  }
  await inMira()
  // Su un tempo lungo i 12 al secondo sono esatti: il ciclo è uno solo
  const inDieciSecondi = await durante(10_000)
  expect(inDieciSecondi).toBeGreaterThanOrEqual(119)
  expect(inDieciSecondi).toBeLessThanOrEqual(ridisegniMassimi(10_000))
  let fermo = await immaginePubblico(page)
  await ruota(page, 640, 360)
  // Il fotogramma già chiesto non disegna
  expect(await durante(5000), 'sotto il velo').toBe(0)
  await ruota(page, 360, 640)
  expect((await immaginePubblico(page)) === fermo, 'al ritorno dal velo').toBe(true)
  await inMira()

  let mostra = await nascondi(page)
  // Il fotogramma già chiesto prima può ancora mostrare l'aggiornamento seguente
  expect(await durante(1000), 'appena nascosta').toBeLessThanOrEqual(1)
  fermo = await immaginePubblico(page)
  expect(await durante(30_000), 'con la pagina nascosta').toBe(0)
  await mostra()
  expect((await immaginePubblico(page)) === fermo, 'al ritorno in primo piano').toBe(true)
  await inMira()

  // L'esultanza si ferma e riprende insieme all'attesa del tiro successivo
  await calcia(page, 600, { u: 0.4, v: -0.33 })
  await finoAllEsito(page, 20)
  expect((await dati(page)).esito).toBe('Gol')
  await page.clock.runFor(1600)
  fermo = await immaginePubblico(page)
  await ruota(page, 640, 360)
  // Il movimento finale di pallone e scia prosegue anche lì, fino a 1,9 s
  await page.clock.runFor(400)
  expect(await durante(4600), 'esultanza sotto il velo').toBe(0)
  await ruota(page, 360, 640)
  expect((await immaginePubblico(page)) === fermo, 'esultanza al ritorno').toBe(true)
  mostra = await nascondi(page)
  await page.clock.runFor(30_000)
  await mostra()
  await page.clock.runFor(200)
  expect((await dati(page)).fase, 'l\'attesa è rimasta ferma').toBe('esito')
  expect((await immaginePubblico(page)) === fermo, 'l\'esultanza riprende').toBe(false)
  await page.clock.runFor(ATTESA - 1600 - 200 + 50)
  expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '2' })
})

test.describe('movimento ridotto', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  for (const { modalita, seed, gol } of PROVE) {
    test(`S15.4 S15.16 ${modalita}: gli stessi spettatori, fermi in mira e al gol, dopo la rotazione e in una pagina nuova`, async ({ page }) => {
      await scalda(page)
      await osservaPubblico(page)
      const disegni = await contaDisegni(page)
      await apriFermo(page, seed, modalita)
      const immagine = () => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())
      const [scena, pubblico, quanti] = [await immagine(), await immaginePubblico(page), await disegni()]
      await page.clock.runFor(5000)
      expect((await immagine()) === scena, 'in mira').toBe(true)
      expect(await disegni()).toBe(quanti)
      await ruota(page, 640, 360)
      await ruota(page, 360, 640)
      expect((await immagine()) === scena, 'dopo la rotazione').toBe(true)

      await calcia(page, gol.ms, gol)
      await finoAllEsito(page, 20)
      expect((await dati(page)).esito).toBe('Gol')
      for (let i = 0; i < 4; i++) {
        await page.clock.runFor(300)
        expect((await immaginePubblico(page)) === pubblico, 'al gol').toBe(true)
      }
      await page.clock.runFor(750)
      const ferma = await immagine()
      await page.clock.runFor(25)
      expect((await dati(page)).fase).toBe('esito')
      expect((await immagine()) === ferma, 'da 1,95 s dopo l\'esito').toBe(true)

      await apriTiro(page, { seed, modalita })
      expect((await immaginePubblico(page)) === pubblico, 'in una pagina nuova').toBe(true)
    })
  }

  test('S15.4 dopo "Rigioca" gli spettatori sono gli stessi', async ({ page }) => {
    await osservaPubblico(page)
    await apriFermo(page, 2, 'rigori')
    const pubblico = await immaginePubblico(page)
    await finoAllaFine(page)
    await page.locator('#rigioca').tap()
    expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '1' })
    expect((await immaginePubblico(page)) === pubblico).toBe(true)
  })
})
