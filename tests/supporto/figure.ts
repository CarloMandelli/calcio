import type { Page } from '@playwright/test'
import type { Vec3 } from '../../src/comune/tipi'
import { figuraBarriera } from '../../src/rendering/figura-barriera'
import { figuraPortiere, type PortiereVisto } from '../../src/rendering/figura-portiere'
import type { Materiale, PezzoIn } from '../../src/rendering/figura-umana'
import type { Proiezione } from '../../src/rendering/proiezione'
import { contrasto, luminanza, type Pixel } from './prato'
import { dalContorno, dentroIlContorno, type Punto } from './sagome'

export type Colore = [number, number, number]
type Pezzo = PezzoIn<Punto>
/** Una figura sullo schermo, in px CSS; `chi` è il posto nella barriera. */
export type FiguraVista = { chi: 'portiere' | number; pezzi: Pezzo[] }

const DENSITA = 2
/** Bordo chiaro di testa del portiere e giocatori, in px: scritto qui, da design §4. */
const FILO = 1.5

/** Le figure nell'ordine di disegno: il portiere sta in porta, i giocatori più vicini a chi guarda per ultimi. */
export function figureViste(p: Proiezione, portiere: PortiereVisto, barriera: readonly Vec3[] = []): FiguraVista[] {
  const sulloSchermo = <P>(pezzi: PezzoIn<P>[], dove: (q: P) => Punto): Pezzo[] =>
    pezzi.map((z) => ({ ...z, contorno: z.contorno.map(dove), ombra: z.ombra && z.ombra.map(dove) }))
  const giocatori = barriera.length === 0 ? [] : figuraBarriera(barriera).map((pezzi, chi) => ({ chi, pezzi: sulloSchermo(pezzi, p.proietta) }))
  return [
    { chi: 'portiere', pezzi: sulloSchermo(figuraPortiere(portiere), ({ x, y }) => p.proietta({ x, y, z: 0 })) },
    ...giocatori.sort((a, b) => barriera[a.chi]!.z - barriera[b.chi]!.z),
  ]
}

/** Tutti i pixel della scena, con una lettura sola. */
export async function leggiScena(page: Page): Promise<Pixel> {
  const { base64, ...misure } = await page.locator('#scena').evaluate((e) => {
    const { width, height } = e as HTMLCanvasElement
    const { data } = (e as HTMLCanvasElement).getContext('2d')!.getImageData(0, 0, width, height)
    let testo = ''
    for (let i = 0; i < data.length; i += 32_768) testo += String.fromCharCode(...data.subarray(i, i + 32_768))
    return { base64: btoa(testo), larghezza: width, altezza: height }
  })
  return { dati: Buffer.from(base64, 'base64'), ...misure }
}

/** Colore in un punto, in px CSS. */
export function coloreIn({ dati, larghezza, altezza }: Pixel, { x, y }: Punto): Colore {
  const [i, j] = [Math.floor(x * DENSITA), Math.floor(y * DENSITA)]
  if (i < 0 || j < 0 || i >= larghezza || j >= altezza) throw new Error(`Fuori dalla scena: ${x}; ${y}`)
  return [...dati.subarray(4 * (j * larghezza + i), 4 * (j * larghezza + i) + 3)] as Colore
}

export const contrastoTra = (a: Colore, b: Colore) => contrasto(luminanza(...a), luminanza(...b))

export type Campione = { chi: FiguraVista['chi']; parte: string; materiale: Materiale; inOmbra: boolean; punto: Punto }

/**
 * Un punto ben dentro ogni pezzo visibile, in luce e in ombra: il più lontano da contorni, bordi e linee. Dove un pezzo è
 * troppo sottile per avere un pixel pieno non c'è. `coperto` esclude ciò che ha altro davanti, come il pallone.
 */
export function campioni(figure: readonly FiguraVista[], coperto: (q: Punto) => boolean = () => false): Campione[] {
  const trovati: Campione[] = []
  figure.forEach(({ chi, pezzi }, n) => {
    const davanti = figure.slice(n + 1).flatMap((f) => f.pezzi)
    pezzi.forEach(({ parte, materiale, contorno, ombra }, i) => {
      const sopra = pezzi.slice(i + 1)
      const migliori = new Map<boolean, { punto: Punto; margine: number }>()
      const [xs, ys] = [contorno.map(({ x }) => x), contorno.map(({ y }) => y)]
      // Centri dei pixel
      for (let y = Math.floor(Math.min(...ys)) + 0.25; y < Math.max(...ys); y += 0.5) {
        for (let x = Math.floor(Math.min(...xs)) + 0.25; x < Math.max(...xs); x += 0.5) {
          const q = { x, y }
          if (!dentroIlContorno(q, contorno) || coperto(q)) continue
          if (sopra.some((z) => dentroIlContorno(q, z.contorno)) || davanti.some((z) => dentroIlContorno(q, z.contorno))) continue
          const inOmbra = ombra !== null && dentroIlContorno(q, ombra)
          const margine = Math.min(
            dalContorno(q, contorno),
            ombra ? dalContorno(q, ombra) + 0.5 : Infinity,
            ...sopra.map((z) => dalContorno(q, z.contorno)),
            ...davanti.map((z) => dalContorno(q, z.contorno) - FILO),
          )
          if (margine > 1.1 && margine > (migliori.get(inOmbra)?.margine ?? 0)) migliori.set(inOmbra, { punto: q, margine })
        }
      }
      for (const [inOmbra, { punto }] of migliori) trovati.push({ chi, parte, materiale, inOmbra, punto })
    })
  })
  return trovati
}

/** Punti del contorno di una figura visti da fuori: a metà del filo chiaro, e poco oltre, sullo sfondo. */
export type PuntoDiBordo = { filo: Punto; fuori: Punto }

/**
 * `quanti` punti lungo ogni pezzo indicato, solo dove confina con ciò che sta dietro alla figura: non con altri suoi pezzi
 * né con figure che ha davanti.
 */
export function bordo(figure: readonly FiguraVista[], chi: FiguraVista['chi'], quali: (parte: string) => boolean, quanti: number): PuntoDiBordo[] {
  const n = figure.findIndex((f) => f.chi === chi)
  const { pezzi } = figure[n]!
  const davanti = figure.slice(n + 1).flatMap((f) => f.pezzi)
  return pezzi
    .filter(({ parte }) => quali(parte))
    .flatMap(({ contorno }) => {
      const lati = contorno.map((a, i) => ({ a, b: contorno[(i + 1) % contorno.length]! }))
      const lunghezze = lati.map(({ a, b }) => Math.hypot(b.x - a.x, b.y - a.y))
      const totale = lunghezze.reduce((s, l) => s + l, 0)
      return Array.from({ length: quanti }, (_, i) => {
        let resto = (totale * (i + 0.5)) / quanti
        let k = 0
        while (resto > lunghezze[k]!) resto -= lunghezze[k++]!
        const { a, b } = lati[k]!
        const [ux, uy] = [(b.x - a.x) / lunghezze[k]!, (b.y - a.y) / lunghezze[k]!]
        const q = { x: a.x + resto * ux, y: a.y + resto * uy }
        const a1 = { x: q.x + 0.01 * uy, y: q.y - 0.01 * ux }
        const verso = dentroIlContorno(a1, contorno) ? -1 : 1
        const oltre = (d: number) => ({ x: q.x + verso * d * uy, y: q.y - verso * d * ux })
        return { filo: oltre(FILO / 2), fuori: oltre(4) }
      })
    })
    .filter(
      ({ filo }) =>
        !pezzi.some((z) => dentroIlContorno(filo, z.contorno) || dalContorno(filo, z.contorno) < FILO / 2 - 0.02) &&
        !davanti.some((z) => dentroIlContorno(filo, z.contorno) || dalContorno(filo, z.contorno) < FILO + 0.75),
    )
}
