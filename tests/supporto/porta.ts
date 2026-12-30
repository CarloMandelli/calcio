import type { Page } from '@playwright/test'
import type { Vec3 } from '../../src/comune/tipi'
import { interpola } from '../../src/comune/vettori'
import type { Proiezione, Punto } from '../../src/rendering/proiezione'
import { creaRete } from '../../src/rendering/rete'
import { MISURE } from './misure'
import { contrasto, luminanza, type Pixel } from './prato'
import { riconosciFascia, type FinestraFascia } from './pubblico'

// Misure della porta di S4.1, scritte qui: interne, più il raggio di pali e traversa
export const [META_PORTA, ALTEZZA_PORTA, RAGGIO_PALO] = [3.66, 2.44, 0.06]
export const ASSE = { x: META_PORTA + RAGGIO_PALO, y: ALTEZZA_PORTA + RAGGIO_PALO }
/** Punta delle ombre dei pali rispetto alla base, in m (design §4, "Porta"). */
const PUNTA_OMBRA = 1.4

type Ritaglio = { x: number; y: number; width: number; height: number }
/** La scena prima e dopo il disegno di pali e traversa, e questi ultimi da soli su un fondo trasparente. */
type Copia = 'dietro' | 'pali' | 'soli'
type FinestraPorta = FinestraFascia & { osservaPali: boolean } & Record<Copia, HTMLCanvasElement>
export type Pali = Record<Copia, Pixel> & { ritaglio: Ritaglio }

/**
 * Conserva i pixel attorno alla porta un istante prima e un istante dopo il disegno di pali e traversa, che poi portiere
 * e barriera possono coprire. Va chiamata prima di aprire la pagina; la scena ha densità 2.
 */
export async function osservaPali(page: Page, p: Proiezione) {
  const angoli = [-ASSE.x, ASSE.x].flatMap((x) => [0, ASSE.y].map((y) => p.proietta({ x, y, z: 0 })))
  const [xs, ys] = [angoli.map((q) => q.x), angoli.map((q) => q.y)]
  const [x, y] = [Math.floor(Math.min(...xs) - 12) * 2, Math.floor(Math.min(...ys) - 12) * 2]
  const ritaglio = { x, y, width: Math.ceil(Math.max(...xs) + 12) * 2 - x, height: Math.ceil(Math.max(...ys) + 12) * 2 - y }
  await riconosciFascia(page)
  await page.addInitScript(({ x, y, width, height }) => {
    const finestra = window as FinestraPorta
    finestra.osservaPali = true
    for (const nome of ['dietro', 'pali', 'soli'] as const) {
      finestra[nome] = Object.assign(document.createElement('canvas'), { width, height })
      finestra[nome].getContext('2d', { willReadFrequently: true })
    }
    // Copie, non letture: leggere spesso i pixel della scena fa scrivere un avviso in console
    const copia = (scena: HTMLCanvasElement, nome: Copia) => {
      const ctx = finestra[nome].getContext('2d')!
      ctx.clearRect(0, 0, width, height)
      ctx.drawImage(scena, -x, -y)
    }
    const c = CanvasRenderingContext2D.prototype
    const { beginPath, moveTo, lineTo } = c
    const stroke = c.stroke as (this: CanvasRenderingContext2D) => void
    const [luci, passaggi, ombre] = [['#ffffff', '#ffc53d'], ['#b9c6d3', '#d99a1e'], ['#7f8fa1', '#a87212']]
    /** L'ultimo tracciato, da ripetere sul fondo trasparente. */
    let tracciato: [typeof moveTo, number, number][] = []
    c.beginPath = function () {
      tracciato = []
      beginPath.call(this)
    }
    for (const [nome, vero] of [['moveTo', moveTo], ['lineTo', lineTo]] as const) {
      c[nome] = function (x, y) {
        tracciato.push([vero, x, y])
        vero.call(this, x, y)
      }
    }
    const ripeti = (da: CanvasRenderingContext2D) => {
      const ctx = finestra.soli.getContext('2d')!
      const { a, b, c, d, e, f } = da.getTransform()
      if (luci.includes(String(da.strokeStyle))) {
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.clearRect(0, 0, width, height)
      }
      ctx.setTransform(a, b, c, d, e - x, f - y)
      beginPath.call(ctx)
      for (const [funzione, px, py] of tracciato) funzione.call(ctx, px, py)
      Object.assign(ctx, { strokeStyle: da.strokeStyle, lineWidth: da.lineWidth, lineJoin: da.lineJoin, lineCap: da.lineCap })
      stroke.call(ctx)
    }
    c.stroke = function (this: CanvasRenderingContext2D) {
      // Ridisegnando la fascia del pubblico i pali sono tagliati
      const osserva = finestra.osservaPali && !finestra.fascia && this.canvas.id === 'scena'
      const colore = String(this.strokeStyle)
      if (osserva && luci.includes(colore)) copia(this.canvas, 'dietro')
      stroke.call(this)
      if (osserva && [...luci, ...passaggi, ...ombre].includes(colore)) ripeti(this)
      if (osserva && ombre.includes(colore)) copia(this.canvas, 'pali')
    } as typeof c.stroke
  }, ritaglio)

  return {
    /** Dall'ultimo fotogramma osservato; poi smette di osservare. */
    async leggi(): Promise<Pali> {
      const letti = await page.evaluate(() => {
        const finestra = window as FinestraPorta
        finestra.osservaPali = false
        const testo = (canvas: HTMLCanvasElement) => {
          const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
          let s = ''
          for (let i = 0; i < data.length; i += 32_768) s += String.fromCharCode(...data.subarray(i, i + 32_768))
          return btoa(s)
        }
        return { dietro: testo(finestra.dietro), pali: testo(finestra.pali), soli: testo(finestra.soli) }
      })
      const pixel = (base64: string): Pixel => ({ dati: Buffer.from(base64, 'base64'), larghezza: ritaglio.width, altezza: ritaglio.height })
      return { dietro: pixel(letti.dietro), pali: pixel(letti.pali), soli: pixel(letti.soli), ritaglio }
    },
    riprendi: () => page.evaluate(() => void ((window as FinestraPorta).osservaPali = true)),
  }
}

const mediaDi = (valori: number[]) => valori.reduce((a, b) => a + b, 0) / valori.length

/** Colore della fascia di passaggio, con ogni esito e con "Palo" (design §4). */
const TINTE_PASSAGGIO = [[185, 198, 211], [217, 154, 30]]

type Profilo = {
  /** Quota dello spessore formata da pixel con almeno 3:1 rispetto al fondo accanto. */
  quota: number
  /** Contrasto della fascia in luce con il fondo accanto e quota dello spessore che occupa, contando anche i pixel coperti in parte. */
  contrastoLuce: number
  quotaLuce: number
  /** Distanza in px CSS tra il bordo interno letto e quello della simulazione. */
  bordo: number
  /** Luminanza media della prima metà dello spessore e del suo ultimo sesto, da sinistra o dall'alto. */
  luce: number
  ombra: number
  /** Px CSS coperti. */
  spessore: number
}

/** Luminanza di cielo, tribuna o prato attorno a un punto della scena, su 8 × 8 px CSS come in S12.3: figure, rete e pali non contano. */
export function sfondoDaLetti({ terreno, cima, pubblico, alto }: { terreno: Pixel; cima: number; pubblico: Pixel; alto: number }) {
  return (x: number, y: number) => {
    const valori: number[] = []
    for (let j = Math.floor(y * 2) - 8; j < Math.floor(y * 2) + 8; j++) {
      for (let i = Math.floor(x * 2) - 8; i < Math.floor(x * 2) + 8; i++) {
        const [{ dati, larghezza }, riga] = j >= cima + 1 ? [terreno, j - cima] : [pubblico, Math.min(j, cima - 1) - alto]
        const k = 4 * (riga * larghezza + i)
        valori.push(luminanza(dati[k]!, dati[k + 1]!, dati[k + 2]!))
      }
    }
    return mediaDi(valori)
  }
}

/** Attraversa i due pali e la traversa in molti punti; a densità 2 un pixel è mezzo px CSS. */
export function profiliPali({ dietro, pali, soli, ritaglio }: Pali, p: Proiezione, sfondo: (x: number, y: number) => number): Record<'sinistro' | 'destro' | 'traversa', Profilo[]> {
  const spessore = Math.max(3, 2 * RAGGIO_PALO * p.scala({ x: 0, y: 0, z: 0 }))
  const indice = (x: number, y: number) => 4 * ((y - ritaglio.y) * ritaglio.width + x - ritaglio.x)
  const L = ({ dati }: Pixel, x: number, y: number) => {
    const k = indice(x, y)
    return luminanza(dati[k]!, dati[k + 1]!, dati[k + 2]!)
  }
  const scarto = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i]!)))
  const pixelDi = ({ dati }: Pixel, x: number, y: number) => [...dati.subarray(indice(x, y), indice(x, y) + 3)]
  /** Quanto pali e traversa coprono un pixel, da 0 a 1: la rete accanto, che ha quasi il colore della loro ombra, non conta. */
  const copertura = (x: number, y: number) => soli.dati[indice(x, y) + 3]! / 255

  /** `centro` e `interno` in px CSS; `lungo` cresce da sinistra a destra o dall'alto in basso; `esterno` dice da che parte è fuori. */
  const profilo = (centro: number, interno: number, esterno: -1 | 1, punto: (lungo: number) => [number, number]): Profilo => {
    const [da, a] = [(centro - spessore / 2) * 2, (centro + spessore / 2) * 2]
    const pixel = Array.from({ length: Math.ceil(a) - Math.floor(da) }, (_, i) => Math.floor(da) + i)
    const quanto = (i: number) => Math.min(a, i + 1) - Math.max(da, i)
    // Accanto al palo, dalla parte esterna: il riquadro comincia a 1 px dal bordo
    const accanto = punto(centro * 2 + esterno * (spessore + 2 + 8))
    const fondo = sfondo(accanto[0] / 2, accanto[1] / 2)
    const intorno = Array.from({ length: pixel.length + 4 }, (_, i) => pixel[0]! - 2 + i)
    const coperti = intorno.filter((i) => copertura(...punto(i)) > 0)
    // Dal pixel di confine conta solo la parte coperta
    const [primo, ultimo] = [coperti[0]!, coperti.at(-1)!]
    const bordoLetto = (esterno < 0 ? ultimo + copertura(...punto(ultimo)) : primo + 1 - copertura(...punto(primo))) / 2
    // Un pixel tutto in luce; prima il palo si mescola al fondo, dopo la luce si mescola al passaggio, che sta a 0,74
    const piena = Math.floor(da + 0.4 * (a - da))
    const [chiaro, passaggio] = [pixelDi(pali, ...punto(piena)), pixelDi(pali, ...punto(Math.floor(da + 0.74 * (a - da))))]
    const inLuce = (i: number) => {
      const altro = i < piena ? pixelDi(dietro, ...punto(i)) : TINTE_PASSAGGIO.reduce((x, y) => (scarto(x, passaggio) < scarto(y, passaggio) ? x : y))
      // Il canale in cui i due colori sono più lontani
      const canale = [0, 1, 2].reduce((n, m) => (Math.abs(chiaro[m]! - altro[m]!) > Math.abs(chiaro[n]! - altro[n]!) ? m : n))
      const quota = (pixelDi(pali, ...punto(i))[canale]! - altro[canale]!) / (chiaro[canale]! - altro[canale]!)
      return Math.min(1, Math.max(0, quota))
    }
    const mediaTra = (q1: number, q2: number) => {
      const scelti = pixel.filter((i) => (i + 0.5 - da) / (a - da) >= q1 && (i + 0.5 - da) / (a - da) <= q2)
      return mediaDi(scelti.map((i) => L(pali, ...punto(i))))
    }
    return {
      quota: pixel.filter((i) => contrasto(L(pali, ...punto(i)), fondo) >= 3).reduce((s, i) => s + quanto(i), 0) / (a - da),
      contrastoLuce: contrasto(L(pali, ...punto(piena)), fondo),
      quotaLuce: pixel.reduce((s, i) => s + inLuce(i), 0) / (a - da),
      bordo: Math.abs(bordoLetto - interno),
      luce: mediaTra(0.1, 0.6),
      ombra: mediaTra(0.8, 1),
      spessore: coperti.reduce((s, i) => s + copertura(...punto(i)), 0) / 2,
    }
  }
  const palo = (lato: -1 | 1) =>
    Array.from({ length: 21 }, (_, i) => 0.25 + (i * 2) / 20).map((y) => {
      const [asse, interno] = [p.proietta({ x: lato * ASSE.x, y, z: 0 }), p.proietta({ x: lato * META_PORTA, y, z: 0 })]
      return profilo(asse.x, interno.x, lato, (lungo) => [lungo, Math.floor(asse.y * 2)])
    })
  const traversa = Array.from({ length: 33 }, (_, i) => -3.2 + i * 0.2).map((x) => {
    const [asse, interno] = [p.proietta({ x, y: ASSE.y, z: 0 }), p.proietta({ x, y: ALTEZZA_PORTA, z: 0 })]
    return profilo(asse.y, interno.y, -1, (lungo) => [Math.floor(asse.x * 2), lungo])
  })
  return { sinistro: palo(-1), destro: palo(1), traversa }
}

export type OmbraPalo = {
  /** Contrasto con il prato attorno: medio lungo l'asse, minimo e, per confronto, nella direzione opposta. */
  medio: number
  minimo: number
  opposto: number
  /** Px CSS in perpendicolare all'asse. */
  spessore: number
  /** Px CSS di ombra che si vedono oltre il bordo destro del palo. */
  oltreIlPalo: number
  /** Il canale più scuro della linea di porta davanti all'ombra. */
  linea: number
}

/** Le ombre dei due pali, sul terreno con prato e linee. */
export function misuraOmbre({ terreno, cima }: { terreno: Pixel; cima: number }, p: Proiezione): OmbraPalo[] {
  const L = (x: number, y: number) => {
    const k = 4 * ((Math.floor(y * 2) - cima) * terreno.larghezza + Math.floor(x * 2))
    return luminanza(terreno.dati[k]!, terreno.dati[k + 1]!, terreno.dati[k + 2]!)
  }
  return [-ASSE.x, ASSE.x].map((palo) => {
    const lungo = (t: number, verso = 1): Punto => p.proietta({ x: palo + verso * PUNTA_OMBRA * t, y: 0, z: -PUNTA_OMBRA * t })
    const [base, punta] = [lungo(0), lungo(1)]
    const lunghezza = Math.hypot(punta.x - base.x, punta.y - base.y)
    // Verso l'alto, lontano dalla linea di porta
    const n = { x: (punta.y - base.y) / lunghezza, y: -(punta.x - base.x) / lunghezza }
    const accanto = (q: Punto, d: number) => L(q.x + d * n.x, q.y + d * n.y)
    /** Prato poco sopra l'ombra, dove non ci sono linee. */
    const prato = (q: Punto) => mediaDi([-3, -2, -1, 0, 1, 2, 3].flatMap((dx) => [2, 2.5, 3, 3.5].map((d) => accanto({ x: q.x + dx, y: q.y }, d))))
    // Nei rigori la punta a destra è fuori dall'inquadratura
    const visibili = Math.min(1, (terreno.larghezza / 2 - 6 - base.x) / (punta.x - base.x))
    const istanti = Array.from({ length: 29 }, (_, i) => 0.25 + (i / 28) * (0.95 * visibili - 0.25))
    const contrasti = istanti.map((t) => contrasto(prato(lungo(t)), L(lungo(t).x, lungo(t).y)))
    const opposti = istanti.map((t) => contrasto(prato(lungo(t, -1)), L(lungo(t, -1).x, lungo(t, -1).y)))
    // Quanto scuro c'è in tutto attraversandola, diviso per quanto è scura al centro
    const spessori = istanti.map((t) => {
      const [q, chiaro] = [lungo(t), prato(lungo(t))]
      const sopra = Array.from({ length: 20 }, (_, i) => (chiaro - accanto(q, i / 10 + 0.05)) * 0.1)
      return (2 * sopra.reduce((a, b) => a + b, 0)) / ((chiaro + 0.05) * (1 - 1 / 1.8))
    })
    const bordoPalo = base.x + Math.max(3, 2 * RAGGIO_PALO * p.scala({ x: palo, y: 0, z: 0 })) / 2
    const linea = Array.from({ length: 15 }, (_, i) => p.proietta({ x: palo + (i * PUNTA_OMBRA) / 14, y: 0, z: 0 }))
      .filter(({ x }) => x < terreno.larghezza / 2 - 1)
      .map(({ x, y }) => {
      const k = 4 * ((Math.floor((y + 0.75) * 2) - cima) * terreno.larghezza + Math.floor(x * 2))
      return Math.min(...terreno.dati.subarray(k, k + 3))
    })
    return {
      medio: mediaDi(contrasti),
      minimo: Math.min(...contrasti),
      opposto: mediaDi(opposti),
      spessore: mediaDi(spessori),
      oltreIlPalo: base.x + visibili * (punta.x - base.x) - bordoPalo,
      linea: Math.min(...linea),
    }
  })
}

/** Linee della rete diritta della 1.0.1, nell'ordine in cui il gioco disegna quelle a riposo, con un vertice per maglia. */
export function filiDiritti(): Vec3[][] {
  const [X, Y, P] = [ASSE.x, ASSE.y, 1.5]
  const passi = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n)
  /** Tratti di 1,5, 2,50 e 7,44 m divisi in 5, 9 e 25 parti. */
  const linea = (...vertici: Vec3[]) =>
    vertici.flatMap((b, i) => {
      const a = vertici[i - 1]
      if (!a) return [b]
      const n = a.x !== b.x ? 25 : a.y !== b.y ? 9 : 5
      return Array.from({ length: n }, (_, k) => interpola(a, b, (k + 1) / n))
    })
  return [
    ...passi(25).map((t) => (2 * t - 1) * X).map((x) => linea({ x, y: Y, z: 0 }, { x, y: Y, z: -P }, { x, y: 0, z: -P })),
    ...passi(8).map((t) => t * Y).map((y) => linea({ x: -X, y, z: 0 }, { x: -X, y, z: -P }, { x: X, y, z: -P }, { x: X, y, z: 0 })),
    ...passi(5).map((t) => -t * P).map((z) => linea({ x: -X, y: 0, z }, { x: -X, y: Y, z }, { x: X, y: Y, z }, { x: X, y: 0, z })),
  ]
}

/** #AFC1D4 (design §4, "Porta"). */
const COLORE_RETE = [175, 193, 212]
/** Da questa quota in su la rete, nei rigori, ha dietro gli spettatori e non il parapetto o il prato. */
const RETE_ALTA = 2.05

/**
 * Cerca sulla scena i fili della rete a riposo, dove dovrebbero passare, confrontando ogni pixel con ciò che ha dietro:
 * il pubblico sopra l'orizzonte, il terreno sotto. `visti` sono i punti in cui il colore della rete si riconosce.
 */
export function cercaRete(
  { terreno, scena, cima, pubblico, alto }: { terreno: Pixel; scena: Pixel; cima: number; pubblico: Pixel; alto: number },
  p: Proiezione,
  coperto: (q: Punto) => boolean,
) {
  const vuoto = () => ({ punti: 0, visti: 0 })
  const conto = { bassa: vuoto(), alta: vuoto(), davantiAlPubblico: vuoto() }
  const spessore = Math.max(3, 2 * RAGGIO_PALO * p.scala({ x: 0, y: 0, z: 0 }))
  const vertici = [[-ASSE.x, 0], [-ASSE.x, ASSE.y], [ASSE.x, ASSE.y], [ASSE.x, 0]].map(([x, y]) => p.proietta({ x: x!, y: y!, z: 0 }))
  const suiPali = (q: Punto) =>
    vertici.slice(1).some((b, i) => {
      const a = vertici[i]!
      const [dx, dy] = [b.x - a.x, b.y - a.y]
      const t = Math.min(1, Math.max(0, ((q.x - a.x) * dx + (q.y - a.y) * dy) / (dx * dx + dy * dy)))
      return Math.hypot(q.x - a.x - t * dx, q.y - a.y - t * dy) < spessore / 2 + 1.5
    })
  const leggi = ({ dati, larghezza }: Pixel, i: number, j: number) => [...dati.subarray(4 * (j * larghezza + i), 4 * (j * larghezza + i) + 3)]
  for (const filo of creaRete(MISURE).fili) {
    filo.slice(1).forEach((b, n) => {
      const punto = interpola(filo[n]!, b, 0.5)
      const q = p.proietta(punto)
      const [i, j] = [Math.floor(q.x * 2), Math.floor(q.y * 2)]
      // La riga dell'orizzonte mescola prato e tribuna
      if (i < 0 || i >= scena.larghezza || Math.abs(j - cima) < 2 || suiPali(q) || coperto(q)) return
      const davanti = j < cima
      const fondo = davanti ? leggi(pubblico, i, j - alto) : leggi(terreno, i, j - cima)
      const letto = leggi(scena, i, j)
      // Quanto il pixel va dal fondo verso il colore della rete: 0,60 al centro del filo, meno se coperto in parte
      const [verso, tutto] = [0, 1, 2].reduce(
        ([v, t], c) => [v! + (letto[c]! - fondo[c]!) * (COLORE_RETE[c]! - fondo[c]!), t! + (COLORE_RETE[c]! - fondo[c]!) ** 2],
        [0, 0],
      )
      const visto = verso! / tutto! > 0.25 && verso! / tutto! < 0.7
      const zone = [punto.y >= RETE_ALTA ? conto.alta : conto.bassa]
      if (davanti && punto.y >= RETE_ALTA) zone.push(conto.davantiAlPubblico)
      for (const zona of zone) {
        zona.punti++
        if (visto) zona.visti++
      }
    })
  }
  return conto
}

/** Di quanti px, al massimo, un vertice disegnato si scosta dalla propria linea diritta. */
export function scostamentoDallaGriglia(vertici: readonly Punto[], p: Proiezione): number {
  let massimo = 0
  let i = 0
  for (const filo of filiDiritti()) {
    const diritta = filo.map((q) => p.proietta(q))
    for (const q of vertici.slice(i, i + filo.length)) {
      const distanze = diritta.slice(1).map((b, k) => {
        const a = diritta[k]!
        const [dx, dy] = [b.x - a.x, b.y - a.y]
        const t = Math.min(1, Math.max(0, ((q.x - a.x) * dx + (q.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
        return Math.hypot(q.x - a.x - t * dx, q.y - a.y - t * dy)
      })
      massimo = Math.max(massimo, Math.min(...distanze))
    }
    i += filo.length
  }
  return massimo
}
