import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import type { Modalita } from '../../src/comune/tipi'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { simulaTiro } from '../../src/simulazione/tiro'
import { apriTiro } from '../supporto/apertura'
import { apriRegistrando, type Finestra } from '../supporto/disegni'
import { contrasto, immagineTerreno, leggiTerrenoEScena, luminanzaDi, misuraPrato, osservaTerreno, type Pixel } from '../supporto/prato'
import { registraProblemi } from '../supporto/problemi'
import { senzaPubblico } from '../supporto/pubblico'
import { calcia, finoAllEsito } from '../supporto/serie'

const FORMATI = [
  { width: 320, height: 568, scena: 320 },
  { width: 360, height: 640, scena: 368 },
  { width: 390, height: 844, scena: 540 },
  { width: 430, height: 932, scena: 628 },
]
/** Un rigore e una punizione da ciascuna zona. `lato` è il segno di x alla partenza. */
const SCENE: { nome: string; modalita: Modalita; seed: number; lato: number }[] = [
  { nome: 'rigore', modalita: 'rigori', seed: 42, lato: 0 },
  { nome: 'punizione da sinistra', modalita: 'punizioni', seed: 3445, lato: -1 },
  { nome: 'punizione dal centro', modalita: 'punizioni', seed: 1954, lato: 0 },
  { nome: 'punizione da destra', modalita: 'punizioni', seed: 99, lato: 1 },
]
/** Le zone laterali cominciano oltre questa distanza dal centro, in m. */
const META_ZONA_CENTRALE = 4

const colore = ({ dati, larghezza }: Pixel, i: number, j: number) => [...dati.subarray(4 * (j * larghezza + i), 4 * (j * larghezza + i) + 3)]

const scenaPronta = (page: Page, larghezza: number) =>
  expect.poll(() => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(larghezza * 2)

for (const { width, height, scena } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    for (const { nome, modalita, seed, lato } of SCENE) {
      test(`S12.1 S12.3 S12.4 S13.1 S13.2 S13.3 ${nome}: fili nitidi vicino al pallone e tenui in porta, strisce e contrasti`, async ({ page, baseURL }) => {
        const problemi = registraProblemi(page, new URL(baseURL!).host)
        await osservaTerreno(page)
        await apriTiro(page, { seed, modalita })
        await scenaPronta(page, width)
        const { partenza } = creaScenario(modalita, mescola(seed, 0))
        expect(Math.abs(partenza.x) < META_ZONA_CENTRALE ? 0 : Math.sign(partenza.x)).toBe(lato)
        const letti = await leggiTerrenoEScena(page)

        // Il terreno letto è proprio quello che si vede: uguale sotto il pallone e lungo i lati, dove non c'è altro
        const { terreno, scena: vista, cima } = letti
        expect([terreno.larghezza, vista.larghezza, cima + terreno.altezza]).toEqual([width * 2, width * 2, scena * 2])
        let diversi = 0
        for (let j = 4; j < terreno.altezza; j++) {
          for (let i = 0; i < terreno.larghezza; i++) {
            if (j < terreno.altezza - 16 && i > 5 && i < terreno.larghezza - 6) continue
            if (String(colore(terreno, i, j)) !== String(colore(vista, i, j + cima))) diversi++
          }
        }
        expect(diversi, 'pixel diversi tra terreno e scena').toBe(0)

        // Nessun filo sulla linea di porta: al centro dello spessore minimo di 1,5 px resta bianca
        const p = creaProiezione(modalita, partenza, width, scena)
        for (const x of [-3, -1.5, 0, 1.5, 3]) {
          const q = p.proietta({ x, y: 0, z: 0 })
          const letto = colore(terreno, Math.floor(q.x * 2), Math.floor((q.y + 0.75) * 2) - cima)
          expect(Math.min(...letto), `linea di porta a ${x} m: ${letto}`).toBeGreaterThanOrEqual(252)
        }

        const m = misuraPrato(letti, { modalita, partenza, larghezza: width, altezza: scena })
        const { pallone, meta, porta } = m
        test.info().annotations.push({ type: nome, description: JSON.stringify(m, (_, v) => (typeof v === 'number' ? Number(v.toPrecision(4)) : v)) })
        // S13.1: non è una tinta piatta, ma in media resta il verde della striscia
        expect(pallone.scarto, 'scarto tipo').toBeGreaterThanOrEqual(0.01)
        expect(Math.abs(pallone.media - pallone.atteso), 'luminanza media').toBeLessThanOrEqual(0.01)
        // S13.2
        expect(meta.variazione, 'a metà strada').toBeLessThanOrEqual(pallone.variazione)
        expect(porta.variazione, 'in porta').toBeLessThanOrEqual(meta.variazione)
        expect(pallone.variazione, 'pallone e porta').toBeGreaterThanOrEqual(2 * porta.variazione)
        // S13.3
        expect(m.strisce.length).toBeGreaterThan(8)
        for (const { z, rapporto } of m.strisce) expect(rapporto, `strisce ai lati di z = ${z}`).toBeGreaterThan(1)
        // S12.3: il riquadro più chiaro del prato è il peggiore per tutti, perché gli elementi sono più chiari
        const conPrato = (esadecimale: string, prato: number) => contrasto(luminanzaDi(esadecimale), prato)
        expect(conPrato('#FFC53D', m.piuChiaroInPorta), 'maglia').toBeGreaterThanOrEqual(3)
        expect(conPrato('#FFFFFF', m.piuChiaro), 'linee').toBeGreaterThanOrEqual(3)
        expect(conPrato('#F4F6F8', m.piuChiaro), 'pallone e bordo della barriera').toBeGreaterThanOrEqual(3)
        // S12.4: 1 è il contrasto della 1.0.1 sulla stessa striscia
        expect(m.ombre.punti).toBeGreaterThan(500)
        expect(m.ombre.peggiore, 'ombra').toBeGreaterThanOrEqual(1)
        // S12.4, S16.5: lo stesso dove l'ombra del pallone cade in quella del portiere, sulle due strisce attorno alla linea
        expect(m.ombreDalPortiere.riquadri).toBeGreaterThan(100)
        expect(m.ombreDalPortiere.scura, 'nell\'ombra del portiere, striscia scura').toBeGreaterThanOrEqual(1.58)
        expect(m.ombreDalPortiere.chiara, 'nell\'ombra del portiere, striscia chiara').toBeGreaterThanOrEqual(1.659)
        expect(m.ombraVera !== null).toBe(modalita === 'punizioni')
        if (m.ombraVera) {
          expect(m.ombraVera.pixel).toBeGreaterThan(20)
          expect(m.ombraVera.rapporto, 'ombra vera').toBeGreaterThanOrEqual(1)
        }
        expect(problemi).toEqual([])
      })
    }
  })
}

for (const { modalita, seed } of [{ modalita: 'rigori', seed: 42 }, { modalita: 'punizioni', seed: 3445 }] as const) {
  test(`S13.4 S13.5 S13.6 ${modalita}: il prato è identico dopo 1 s, dopo la rotazione, in una pagina nuova e con il movimento ridotto`, async ({ page }) => {
    await osservaTerreno(page)
    await senzaPubblico(page)
    const apri = async () => {
      await apriTiro(page, { seed, modalita })
      await page.clock.pauseAt(60_000)
      await scenaPronta(page, 360)
    }
    const immagini = async () => [await immagineTerreno(page), await page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())]
    await page.clock.install({ time: 0 })
    await apri()
    const prima = await immagini()
    const uguali = async () => (await immagini()).map((immagine, i) => immagine === prima[i])
    await page.clock.runFor(1000)
    expect(await uguali(), 'dopo 1 s').toEqual([true, true])

    await page.setViewportSize({ width: 640, height: 360 })
    await scenaPronta(page, 640)
    expect(await uguali(), 'in orizzontale').toEqual([false, false])
    await page.setViewportSize({ width: 360, height: 640 })
    await scenaPronta(page, 360)
    expect(await uguali(), 'dopo la rotazione').toEqual([true, true])

    await apriTiro(page, { seed, modalita })
    await scenaPronta(page, 360)
    expect(await uguali(), 'in una pagina nuova').toEqual([true, true])

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await apriTiro(page, { seed, modalita })
    await scenaPronta(page, 360)
    expect(await uguali(), 'con il movimento ridotto').toEqual([true, true])
  })
}

const GOL = [
  { modalita: 'rigori', seed: 4, u: 0, v: 0, ms: 540 },
  { modalita: 'punizioni', seed: 1, u: 0.3, v: 0.3, ms: 660 },
] as const

for (const { modalita, seed, u, v, ms } of GOL) {
  test(`S13.4 ${modalita}: durante il volo e dopo il gol il prato cambia solo dove passano pallone, scia, ombra e figure`, async ({ page }) => {
    await osservaTerreno(page)
    await apriRegistrando(page, seed, modalita)
    await scenaPronta(page, 360)
    const scenario = creaScenario(modalita, mescola(seed, 0))
    const p = creaProiezione(modalita, scenario.partenza, 360, 368)
    /** Rettangolo dello schermo attorno a un parallelepipedo del campo. */
    const riquadro = (x: [number, number], y: [number, number], z: [number, number]) => {
      const vertici = x.flatMap((a) => y.flatMap((b) => z.map((c) => p.proietta({ x: a, y: b, z: c }))))
      const [xs, ys] = [vertici.map((q) => q.x), vertici.map((q) => q.y)]
      return { x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys), y2: Math.max(...ys) }
    }
    // La porta con la rete e il portiere, tuffo compreso; ogni giocatore, salto e ombra compresi
    const riquadri = [riquadro([-4.2, 4.2], [0, 2.8], [-1.7, 0.6])]
    if (scenario.modalita === 'punizioni') {
      for (const { x, z } of scenario.barriera.giocatori) riquadri.push(riquadro([x - 0.45, x + 0.45], [0, 2.8], [z - 0.45, z + 0.45]))
    }
    const terreno = await immagineTerreno(page)
    await page.evaluate(() => {
      const c = document.querySelector<HTMLCanvasElement>('#scena')!
      Object.assign(window, { iniziale: c.getContext('2d')!.getImageData(0, 0, c.width, c.height) })
    })
    /** Pixel del prato cambiati dall'inizio, dentro e fuori dalle zone ammesse, e quota del prato che queste occupano. */
    const cambiati = () =>
      page.evaluate(
        ({ riquadri, cima, orizzonte, raggioOmbra }) => {
          const { fotogrammi, iniziale } = window as Finestra & { iniziale: ImageData }
          type Cerchio = { x: number; y: number; raggio: number }
          const passaggi: [Cerchio, Cerchio][] = []
          const aggiungi = (cerchi: (Cerchio | null)[]) =>
            cerchi.forEach((b, i) => {
              if (b) passaggi.push([cerchi[i - 1] ?? b, b])
            })
          // Tra un fotogramma e l'altro la scia unisce le posizioni
          aggiungi(fotogrammi.map(({ pallone }) => pallone && { ...pallone, raggio: pallone.raggio + 2.5 }))
          aggiungi(fotogrammi.map(({ ombra }) => ombra && { ...ombra, raggio: raggioOmbra * (ombra.y - orizzonte) + 2 }))
          const ammesso = (x: number, y: number) =>
            riquadri.some((r) => x >= r.x1 - 2 && x <= r.x2 + 2 && y >= r.y1 - 2 && y <= r.y2 + 2) ||
            passaggi.some(([a, b]) => {
              const [dx, dy] = [b.x - a.x, b.y - a.y]
              const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)))
              return Math.hypot(x - a.x - t * dx, y - a.y - t * dy) <= Math.max(a.raggio, b.raggio)
            })
          const c = document.querySelector<HTMLCanvasElement>('#scena')!
          const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
          const conto = { dentro: 0, fuori: 0, ammessi: 0, prato: 0 }
          for (let j = cima; j < c.height; j++) {
            for (let i = 0; i < c.width; i++) {
              const k = 4 * (j * c.width + i)
              const cambiato = [0, 1, 2].some((n) => data[k + n] !== iniziale.data[k + n])
              // La quota si stima su un pixel ogni 25
              const campione = i % 5 === 0 && j % 5 === 0
              if (campione) conto.prato++
              if (!cambiato && !campione) continue
              const dentro = ammesso((i + 0.5) / 2, (j + 0.5) / 2)
              if (campione && dentro) conto.ammessi++
              if (cambiato) conto[dentro ? 'dentro' : 'fuori']++
            }
          }
          return { dentro: conto.dentro, fuori: conto.fuori, quota: conto.ammessi / conto.prato }
        },
        { riquadri, cima: Math.ceil(p.yOrizzonte * 2), orizzonte: p.yOrizzonte, raggioOmbra: 0.11 * p.scalaSuolo(p.yOrizzonte + 1) },
      )
    const controlla = async (quando: string) => {
      const { dentro, fuori, quota } = await cambiati()
      expect(fuori, `${quando}: pixel cambiati altrove`).toBe(0)
      expect(dentro, `${quando}: il tiro si vede`).toBeGreaterThan(100)
      expect(quota, `${quando}: quasi tutto il prato è controllato`).toBeLessThan(0.5)
      expect((await immagineTerreno(page)) === terreno, `${quando}: stesso terreno`).toBe(true)
    }

    expect(simulaTiro(scenario, { u, v, potenza: potenzaDopo(ms) }).esito).toBe('Gol')
    await calcia(page, ms, { u, v })
    await page.clock.runFor(200)
    await controlla('in volo')
    await page.clock.runFor(200)
    await controlla('più avanti')
    await finoAllEsito(page)
    await expect(page.locator('#gioco')).toHaveAttribute('data-esito', 'Gol')
    await page.clock.runFor(200)
    await controlla('mentre la rete si muove')
    await page.clock.runFor(1600)
    await controlla('a scena ferma')
  })
}
