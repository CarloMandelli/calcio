import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { istantaneaIniziale } from '../../src/simulazione/tiro'
import { apriTiro } from '../supporto/apertura'
import { apriRegistrando, type Finestra } from '../supporto/disegni'
import { bordo, campioni, coloreIn, contrastoTra, figureViste, leggiScena, type Colore } from '../supporto/figure'
import { tiroMostrato } from '../supporto/movimento'
import { leggiTerrenoEScena, osservaTerreno, type Pixel } from '../supporto/prato'
import { leggiPubblico, osservaPubblico } from '../supporto/pubblico'
import type { Punto } from '../supporto/sagome'
import { calcia } from '../supporto/serie'

const FORMATI = [
  { width: 320, height: 568, scena: 320 },
  { width: 360, height: 640, scena: 368 },
  { width: 390, height: 844, scena: 540 },
  { width: 430, height: 932, scena: 628 },
]
const SCENE = [
  { nome: 'rigore', modalita: 'rigori', seed: 42 },
  { nome: 'punizione da sinistra', modalita: 'punizioni', seed: 3445 },
  { nome: 'punizione dal centro', modalita: 'punizioni', seed: 1954 },
  { nome: 'punizione da destra', modalita: 'punizioni', seed: 99 },
] as const

// Tinte di design §4, in luce e in ombra, scritte qui e non lette dal codice
const PORTIERE = {
  maglia: ['#FFC53D', '#E0A21F'],
  calzettoni: ['#FFC53D', '#E0A21F'],
  pantaloncini: ['#22354C', '#14202E'],
  scarpe: ['#2B3A4B', '#1A2533'],
  guanti: ['#7DD3F5', '#66C4EA'],
  pelle: ['#FFD9B8', '#E3B08A'],
  capelli: ['#4A2E1C', '#33200F'],
} as const
const SQUADRA = { maglia: ['#22354C', '#14202E'], calzettoni: ['#22354C', '#14202E'], pantaloncini: ['#566B80', '#43566A'], scarpe: ['#8C9BAB', '#6E7D8E'] } as const
const GIOCATORI = [
  { pelle: ['#F0C3A0', '#D0A380'], capelli: ['#2A1D16', '#1A110C'] },
  { pelle: ['#FFD9B8', '#E3B08A'], capelli: ['#A87A3C', '#86602C'] },
  { pelle: ['#8A5A3C', '#6E452C'], capelli: ['#14100E', '#0A0807'] },
  { pelle: ['#D9A47C', '#B9855F'], capelli: ['#6B3F24', '#4E2C18'] },
] as const
const CHIARO: Colore = [244, 246, 248]

const componenti = (esadecimale: string) => [1, 3, 5].map((i) => parseInt(esadecimale.slice(i, i + 2), 16)) as Colore
const scarto = (a: Colore, b: Colore) => Math.max(...a.map((c, i) => Math.abs(c - b[i]!)))
const tinta = (chi: 'portiere' | number, materiale: string, inOmbra: boolean) => {
  const tinte: Record<string, readonly [string, string]> = chi === 'portiere' ? PORTIERE : { ...SQUADRA, ...GIOCATORI[chi]! }
  return componenti(tinte[materiale]![inOmbra ? 1 : 0])
}

/** Ciò che sta dietro a porta e figure: prato, ombre dei pali e linee, oppure cielo e pubblico. */
async function leggiSfondo(page: Page): Promise<(q: Punto) => Colore> {
  const { terreno, cima } = await leggiTerrenoEScena(page)
  const { pubblico, alto } = await leggiPubblico(page)
  const sposta = (pixel: Pixel, righe: number) => (q: Punto) => coloreIn(pixel, { x: q.x, y: q.y - righe / 2 })
  const [prato, tribuna] = [sposta(terreno, cima), sposta(pubblico, alto)]
  // L'ultima riga della tribuna si mescola con il prato
  return (q) => (q.y * 2 >= alto + pubblico.altezza - 1 ? prato(q) : tribuna(q))
}

for (const { width, height, scena } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    test('S17.2 S17.3 S17.4 S17.5 S17.10 in mira: tinte di ogni pezzo, teste e bordi che staccano dallo sfondo', async ({ page }) => {
      await osservaTerreno(page)
      await osservaPubblico(page)
      for (const { nome, modalita, seed } of SCENE) {
        await apriTiro(page, { seed, modalita })
        await expect.poll(() => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).width)).toBe(width * 2)
        const scenario = creaScenario(modalita as 'punizioni', mescola(seed, 0))
        const { portiere, barriera } = istantaneaIniziale(scenario)
        const p = creaProiezione(modalita, scenario.partenza, width, scena)
        const figure = figureViste(p, portiere!, barriera ?? [])
        const vista = await leggiScena(page)

        const letti = campioni(figure)
        for (const { chi, parte, materiale, inOmbra, punto } of letti) {
          const colore = coloreIn(vista, punto)
          expect(scarto(colore, tinta(chi, materiale, inOmbra)), `${nome}, ${chi}, ${parte}${inOmbra ? ' in ombra' : ''}: ${colore}`).toBeLessThanOrEqual(3)
        }
        const visti = (chi: 'portiere' | number) => new Set(letti.filter((c) => c.chi === chi).map(({ materiale }) => materiale))
        // Il portiere delle punizioni è piccolo: lì le scarpe sono alte 2 px. Dietro la barriera non lo si controlla
        if (modalita === 'rigori') expect(visti('portiere'), nome).toEqual(new Set(Object.keys(PORTIERE)))
        for (const posto of (barriera ?? []).keys()) expect(visti(posto), `${nome}, giocatore ${posto + 1}`).toEqual(new Set([...Object.keys(SQUADRA), 'pelle', 'capelli']))

        const sfondo = await leggiSfondo(page)
        for (const { chi } of figure) {
          // La testa, fuori dal collo
          const testa = bordo(figure, chi, (parte) => parte === 'viso', 64)
          expect(testa.length, `${nome}, ${chi}`).toBeGreaterThan(20)
          const stacca = testa.filter(({ filo, fuori }) => contrastoTra(coloreIn(vista, filo), sfondo(fuori)) >= 3)
          test.info().annotations.push({ type: `testa, ${nome}, ${chi}`, description: `${stacca.length} punti su ${testa.length}` })
          expect(stacca.length / testa.length, `${nome}, ${chi}: testa che stacca dallo sfondo`).toBeGreaterThanOrEqual(0.5)
          if (chi === 'portiere') continue
          // Tutto il contorno, anche dove dietro c'è un altro giocatore
          const attorno = bordo(figure, chi, () => true, 24)
          expect(attorno.length).toBeGreaterThan(60)
          const chiari = attorno.filter(({ filo }) => scarto(coloreIn(vista, filo), CHIARO) <= 12)
          test.info().annotations.push({ type: `bordo, ${nome}, ${chi}`, description: `${chiari.length} punti su ${attorno.length}` })
          expect(chiari.length / attorno.length, `${nome}, giocatore ${chi + 1}: bordo continuo`).toBeGreaterThanOrEqual(0.98)
        }
      }
    })
  })
}

test.describe('390 × 844', () => {
  test.use({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 } })

  // Nel primo il pallone va dall'altra parte: né lui né la scia coprono la figura. Il secondo è una presa
  for (const { nome, seed, u, v, ms, pose } of [
    { nome: 'in mira e in volo', seed: 56, u: 0.5, v: 0, ms: 700, pose: ['in volo'] },
    { nome: 'a terra e in piedi con il pallone', seed: 26, u: -0.5, v: -0.4, ms: 700, pose: ['a terra', 'in piedi'] },
  ] as const) test(`S17.3 S17.8 S17.10 ${nome}: stesse tinte, luce e ombra distinte, testa che stacca`, async ({ page }) => {
    await osservaTerreno(page)
    await osservaPubblico(page)
    await apriRegistrando(page, seed)
    const scenario = creaScenario('rigori', mescola(seed, 0))
    const p = creaProiezione('rigori', scenario.partenza, 390, 540)

    const controlla = async (posa: string, figure: ReturnType<typeof figureViste>, pallone: Punto | null) => {
      const vista = await leggiScena(page)
      const letti = campioni(figure, (q) => pallone !== null && Math.hypot(q.x - pallone.x, q.y - pallone.y) < 6)
      for (const { parte, materiale, inOmbra, punto } of letti) {
        const colore = coloreIn(vista, punto)
        expect(scarto(colore, tinta('portiere', materiale, inOmbra)), `${posa}, ${parte}${inOmbra ? ' in ombra' : ''}: ${colore}`).toBeLessThanOrEqual(3)
      }
      for (const materiale of ['maglia', 'pantaloncini', 'calzettoni', 'scarpe', 'pelle', 'capelli', 'guanti']) {
        expect(letti.some((c) => c.materiale === materiale), `${posa}: ${materiale}`).toBe(true)
      }
      const sfondo = await leggiSfondo(page)
      const testa = bordo(figure, 'portiere', (parte) => parte === 'viso', 64)
      const stacca = testa.filter(({ filo, fuori }) => contrastoTra(coloreIn(vista, filo), sfondo(fuori)) >= 3)
      test.info().annotations.push({ type: posa, description: `testa: ${stacca.length} punti su ${testa.length}; ${letti.length} campioni` })
      expect(stacca.length / testa.length, `${posa}: testa`).toBeGreaterThanOrEqual(0.5)
      return letti.map((c) => ({ ...c, colore: coloreIn(vista, c.punto) }))
    }

    const inMira = await controlla('in mira', figureViste(p, istantaneaIniziale(scenario).portiere!), null)
    const [luce, ombra] = [false, true].map((inOmbra) => inMira.find((c) => c.parte === 'busto' && c.inOmbra === inOmbra)!) as [(typeof inMira)[0], (typeof inMira)[0]]
    expect(luce.punto.x).toBeLessThan(ombra.punto.x)
    const misurato = contrastoTra(luce.colore, ombra.colore)
    test.info().annotations.push({ type: 'maglia, luce e ombra', description: misurato.toFixed(2) })
    expect(misurato).toBeGreaterThanOrEqual(1.2)

    await calcia(page, ms, { u, v })
    const partenza = await page.evaluate(() => performance.now())
    const letti = await page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
    const tiro = tiroMostrato(scenario, { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(ms) })
    const { portiere: m, svolto, corpo, pallone } = tiro
    let trascorsi = 0
    const istanti = { 'in volo': svolto.piano!.inizioTuffo + 0.21, 'a terra': m.inizioRialzata! - 0.03, 'in piedi': m.fine + 0.05 }
    for (const posa of pose) {
      const fino = Math.round(1000 * istanti[posa])
      await page.clock.runFor(fino - trascorsi)
      trascorsi = fino
      // La scena mostra un passo prima dell'istante dell'ultimo fotogramma
      const t = (await page.evaluate(() => (window as Finestra).fotogrammi.at(-1)!.t)) / 1000 - partenza / 1000 - 1 / 240
      await controlla(posa, figureViste(p, corpo(t)), p.proietta(pallone(t)))
    }
  })
})
