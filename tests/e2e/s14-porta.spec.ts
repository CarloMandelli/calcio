import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import type { Modalita, Vec3 } from '../../src/comune/tipi'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaFineTiro } from '../../src/rendering/fine-tiro'
import { creaProiezione, type Proiezione } from '../../src/rendering/proiezione'
import { creaScenario, type Scenario } from '../../src/simulazione/scenario'
import { creaTiro, istantaneaIniziale } from '../../src/simulazione/tiro'
import { apriRegistrando, type Finestra, type Punto } from '../supporto/disegni'
import { MISURE } from '../supporto/misure'
import { ALTEZZA_PORTA, cercaRete, filiDiritti, META_PORTA, misuraOmbre, osservaPali, profiliPali, scostamentoDallaGriglia, sfondoDaLetti } from '../supporto/porta'
import { leggiTerrenoEScena, osservaTerreno, type Pixel } from '../supporto/prato'
import { registraProblemi } from '../supporto/problemi'
import { leggiPubblico, nascondiPubblico, osservaPubblico, senzaPubblico } from '../supporto/pubblico'
import { calcia, finoAllEsito, fotogrammiRadi } from '../supporto/serie'

const FORMATI = [
  { width: 320, height: 568, scena: 320 },
  { width: 360, height: 640, scena: 368 },
  { width: 390, height: 844, scena: 540 },
  { width: 430, height: 932, scena: 628 },
]
/** Le scene di s13-prato, con un tiro che finisce sul palo. */
const SCENE = [
  { nome: 'rigore', modalita: 'rigori', seed: 42, palo: { u: -0.62, v: -0.38 } },
  { nome: 'punizione da sinistra', modalita: 'punizioni', seed: 3445, palo: { u: -0.34, v: 0.34 } },
  { nome: 'punizione dal centro', modalita: 'punizioni', seed: 1954, palo: { u: -0.62, v: 0.32 } },
  { nome: 'punizione da destra', modalita: 'punizioni', seed: 99, palo: { u: -0.38, v: 0.26 } },
] as const

const colore = ({ dati, larghezza }: Pixel, x: number, y: number) => [...dati.subarray(4 * (y * larghezza + x), 4 * (y * larghezza + x) + 3)]
const immagine = (page: Page) => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())

const xPortiere = (scenario: Scenario) => istantaneaIniziale(scenario).portiere!.centro.x

/** Punto dello schermo coperto dal portiere fermo o da un giocatore, bordi compresi. */
function coperto(scenario: Scenario, p: Proiezione) {
  const corpi: { q: Vec3; meta: number; alto: number }[] = [{ q: { x: xPortiere(scenario), y: 0, z: 0 }, meta: 0.6, alto: 2.1 }]
  if (scenario.modalita === 'punizioni') {
    for (const { x, z } of scenario.barriera.giocatori) corpi.push({ q: { x, y: 0, z }, meta: 0.45, alto: 2 })
  }
  const zone = corpi.map(({ q, meta, alto }) => {
    const [base, cima] = [p.proietta(q), p.proietta({ ...q, y: alto })]
    return { base, cima, meta: meta * p.scala(q) + 2 }
  })
  const palla = p.proietta(scenario.partenza)
  return ({ x, y }: Punto) =>
    zone.some((z) => Math.abs(x - z.base.x) <= z.meta && y <= z.base.y + 6 && y >= z.cima.y - 2) || Math.hypot(x - palla.x, y - palla.y) < 20
}

for (const { width, height, scena } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    for (const { nome, modalita, seed, palo } of SCENE) {
      test(`S14.1-S14.5 S14.7 S14.8 ${nome}: pali tondi, ombre, bordi e rete morbida`, async ({ page, baseURL }) => {
        const problemi = registraProblemi(page, new URL(baseURL!).host)
        const scenario = creaScenario(modalita, mescola(seed, 0))
        const p = creaProiezione(modalita, scenario.partenza, width, scena)
        await osservaTerreno(page)
        await osservaPubblico(page)
        const pali = await osservaPali(page, p)
        await apriRegistrando(page, seed, modalita)
        await expect.poll(() => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(width * 2)

        const { terreno, scena: vista, cima } = await leggiTerrenoEScena(page)
        // Con l'orologio fermo è il pubblico che si vede nella scena appena letta
        const dietroAllaRete = await leggiPubblico(page)
        const misure: Record<string, unknown> = {}
        const controllaPali = async (quando: string) => {
          // Il pubblico si muove: si legge quello dietro ai pali osservati
          const letti = await pali.leggi()
          const profili = profiliPali(letti, p, sfondoDaLetti({ terreno, cima, ...(await leggiPubblico(page)) }))
          for (const [parte, letti] of Object.entries(profili)) {
            const [quota, bordo, rapporto, spessore] = [
              Math.min(...letti.map((q) => q.quota)),
              Math.max(...letti.map((q) => q.bordo)),
              Math.max(...letti.map((q) => q.ombra / q.luce)),
              Math.min(...letti.map((q) => q.spessore)),
            ]
            const [contrastoLuce, quotaLuce] = [Math.min(...letti.map((q) => q.contrastoLuce)), Math.min(...letti.map((q) => q.quotaLuce))]
            misure[`${quando} ${parte}`] = { quota, contrastoLuce, quotaLuce, bordo, rapporto, spessore }
            // S14.1: chiari a sinistra e in alto, scuri a destra e in basso, sui due pali allo stesso modo
            expect(rapporto, `${quando}, ${parte}: ombra rispetto alla luce`).toBeLessThan(0.75)
            // S14.3
            expect(bordo, `${quando}, ${parte}: bordo interno`).toBeLessThanOrEqual(1)
            expect(spessore, `${quando}, ${parte}: spessore`).toBeGreaterThanOrEqual(2.5)
            // S14.4. Dorata la luce ha 3:1 di poco: un pixel coperto in parte non ci arriva, e su pali da 3 px i pixel
            // interi possono essere meno di metà. Con "Palo" conta quindi quanto spessore occupa la fascia
            expect(contrastoLuce, `${quando}, ${parte}: contrasto della luce`).toBeGreaterThanOrEqual(3)
            expect(quando === 'in mira' ? quota : quotaLuce, `${quando}, ${parte}: quota a 3:1`).toBeGreaterThanOrEqual(0.5)
          }
        }
        await controllaPali('in mira')

        // S14.2
        const ombre = misuraOmbre({ terreno, cima }, p)
        misure.ombre = ombre
        for (const [i, ombra] of ombre.entries()) {
          const palo = `ombra del palo ${i === 0 ? 'sinistro' : 'destro'}`
          expect(ombra.minimo, `${palo}: più scura del prato fin dalla base`).toBeGreaterThan(1.2)
          expect(ombra.medio, palo).toBeGreaterThan(1.4)
          expect(ombra.opposto, `${palo}: non dall'altra parte`).toBeLessThan(1.1)
          expect(ombra.spessore, `${palo}: spessore`).toBeGreaterThanOrEqual(1.2)
          expect(ombra.oltreIlPalo, `${palo}: si vede oltre il palo`).toBeGreaterThan(4)
          expect(ombra.linea, `${palo}: la linea di porta resta bianca`).toBeGreaterThanOrEqual(252)
        }

        // S14.5
        const aRiposo = JSON.parse(await page.evaluate(() => (window as Finestra).reteARiposo)) as Punto[]
        expect(aRiposo).toHaveLength(filiDiritti().flat().length)
        misure.scostamento = scostamentoDallaGriglia(aRiposo, p)
        expect(misure.scostamento).toBeGreaterThanOrEqual(2)

        // S14.7: la rete non copre portiere e linea di porta; tra i fili si vede il fondo
        const nascosto = coperto(scenario, p)
        const petto = p.proietta({ x: xPortiere(scenario), y: 1.3, z: 0 })
        const portiereLibero = scenario.modalita === 'rigori' || scenario.barriera.giocatori.every((g) => Math.abs(p.proietta({ ...g, y: 1.2 }).x - petto.x) > 0.5 * p.scala({ ...g, y: 0 }))
        if (portiereLibero) expect(colore(vista, Math.floor(petto.x * 2), Math.floor(petto.y * 2))).toEqual([255, 197, 61])
        let linea = 0
        for (let x = -3.5; x <= 3.5; x += 0.1) {
          const q = p.proietta({ x, y: 0, z: 0 })
          if (nascosto(q)) continue
          linea++
          expect(Math.min(...colore(vista, Math.floor(q.x * 2), Math.floor((q.y + 0.75) * 2))), `linea di porta a ${x} m`).toBeGreaterThanOrEqual(252)
        }
        expect(linea).toBeGreaterThan(10)
        // I fili ci sono a ogni altezza, anche davanti agli spettatori
        const fili = cercaRete({ terreno, scena: vista, cima, ...dietroAllaRete }, p, nascosto)
        misure.fili = fili
        for (const parte of ['bassa', 'alta'] as const) {
          expect(fili[parte].punti, `rete ${parte}`).toBeGreaterThan(50)
          expect(fili[parte].visti / fili[parte].punti, `rete ${parte}: fili visti`).toBeGreaterThan(0.95)
        }
        // Nelle punizioni la visuale è più alta della porta: dietro la rete c'è solo il prato
        if (modalita === 'rigori') {
          expect(fili.davantiAlPubblico.punti, 'rete davanti al pubblico').toBeGreaterThan(50)
          expect(fili.davantiAlPubblico.visti / fili.davantiAlPubblico.punti, 'fili visti davanti al pubblico').toBeGreaterThan(0.95)
        } else expect(fili.davantiAlPubblico.punti).toBe(0)
        const conto = { punti: 0, fondo: 0 }
        for (let x = -3.3; x <= 3.3; x += 0.04) {
          for (let y = 0.1; y <= 1.3; y += 0.04) {
            const q = p.proietta({ x, y, z: -1.5 })
            const [i, j] = [Math.floor(q.x * 2), Math.floor(q.y * 2)]
            if (nascosto(q) || j - cima < 4) continue
            conto.punti++
            if (String(colore(vista, i, j)) === String(colore(terreno, i, j - cima))) conto.fondo++
          }
        }
        misure.fondo = conto.fondo / conto.punti
        expect(conto.punti).toBeGreaterThan(200)
        expect(misure.fondo, 'il fondo si vede tra i fili').toBeGreaterThan(0.2)
        expect(misure.fondo, 'i fili si vedono').toBeLessThan(0.9)

        // S14.8
        await nascondiPubblico(page, true)
        await page.clock.runFor(100)
        const prima = await immagine(page)
        await page.clock.runFor(1000)
        expect((await immagine(page)) === prima, 'ferma dopo 1 s').toBe(true)
        await nascondiPubblico(page, false)

        // S14.4: con "Palo" cambiano le tinte, non le fasce; la rete resta a riposo
        await fotogrammiRadi(page)
        await calcia(page, 900, palo)
        await finoAllEsito(page)
        await expect(page.locator('#gioco')).toHaveAttribute('data-esito', 'Palo')
        await pali.riprendi()
        await page.clock.runFor(100)
        await controllaPali('con "Palo"')
        const fotogrammi = await page.evaluate(() => (window as Finestra).fotogrammi)
        expect(fotogrammi.every((f) => f.rete === ''), 'S14.14 rete ferma').toBe(true)
        test.info().annotations.push({ type: nome, description: JSON.stringify(misure, (_, v) => (typeof v === 'number' ? Number(v.toPrecision(3)) : v)) })
        expect(problemi).toEqual([])
      })
    }
  })
}

/** Gol al 50% di potenza che arrivano al fondo senza deviazioni. */
const GOL: { modalita: Modalita; seed: number; u: number; v: number }[] = [
  { modalita: 'rigori', seed: 2, u: 0.45, v: -0.28 },
  { modalita: 'punizioni', seed: 1954, u: 0.4, v: -0.38 },
]

for (const { width, height, scena } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    for (const { modalita, seed, u, v } of GOL) {
      test(`S14.7 S14.10 S14.12 ${modalita}: sul gol la rete si gonfia di almeno 4 px dove arriva il pallone e torna a riposo`, async ({ page }) => {
        await senzaPubblico(page)
        await apriRegistrando(page, seed, modalita)
        const scenario = creaScenario(modalita, mescola(seed, 0))
        const p = creaProiezione(modalita, scenario.partenza, width, scena)
        const tiro = creaTiro(scenario, { u, v, potenza: potenzaDopo(600) })
        while (!tiro.finito()) tiro.passo()
        const finale = tiro.istantanea()
        expect(finale).toMatchObject({ esito: 'Gol', ultimoContatto: null })
        const [tocco] = creaFineTiro(finale, MISURE).tocchi
        expect(tocco!.verso.z).toBe(-1)

        await calcia(page, 600, { u, v })
        const partenza = await page.evaluate(() => performance.now())
        await finoAllEsito(page, 16)
        await expect(page.locator('#gioco')).toHaveAttribute('data-esito', 'Gol')
        await page.clock.runFor(200)
        // Il pallone sta davanti alla rete gonfia
        const { fotogrammi: visti, aRiposo } = await page.evaluate(() => ({ fotogrammi: (window as Finestra).fotogrammi, aRiposo: (window as Finestra).reteARiposo }))
        const pallone = visti.at(-1)!.pallone!
        const pixel = await page.locator('#scena').evaluate((e, q) => {
          const c = e as HTMLCanvasElement
          return [...c.getContext('2d')!.getImageData(Math.floor(q.x * 2), Math.floor(q.y * 2), 1, 1).data]
        }, pallone)
        expect(pixel).toEqual([244, 246, 248, 255])

        await page.clock.runFor(1700)
        const ferma = await immagine(page)
        await page.clock.runFor(60)
        expect((await immagine(page)) === ferma, 'ferma 1,9 s dopo l\'esito').toBe(true)

        const fotogrammi = await page.evaluate(() => (window as Finestra).fotogrammi)
        const riposo = JSON.parse(aRiposo) as Punto[]
        let massimo = { px: 0, dove: riposo[0]! }
        const mossi: number[] = []
        for (const { t, rete } of fotogrammi) {
          if (rete === '') continue
          mossi.push((t - partenza) / 1000 - 1 / 240 - finale.tempo)
          const vertici = JSON.parse(rete) as Punto[]
          expect(vertici).toHaveLength(riposo.length)
          vertici.forEach((q, i) => {
            const px = Math.hypot(q.x - riposo[i]!.x, q.y - riposo[i]!.y)
            if (px > massimo.px) massimo = { px, dove: riposo[i]! }
          })
        }
        test.info().annotations.push({ type: modalita, description: `${massimo.px.toFixed(1)} px` })
        expect(massimo.px).toBeGreaterThanOrEqual(4)
        // Attorno al punto toccato: le maglie accanto si stringono verso di lui
        const centro = p.proietta(tocco!.punto)
        expect(Math.hypot(massimo.dove.x - centro.x, massimo.dove.y - centro.y)).toBeLessThan(1.2 * p.scala(tocco!.punto))
        expect(mossi[0]!).toBeGreaterThanOrEqual(tocco!.tempo - 0.002)
        expect(mossi[0]!, 'comincia entro 50 ms').toBeLessThan(tocco!.tempo + 0.05)
        expect(mossi.at(-1)!, 'finisce').toBeLessThan(1.5)
        expect(fotogrammi.at(-1)!.rete, 'a riposo').toBe('')
      })
    }
  })
}

for (const { nome, seed, u, v, ms, esito } of [
  { nome: 'fermato dalla barriera', seed: 1954, u: -0.7, v: -0.24, ms: 900, esito: 'Barriera' },
  { nome: 'finito contro l\'esterno della rete', seed: 99, u: -0.42, v: 0.32, ms: 900, esito: 'Fuori' },
]) {
  test(`S14.14 punizioni: un pallone ${nome} non muove la rete e non la attraversa`, async ({ page }) => {
    await apriRegistrando(page, seed, 'punizioni')
    const scenario = creaScenario('punizioni', mescola(seed, 0))
    const p = creaProiezione('punizioni', scenario.partenza, 360, 368)
    const prima = await page.evaluate(() => (window as Finestra).reteARiposo)
    await calcia(page, ms, { u, v })
    await finoAllEsito(page, 16)
    await expect(page.locator('#gioco')).toHaveAttribute('data-esito', esito)
    await page.clock.runFor(1700)
    const { fotogrammi, dopo } = await page.evaluate(() => ({ fotogrammi: (window as Finestra).fotogrammi, dopo: (window as Finestra).reteARiposo }))
    expect(fotogrammi.length).toBeGreaterThan(60)
    expect(fotogrammi.every((f) => f.rete === '')).toBe(true)
    expect(dopo).toBe(prima)
    if (esito !== 'Fuori') return
    // Fermo a terra accanto al fianco, dal lato esterno
    const tiro = creaTiro(scenario, { u, v, potenza: potenzaDopo(ms) })
    while (!tiro.finito()) tiro.passo()
    const fermo = creaFineTiro(tiro.istantanea(), MISURE).posizione(1.5)
    expect(Math.abs(fermo.x)).toBeCloseTo(3.83, 6)
    const visto = fotogrammi.at(-1)!.pallone
    if (visto) expect(Math.hypot(visto.x - p.proietta(fermo).x, visto.y - p.proietta(fermo).y)).toBeLessThan(1)
  })
}

test('le misure della porta sono quelle di S4.1', () => {
  expect([2 * META_PORTA, ALTEZZA_PORTA]).toEqual([MISURE.larghezzaPorta, MISURE.altezzaPorta])
})
