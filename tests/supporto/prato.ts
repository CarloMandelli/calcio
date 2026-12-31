import type { Page } from '@playwright/test'
import type { Modalita, Vec3 } from '../../src/comune/tipi'
import { creaProiezione } from '../../src/rendering/proiezione'
import { COLORI, OPACITA_OMBRA, OPACITA_OMBRA_PORTIERE, OPACITA_RIPASSO } from '../../src/rendering/scena'

type FinestraTerreno = typeof window & { terreno?: { canvas: HTMLCanvasElement; cima: number } }

/** Conserva il terreno che il gioco copia sulla scena: prato, ombre dei pali e linee, senza figure e loro ombre. Va chiamata prima di aprire la pagina. */
export async function osservaTerreno(page: Page) {
  await page.addInitScript(() => {
    const c = CanvasRenderingContext2D.prototype
    const drawImage = c.drawImage as (this: CanvasRenderingContext2D, ...a: unknown[]) => void
    c.drawImage = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      // Sulla scena si copiano anche la rete, più stretta, e il pubblico, che non arriva in fondo
      const sorgente = a[0] as HTMLCanvasElement
      if (this.canvas.id === 'scena' && sorgente.width === this.canvas.width && (a[2] as number) + sorgente.height === this.canvas.height) (window as FinestraTerreno).terreno = { canvas: sorgente, cima: a[2] as number }
      drawImage.apply(this, a)
    } as typeof c.drawImage
  })
}

/** Il terreno così com'è, da confrontare solo nello stesso motore e nella stessa corsa. */
export const immagineTerreno = (page: Page) => page.evaluate(() => (window as FinestraTerreno).terreno!.canvas.toDataURL())

export type Pixel = { dati: Uint8Array; larghezza: number; altezza: number }

/** Tutti i pixel di terreno e scena, con una sola lettura per canvas. */
export async function leggiTerrenoEScena(page: Page): Promise<{ terreno: Pixel; scena: Pixel; cima: number }> {
  const letti = await page.evaluate(() => {
    const leggi = (c: HTMLCanvasElement) => {
      const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
      let testo = ''
      for (let i = 0; i < data.length; i += 32_768) testo += String.fromCharCode(...data.subarray(i, i + 32_768))
      return { base64: btoa(testo), larghezza: c.width, altezza: c.height }
    }
    const { canvas, cima } = (window as FinestraTerreno).terreno!
    return { terreno: leggi(canvas), scena: leggi(document.querySelector<HTMLCanvasElement>('#scena')!), cima }
  })
  const pixel = ({ base64, ...misure }: { base64: string; larghezza: number; altezza: number }): Pixel => ({
    dati: Buffer.from(base64, 'base64'),
    ...misure,
  })
  return { terreno: pixel(letti.terreno), scena: pixel(letti.scena), cima: letti.cima }
}

export const LINEARE = Array.from({ length: 256 }, (_, i) => {
  const c = i / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
})
export const luminanza = (r: number, g: number, b: number) => 0.2126 * LINEARE[r]! + 0.7152 * LINEARE[g]! + 0.0722 * LINEARE[b]!
const componenti = (colore: string) => [1, 3, 5].map((i) => parseInt(colore.slice(i, i + 2), 16)) as [number, number, number]
/** Luminanza relativa WCAG di un colore esadecimale, da 0 a 1. */
export const luminanzaDi = (colore: string) => luminanza(...componenti(colore))
export const contrasto = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

/** Verdi delle strisce senza fili e contrasto che vi ha l'ombra della 1.0.1, opacità 0,45: scritti qui, non letti dal codice. */
export const STRISCE = {
  chiara: { luminanza: luminanzaDi('#2E7D46'), ombra: 1.659 },
  scura: { luminanza: luminanzaDi('#2A7341'), ombra: 1.58 },
}
const LARGHEZZA_STRISCIA = 3
const RAGGIO_PALLONE = 0.11
/** Distanza dalle linee, in px CSS, sotto la quale un pixel non conta come prato. */
const MARGINE_LINEE = 3
const LARGHEZZA_LINEA = 0.12
const AREE = [
  { meta: 9.16, profondita: 5.5 },
  { meta: 20.16, profondita: 16.5 },
]
const DISCHETTO = { z: 11, raggio: 0.15 }

/** Striscia a cui appartiene una distanza dalla linea di porta: la 0 è la prima davanti alla porta, scura. */
const striscia = (z: number) => Math.floor(z / LARGHEZZA_STRISCIA)
const tipoStriscia = (indice: number) => STRISCE[indice % 2 === 0 ? 'scura' : 'chiara']

type Zona = { variazione: number; media: number; scarto: number; pixel: number }

/** Misure sul solo prato, linee escluse, dai pixel del canvas e dalla posizione a terra di ciascuno. */
export function misuraPrato(
  { terreno, scena, cima }: { terreno: Pixel; scena: Pixel; cima: number },
  { modalita, partenza, larghezza, altezza }: { modalita: Modalita; partenza: Vec3; larghezza: number; altezza: number },
) {
  const { dati, larghezza: w, altezza: h } = terreno
  const densita = w / larghezza
  const p = creaProiezione(modalita, partenza, larghezza, altezza)
  const sottoIlPallone = { ...partenza, y: 0 }
  const focale = p.scala(sottoIlPallone) * p.profondita(sottoIlPallone)
  const raggio = Math.hypot(partenza.x, partenza.z)
  const avanti = { x: -partenza.x / raggio, z: -partenza.z / raggio }
  const destra = { x: -avanti.z, z: avanti.x }
  /** Punto del terreno visto in un punto dello schermo, in px CSS sotto l'orizzonte. */
  const aTerra = (x: number, y: number) => {
    const scala = p.scalaSuolo(y)
    const oltre = focale / scala - p.profondita(sottoIlPallone)
    const lato = (x - larghezza / 2) / scala
    return { x: partenza.x + oltre * avanti.x + lato * destra.x, z: partenza.z + oltre * avanti.z + lato * destra.z }
  }
  const vicinoAUnaLinea = (x: number, y: number) => {
    const intorno = [
      aTerra(x, Math.max(p.yOrizzonte + 0.5, y - MARGINE_LINEE)),
      aTerra(x, y + MARGINE_LINEE),
      aTerra(x - MARGINE_LINEE, y),
      aTerra(x + MARGINE_LINEE, y),
    ]
    const [x1, x2] = [Math.min(...intorno.map((q) => q.x)), Math.max(...intorno.map((q) => q.x))]
    const [z1, z2] = [Math.min(...intorno.map((q) => q.z)), Math.max(...intorno.map((q) => q.z))]
    const tocca = (da: { x: number; z: number }, a: { x: number; z: number }) => x1 <= a.x && x2 >= da.x && z1 <= a.z && z2 >= da.z
    if (z1 <= LARGHEZZA_LINEA && z2 >= 0) return true
    for (const { meta, profondita } of AREE) {
      if (tocca({ x: -meta, z: profondita - LARGHEZZA_LINEA }, { x: meta, z: profondita })) return true
      if (tocca({ x: -meta, z: 0 }, { x: -meta + LARGHEZZA_LINEA, z: profondita })) return true
      if (tocca({ x: meta - LARGHEZZA_LINEA, z: 0 }, { x: meta, z: profondita })) return true
    }
    const { z, raggio: r } = DISCHETTO
    return tocca({ x: -r, z: z - r }, { x: r, z: z + r })
  }

  const L = new Float32Array(w * h)
  const Z = new Float32Array(w * h)
  /** Metri dal punto sotto il pallone. */
  const distanza = new Float32Array(w * h)
  const soloPrato = new Uint8Array(w * h)
  for (let j = 0; j < h; j++) {
    const y = (j + cima + 0.5) / densita
    // Le prime righe si mescolano allo sfondo
    if (y < p.yOrizzonte + 1.5) continue
    for (let i = 0; i < w; i++) {
      const k = j * w + i
      const x = (i + 0.5) / densita
      const q = aTerra(x, y)
      L[k] = luminanza(dati[4 * k]!, dati[4 * k + 1]!, dati[4 * k + 2]!)
      Z[k] = q.z
      distanza[k] = Math.hypot(q.x - partenza.x, q.z - partenza.z)
      soloPrato[k] = vicinoAUnaLinea(x, y) ? 0 : 1
    }
  }

  /** Media, scarto tipo e differenza media tra pixel vicini in orizzontale. */
  const zona = (dentro: (k: number) => boolean): Zona => {
    let [pixel, somma, quadrati, coppie, differenze] = [0, 0, 0, 0, 0]
    const vale = (k: number) => soloPrato[k] === 1 && dentro(k)
    for (let k = 0; k < w * h; k++) {
      if (!vale(k)) continue
      pixel++
      somma += L[k]!
      quadrati += L[k]! ** 2
      if (k % w === w - 1 || !vale(k + 1)) continue
      coppie++
      differenze += Math.abs(L[k]! - L[k + 1]!)
    }
    const media = somma / pixel
    return { pixel, media, scarto: Math.sqrt(Math.max(0, quadrati / pixel - media ** 2)), variazione: differenze / coppie }
  }
  const traLeZ = (da: number, a: number) => (k: number) => Z[k]! > da && Z[k]! < a
  const nellaStriscia = (z: number) => traLeZ(striscia(z) * LARGHEZZA_STRISCIA + 0.3, (striscia(z) + 1) * LARGHEZZA_STRISCIA - 0.3)

  // Lungo l'asse della visuale, al centro della scena
  const yAlCentro = (z: number) => p.proietta({ x: (partenza.x * z) / partenza.z, y: 0, z }).y
  const coppieDiStrisce = () => {
    const coppie: { z: number; rapporto: number }[] = []
    const visibile = (i: number) => {
      const [da, a] = [i * LARGHEZZA_STRISCIA, (i + 1) * LARGHEZZA_STRISCIA]
      return a <= partenza.z + 3 && yAlCentro(a) - yAlCentro(da) >= 2
    }
    const media = (da: number, a: number) => zona(traLeZ(da, a))
    for (let i = -16; i <= striscia(partenza.z); i++) {
      if (!visibile(i) || !visibile(i + 1)) continue
      const confine = (i + 1) * LARGHEZZA_STRISCIA
      // Tutta la striscia e, dove è alta abbastanza, il solo mezzo metro ai due lati del confine: deve cadere ogni 3 m
      const larghezze = yAlCentro(confine + 0.5) - yAlCentro(confine) >= 3 ? [LARGHEZZA_STRISCIA, 0.5] : [LARGHEZZA_STRISCIA]
      for (const quanto of larghezze) {
        const [lontana, vicina] = [media(confine - quanto, confine), media(confine, confine + quanto)]
        if (lontana.pixel < 200 || vicina.pixel < 200) continue
        coppie.push({ z: confine, rapporto: i % 2 === 0 ? vicina.media / lontana.media : lontana.media / vicina.media })
      }
    }
    return coppie
  }

  /** Luminanza massima tra tutti i riquadri di 8 × 8 px CSS di solo prato, a passi di 1 px; `Z` cresce verso il basso. */
  const riquadroPiuChiaro = (zMassima: number) => {
    const lato = 8 * densita
    const somme = new Float64Array((w + 1) * (h + 1))
    const quanti = new Float64Array((w + 1) * (h + 1))
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const [k, s] = [j * w + i, (j + 1) * (w + 1) + i + 1]
        somme[s] = L[k]! + somme[s - 1]! + somme[s - w - 1]! - somme[s - w - 2]!
        quanti[s] = soloPrato[k]! + quanti[s - 1]! + quanti[s - w - 1]! - quanti[s - w - 2]!
      }
    }
    const riquadro = (t: Float64Array, i: number, j: number) =>
      t[(j + lato) * (w + 1) + i + lato]! - t[j * (w + 1) + i + lato]! - t[(j + lato) * (w + 1) + i]! + t[j * (w + 1) + i]!
    let massima = 0
    for (let j = 0; j + lato <= h; j += densita) {
      for (let i = 0; i + lato <= w; i += densita) {
        if (riquadro(quanti, i, j) < lato * lato || Z[(j + lato - 1) * w + i]! >= zMassima) continue
        massima = Math.max(massima, riquadro(somme, i, j) / lato ** 2)
      }
    }
    return massima
  }

  const ombra = componenti(COLORI.ombra)
  /** Dopo aver steso l'ombra una volta per ogni opacità, come fa il canvas. */
  const luminanzaInOmbra = (k: number, ...opacita: number[]) => {
    const canale = (c: 0 | 1 | 2) => opacita.reduce((v, a) => Math.round(v * (1 - a) + ombra[c] * a), dati[4 * k + c]!)
    return luminanza(canale(0), canale(1), canale(2))
  }
  /** Mezzi assi, in pixel, dell'ombra di un pallone sopra il punto dello schermo alla riga `y`. */
  const assiOmbra = (y: number) => {
    const rx = RAGGIO_PALLONE * p.scalaSuolo(y)
    return { rx: rx * densita, ry: (rx * (y - p.yOrizzonte) * densita) / focale }
  }
  /** Peggior rapporto tra il contrasto dell'ombra del pallone e quello della 1.0.1, in punti sparsi per tutto il prato. */
  const ombreSulPrato = () => {
    let [punti, peggiore] = [0, Infinity]
    for (let j = 0; j < h; j += 9) {
      const y = (j + cima + 0.5) / densita
      if (y < p.yOrizzonte + 1.5) continue
      const { rx, ry } = assiOmbra(y)
      const [mx, my] = [Math.ceil(2 * rx), Math.ceil(Math.max(2 * ry, ry + 6))]
      for (let i = 20; i < w - 20; i += 17) {
        const z = Z[j * w + i]!
        if (z < -1.5 || z > partenza.z + 1) continue
        let [dentro, nDentro, attorno, nAttorno, intera] = [0, 0, 0, 0, true]
        for (let v = Math.max(-my, -j); v <= Math.min(my, h - 1 - j) && intera; v++) {
          for (let u = Math.max(-mx, -i); u <= Math.min(mx, w - 1 - i); u++) {
            const k = (j + v) * w + i + u
            // L'anello attorno sta tutto sul prato della stessa striscia
            if (soloPrato[k] === 0 || striscia(Z[k]!) !== striscia(z)) {
              intera = false
              break
            }
            const q = (u / rx) ** 2 + (v / ry) ** 2
            if (q <= 1) [dentro, nDentro] = [dentro + luminanzaInOmbra(k, OPACITA_OMBRA), nDentro + 1]
            else if (q > 1.3) [attorno, nAttorno] = [attorno + L[k]!, nAttorno + 1]
          }
        }
        if (!intera || nDentro < 4 || nAttorno < 4) continue
        punti++
        peggiore = Math.min(peggiore, contrasto(attorno / nAttorno, dentro / nDentro) / tipoStriscia(striscia(z)).ombra)
      }
    }
    return { punti, peggiore }
  }
  /**
   * Contrasto peggiore tra le due ombre dove quella del pallone cade dentro quella del portiere, sulle strisce ai due lati
   * della linea di porta: `scura` davanti, `chiara` dietro. Lì l'ombra del pallone è alta 1-2 pixel: si confrontano gli
   * stessi pixel di prato con le due ombre, in riquadri di 12 × 2 px CSS lontani dalle ombre dei pali.
   */
  const ombreDalPortiere = () => {
    const [largo, alto] = [12 * densita, 2 * densita]
    const contrasti = { scura: Infinity, chiara: Infinity, riquadri: 0 }
    for (let j = 0; j + alto <= h; j++) {
      const y = (j + cima + 0.5) / densita
      if (y < p.yOrizzonte + 1.5) continue
      for (let i = 0; i + largo <= w; i += densita) {
        const indici: number[] = []
        for (let v = 0; v < alto; v++) for (let u = 0; u < largo; u++) indici.push((j + v) * w + i + u)
        const nome = Z[indici[0]!]! < 0 ? 'chiara' : 'scura'
        const [da, a] = nome === 'chiara' ? [-LARGHEZZA_STRISCIA, 0] : [0, LARGHEZZA_STRISCIA]
        if (Z[indici[0]!]! < da || Z[indici.at(-1)!]! > a) continue
        const { x } = aTerra((i + largo / 2) / densita, y)
        if (Math.abs(x) > 2 || !indici.every((k) => soloPrato[k] === 1 && Z[k]! > da && Z[k]! < a)) continue
        const media = (...opacita: number[]) => indici.reduce((s, k) => s + luminanzaInOmbra(k, ...opacita), 0) / indici.length
        const c = contrasto(media(OPACITA_OMBRA_PORTIERE), media(OPACITA_OMBRA_PORTIERE, OPACITA_OMBRA, OPACITA_RIPASSO))
        contrasti[nome] = Math.min(contrasti[nome], c)
        contrasti.riquadri++
      }
    }
    return contrasti
  }
  /** Lo stesso rapporto per l'ombra vera del pallone fermo, sui pixel della scena non coperti dal pallone. */
  const ombraVera = () => {
    const centro = p.proietta(sottoIlPallone)
    const pallone = p.proietta(partenza)
    const coperto = RAGGIO_PALLONE * p.scala(partenza) + 2
    const { rx, ry } = assiOmbra(centro.y)
    let [dentro, nDentro, attorno, nAttorno] = [0, 0, 0, 0]
    for (let j = Math.floor(centro.y * densita - 3 * ry); j <= centro.y * densita + 3 * ry; j++) {
      for (let i = Math.floor(centro.x * densita - 3 * rx); i <= centro.x * densita + 3 * rx; i++) {
        const [x, y] = [(i + 0.5) / densita, (j + 0.5) / densita]
        if (Math.hypot(x - pallone.x, y - pallone.y) < coperto) continue
        const q = ((i + 0.5 - centro.x * densita) / rx) ** 2 + ((j + 0.5 - centro.y * densita) / ry) ** 2
        const k = 4 * (j * scena.larghezza + i)
        const l = luminanza(scena.dati[k]!, scena.dati[k + 1]!, scena.dati[k + 2]!)
        if (q < 0.8) [dentro, nDentro] = [dentro + l, nDentro + 1]
        else if (q > 1.4 && q < 5) [attorno, nAttorno] = [attorno + l, nAttorno + 1]
      }
    }
    return { pixel: nDentro, rapporto: contrasto(dentro / nDentro, attorno / nAttorno) / tipoStriscia(striscia(partenza.z)).ombra }
  }

  const accanto = nellaStriscia(partenza.z)
  return {
    pallone: { ...zona((k) => distanza[k]! < 1 && accanto(k)), atteso: tipoStriscia(striscia(partenza.z)).luminanza },
    meta: zona(nellaStriscia(partenza.z / 2)),
    porta: zona(nellaStriscia(0)),
    strisce: coppieDiStrisce(),
    piuChiaro: riquadroPiuChiaro(Infinity),
    piuChiaroInPorta: riquadroPiuChiaro(3),
    ombre: ombreSulPrato(),
    ombreDalPortiere: ombreDalPortiere(),
    /** Nei rigori l'ombra del pallone fermo cade sul dischetto. */
    ombraVera: modalita === 'punizioni' ? ombraVera() : null,
  }
}
