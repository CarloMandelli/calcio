import type { Modalita, Vec3 } from '../comune/tipi'

export type Punto = { x: number; y: number }

/** Design §4: distanze in m, focale e altezze in px a scala 1. */
type Inquadratura = {
  distanza: number
  altezzaVisuale: number
  focale: number
  orizzonteSuolo: number
  altezzaMinima: number
}

const INQUADRATURE: Record<Modalita, Inquadratura> = {
  rigori: { distanza: 5, altezzaVisuale: 1.8, focale: 612, orizzonteSuolo: 220, altezzaMinima: 284 },
  punizioni: { distanza: 9, altezzaVisuale: 3, focale: 940, orizzonteSuolo: 313, altezzaMinima: 340 },
}

/** Larghezza della scena, in px, a scala 1. */
const LARGHEZZA_BASE = 360
const MARGINE_BASE = 16
/** Quota dello spazio in più che resta sotto il pallone. */
const QUOTA_SOTTO = 0.25
/** Ciò che è più vicino di così alla visuale, in m, si ritaglia. */
const PROFONDITA_MINIMA = 1

export type Proiezione = {
  yOrizzonte: number
  /** Distanza dalla visuale lungo il suo asse, in m. */
  profondita(q: Vec3): number
  /** Pixel per metro alla profondità di `q`. */
  scala(q: Vec3): number
  /** Pixel per metro del suolo alla riga `y` dello schermo, sotto l'orizzonte. */
  scalaSuolo(y: number): number
  /** Presuppone un punto davanti alla visuale. */
  proietta(q: Vec3): Punto
  /** Proietta un poligono dopo aver tolto la parte troppo vicina; vuoto se non resta nulla. */
  proiettaPoligono(vertici: readonly Vec3[]): Punto[]
}

/** Visuale dietro al pallone, sulla retta che lo unisce al centro della porta; misure della scena in px CSS. */
export function creaProiezione(modalita: Modalita, partenza: Vec3, larghezza: number, altezza: number): Proiezione {
  const { distanza, altezzaVisuale, focale, orizzonteSuolo, altezzaMinima } = INQUADRATURE[modalita]
  const k = Math.min(larghezza / LARGHEZZA_BASE, altezza / altezzaMinima)
  const f = focale * k
  const margine = MARGINE_BASE * k + QUOTA_SOTTO * (altezza - altezzaMinima * k)
  const yOrizzonte = altezza - orizzonteSuolo * k - margine

  const raggio = Math.hypot(partenza.x, partenza.z)
  const avanti = { x: -partenza.x / raggio, z: -partenza.z / raggio }
  const destra = { x: partenza.z / raggio, z: -partenza.x / raggio }
  const visuale = { x: partenza.x - distanza * avanti.x, z: partenza.z - distanza * avanti.z }

  const profondita = (q: Vec3) => (q.x - visuale.x) * avanti.x + (q.z - visuale.z) * avanti.z
  const scala = (q: Vec3) => f / profondita(q)
  const scalaSuolo = (y: number) => (y - yOrizzonte) / altezzaVisuale
  const proietta = (q: Vec3) => ({
    x: larghezza / 2 + scala(q) * ((q.x - visuale.x) * destra.x + (q.z - visuale.z) * destra.z),
    y: yOrizzonte - scala(q) * (q.y - altezzaVisuale),
  })

  function proiettaPoligono(vertici: readonly Vec3[]): Punto[] {
    const punti: Punto[] = []
    vertici.forEach((a, i) => {
      const b = vertici[(i + 1) % vertici.length]!
      const da = profondita(a) - PROFONDITA_MINIMA
      const db = profondita(b) - PROFONDITA_MINIMA
      if (da >= 0) punti.push(proietta(a))
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db)
        punti.push(proietta({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }))
      }
    })
    return punti
  }

  return { yOrizzonte, profondita, scala, scalaSuolo, proietta, proiettaPoligono }
}
