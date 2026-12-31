import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { interpola } from '../../src/comune/vettori'
import { potenzaDopo } from '../../src/gioco/potenza'
import { visibili, type Situazione } from '../../src/rendering/fine-tiro'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro } from '../../src/simulazione/tiro'
import { apriRegistrando as apri, scartoPortiere, type Finestra, type Punto } from '../supporto/disegni'
import { dito } from '../supporto/gesti'
import { MISURE } from '../supporto/misure'
import { tiroMostrato } from '../supporto/movimento'
import { ridisegniMassimi, senzaPubblico } from '../supporto/pubblico'
import { ATTESA, dopoLEsito } from '../supporto/serie'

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
  { nome: 'gol alto', situazione: 'A', rete: true, seed: 2, u: -0.53, v: -0.27, ms: 1200 },
  { nome: 'gol dopo un palo', situazione: 'A', rete: true, seed: 2, u: 0.698, v: -0.1, ms: 150 },
  { nome: 'gol che non arriva alla rete', situazione: 'A', rete: false, seed: 40, u: 0.4, v: -0.5, ms: 360 },
  { nome: 'fuori sopra la traversa', situazione: 'B', rete: false, seed: 0, u: 0.4, v: -0.5, ms: 900 },
  { nome: 'palo oltre la traversa', situazione: 'B', rete: false, seed: 2, u: 0.4, v: -0.5, ms: 600 },
  { nome: 'parata sopra la traversa', situazione: 'B', rete: false, seed: 713, u: 0.5, v: -0.42, ms: 900 },
  { nome: 'parata a lato', situazione: 'B', rete: false, seed: 218, u: 0.74, v: -0.2, ms: 838 },
  { nome: 'palo che torna in campo', situazione: 'C', rete: false, seed: 2, u: 0.5, v: -0.378, ms: 900 },
  { nome: 'parata respinta', situazione: 'C', rete: false, seed: 0, u: 0.5, v: 0.2, ms: 360 },
  { nome: 'parata trattenuta', situazione: 'D', rete: false, seed: 228, u: 0.4, v: -0.6, ms: 360 },
  { nome: 'palo fermo sulla traversa', situazione: 'D', rete: false, seed: 620116, u: -0.02, v: -0.72, ms: 311 },
]

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
const immagine = (page: Page) => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())
const quantiDisegni = (page: Page) => page.evaluate(() => (window as Finestra).fotogrammi.length)

/** Tira e dà la fine simulata, il movimento atteso, quando compare l'esito e l'istante della partenza. */
async function tira(page: Page, { nome, u, v, ms, seed, situazione }: Tiro, { indice = 0, ridotto = false } = {}) {
  const area = (await page.locator('#pallone').boundingBox())!
  const punto = { x: area.x + (area.width / 2) * (1 + u), y: area.y + (area.height / 2) * (1 - v) }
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
  const { svolto: { finale }, portiere, fine: movimento, pallone, corpo } = tiroMostrato(creaScenario('rigori', mescola(seed, indice)), comando, { ridotto })
  expect(movimento.situazione).toBe(situazione)
  if (nome.startsWith('parata')) expect(finale.esito).toBe('Parata')
  // Dopo una presa l'esito compare prima della fine della simulazione (S16.12)
  return { finale, movimento, portiere, pallone, corpo, esito: portiere.esito, partenza, comando }
}

/** Fino a `ms` dopo la comparsa dell'esito. */
const finoA = (page: Page, tempo: number, ms: number) => page.clock.runFor(Math.round(tempo * 1000 + ms))

async function registrati(page: Page) {
  return page.evaluate(() => {
    const { fotogrammi, esitoVisto } = window as Finestra
    return { fotogrammi, esitoVisto }
  })
}

/** Un istante prima che la serie prosegua. */
async function finoAPrimaDelNuovoTiro(page: Page) {
  const { esitoVisto } = await registrati(page)
  const adesso = await page.evaluate(() => performance.now())
  await page.clock.runFor(Math.floor(esitoVisto + ATTESA - 1 - adesso))
  expect((await dati(page)).fase).toBe('esito')
}

const distanza = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y)

for (const { width, height, scena } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    for (const caso of TIRI) {
      test(`S7.1 S7.2 S7.3 ${caso.nome}: situazione ${caso.situazione}`, async ({ page }) => {
        await senzaPubblico(page)
        await apri(page, caso.seed)
        const { finale, movimento, portiere, pallone, corpo, esito, partenza } = await tira(page, caso)
        // 1,9 s di movimento più un passo e un fotogramma; poi ferma finché si prepara il tiro successivo
        await finoA(page, esito, 1930)
        const ferma = await immagine(page)
        const disegni = await quantiDisegni(page)
        await finoAPrimaDelNuovoTiro(page)
        expect((await immagine(page)) === ferma, 'scena ferma da 1,93 s dopo l\'esito').toBe(true)
        expect(await quantiDisegni(page)).toBe(disegni)

        // data-esito appena la simulazione finisce, o il pallone è bloccato, con il riquadro
        const { fotogrammi, esitoVisto } = await registrati(page)
        expect((await dati(page)).esito).toBe(finale.esito)
        await expect(page.locator('#esito .titolo')).toBeVisible()
        const ritardo = esitoVisto - partenza - esito * 1000
        expect(ritardo).toBeGreaterThan(-1)
        expect(ritardo).toBeLessThanOrEqual(21)

        const p = creaProiezione('rigori', PARTENZA, width, scena)
        const alto = p.proietta({ x: -3.78, y: 2.56, z: 0 })
        const basso = p.proietta({ x: 3.78, y: 0, z: 0 })
        const inPorta = ({ x, y }: Punto) => x >= alto.x && x <= basso.x && y >= alto.y && y <= basso.y
        const dopo = fotogrammi.filter((f) => f.esito !== '')
        expect(dopo.length).toBeGreaterThan(20)
        const fermo = dopo.at(-1)!.portiere
        const mossi: number[] = []
        // Prima dell'esito il portiere segue la simulazione fino allo stacco, poi il suo movimento
        for (const f of fotogrammi.filter((f) => f.esito === '')) {
          const t = Math.max(0, (f.t - partenza) / 1000 - DT)
          expect(scartoPortiere(f, corpo(t), p), `portiere a ${t} dalla partenza`).toBeLessThan(0.1)
          expect(f.parata, 'bordo bianco solo con l\'esito').toBe(false)
        }
        for (const f of dopo) {
          const t = Math.max(0, (f.t - partenza) / 1000 - DT - esito)
          const attesi = portiere.presa ? { pallone: true } : visibili(movimento, t, p, MISURE)
          // Ai bordi delle regole basta un millisecondo di differenza
          if (portiere.presa || [-0.002, 0.002].every((e) => visibili(movimento, Math.max(0, t + e), p, MISURE).pallone === attesi.pallone)) {
            expect(f.pallone !== null, `pallone disegnato a ${t}`).toBe(attesi.pallone)
          }
          if (f.pallone) expect(distanza(f.pallone, p.proietta(pallone(esito + t))), `pallone a ${t}`).toBeLessThan(1)
          if (caso.situazione === 'B') {
            for (const q of [f.pallone, f.ombra]) if (q) expect(inPorta(q), `in porta a ${t}`).toBe(false)
          }
          // Il portiere cade, si rialza ed è fermo, con ogni esito
          expect(scartoPortiere(f, corpo(esito + t), p), `portiere a ${t}`).toBeLessThan(0.1)
          if (esito + t > portiere.fine + 0.002) expect(f.portiere === fermo, `portiere fermo a ${t}`).toBe(true)
          expect(f.parata).toBe(finale.esito === 'Parata')
          if (f.rete !== '') mossi.push(t)
        }
        expect(fotogrammi.filter((f) => f.esito === '').every((f) => f.rete === '')).toBe(true)

        // S14.10 S14.12 S14.13 S14.14: la rete si gonfia da quando il pallone la tocca e torna a riposo entro 0,8 s
        expect(movimento.toccoRete !== null).toBe(caso.rete)
        if (movimento.toccoRete) {
          const { tempo } = movimento.toccoRete
          expect(mossi[0]!).toBeGreaterThanOrEqual(tempo - 0.002)
          expect(mossi[0]!).toBeLessThan(tempo + 0.05)
          const ultimo = Math.min(1.5, movimento.tocchi.at(-1)!.tempo + 0.8)
          expect(mossi.at(-1)!).toBeLessThan(ultimo + 0.002)
          expect(mossi.at(-1)!, 'si vede a lungo').toBeGreaterThan(tempo + 0.3)
          // Un movimento solo, senza interruzioni: un fotogramma ogni 16 ms
          mossi.slice(1).forEach((t, i) => expect(t - mossi[i]!).toBeLessThan(0.021))
        } else expect(mossi).toEqual([])
      })
    }
  })
}

test('S7.2 D16: un pallone tornato in campo e ancora in aria sparisce a 1,5 s, poi la scena è ferma', async ({ page }) => {
  await senzaPubblico(page)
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

  await finoA(page, finale.tempo, 1930)
  expect((await dati(page)).esito).toBe('Palo')
  const ferma = await immagine(page)
  await finoAPrimaDelNuovoTiro(page)
  expect((await immagine(page)) === ferma, 'scena ferma da 1,93 s dopo l\'esito').toBe(true)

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
  test(`S7.6 toccando i comandi ${ms} ms dopo l'esito il movimento finisce, e il tiro successivo riparte da capo`, async ({ page }) => {
    await senzaPubblico(page)
    await apri(page, GOL.seed)
    const iniziale = await immagine(page)
    const { finale } = await tira(page, GOL)
    await finoA(page, finale.tempo, ms)
    expect((await dati(page)).fase).toBe('esito')
    for (const comando of ['#azione', '#pallone']) {
      const r = (await page.locator(comando).boundingBox())!
      await page.touchscreen.tap(r.x + r.width / 3, r.y + r.height / 3)
    }
    await finoAPrimaDelNuovoTiro(page)
    await dopoLEsito(page, 16)
    expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '2', u: '0', v: '0' })
    expect((await immagine(page)) === iniziale).toBe(true)
    const disegni = await quantiDisegni(page)
    const quanteFasce = () => page.evaluate(() => (window as Finestra).fasce.length)
    const fasce = await quanteFasce()
    await page.clock.runFor(2500)
    expect(await quantiDisegni(page), 'nessun ciclo rimasto acceso').toBe(disegni)
    expect((await quanteFasce()) - fasce, 'solo il pubblico, 12 volte al secondo').toBeLessThanOrEqual(ridisegniMassimi(2500))
    expect((await immagine(page)) === iniziale).toBe(true)

    // Il tiro dopo parte dal dischetto con la rete ferma
    const { comando, partenza } = await tira(page, { ...GOL, u: 0, v: -0.2, ms: 900 }, { indice: 1 })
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
    expect(fotogrammi.every((f) => f.rete === '')).toBe(true)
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
  await page.clock.runFor(1400)
  const ultimo = (await registrati(page)).fotogrammi.at(-1)!
  expect(distanza(ultimo.pallone!, p.proietta(movimento.posizione(1.5)))).toBeLessThan(0.01)
  expect(ultimo.rete, 'rete a riposo').toBe('')
  // Anche l'attesa è rimasta ferma con la pagina: l'esito si vede ancora, poi la serie prosegue
  expect(await dati(page)).toMatchObject({ fase: 'esito', esito: 'Gol', gol: '1' })
  await page.clock.runFor(200)
  expect(await dati(page)).toMatchObject({ fase: 'mira', tiro: '2', gol: '1' })
})

test.describe('movimento ridotto', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  test('S14.15 la rete non si gonfia e non c\'è scia, ma il pallone completa il movimento e si ferma alla rete a riposo', async ({ page }) => {
    await apri(page, GOL.seed)
    const { finale, movimento, partenza } = await tira(page, GOL, { ridotto: true })
    await finoA(page, finale.tempo, 1980)
    const { fotogrammi } = await registrati(page)
    expect(movimento.toccoRete).not.toBeNull()
    expect(movimento.tocchi).toEqual([])
    expect(fotogrammi.every((f) => f.rete === '')).toBe(true)
    expect(fotogrammi.every((f) => f.scia === 0)).toBe(true)
    const p = creaProiezione('rigori', PARTENZA, 360, 368)
    expect(distanza(fotogrammi.at(-1)!.pallone!, p.proietta(movimento.posizione(1.5)))).toBeLessThan(0.01)
    const dopo = fotogrammi.filter((f) => f.esito !== '')
    expect(new Set(dopo.map((f) => `${f.pallone!.x} ${f.pallone!.y}`)).size).toBeGreaterThan(3)
    for (const f of dopo) {
      const t = Math.max(0, (f.t - partenza) / 1000 - DT - finale.tempo)
      expect(distanza(f.pallone!, p.proietta(movimento.posizione(t))), `pallone a ${t}`).toBeLessThan(1)
    }
  })
})

test('con il movimento normale la scia segue il pallone dopo l\'esito e poi si spegne', async ({ page }) => {
  await apri(page, 2)
  const { finale } = await tira(page, TIRI[1]!)
  await finoA(page, finale.tempo, 1980)
  const dopo = (await registrati(page)).fotogrammi.filter((f) => f.esito !== '')
  // A 0,6 s i punti del volo sono spariti: ciò che si vede è del movimento finale
  const tardi = dopo.filter((f) => f.t - dopo[0]!.t > 600 && f.t - dopo[0]!.t < 700)
  expect(tardi.length).toBeGreaterThan(0)
  expect(tardi.every((f) => f.scia > 0)).toBe(true)
  expect(dopo.at(-1)!.scia).toBe(0)
})
