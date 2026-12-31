/** Confronto tra figure disegnate e sagome della simulazione (S17.6, S17.7), nel piano della figura. Lunghezze in m. */
export type Punto = { x: number; y: number }
export type Sagoma = { da: Punto; a: Punto; raggio: number }

/** Scritto qui e non importato. */
const RAGGIO_PALLONE = 0.11
const PASSO_COPERTURA = 0.005
const PASSO_VARCHI = 0.01

/** Distanza di `q` dal segmento tra `da` e `a`. */
function distanza(q: Punto, da: Punto, a: Punto): number {
  const [dx, dy] = [a.x - da.x, a.y - da.y]
  const k = Math.min(1, Math.max(0, ((q.x - da.x) * dx + (q.y - da.y) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(q.x - da.x - k * dx, q.y - da.y - k * dy)
}

/** Di quanto un punto sporge dalla sagoma; negativo se è dentro. */
export const oltreLaSagoma = (q: Punto, { da, a, raggio }: Sagoma) => distanza(q, da, a) - raggio

export function dentroIlContorno(q: Punto, contorno: readonly Punto[]): boolean {
  let dentro = false
  contorno.forEach((a, i) => {
    const b = contorno[(i + 1) % contorno.length]!
    if (a.y > q.y !== b.y > q.y && q.x < ((b.x - a.x) * (q.y - a.y)) / (b.y - a.y) + a.x) dentro = !dentro
  })
  return dentro
}

/** Distanza di un punto dalla linea di un contorno, anche da dentro. */
export const dalContorno = (q: Punto, contorno: readonly Punto[]) =>
  Math.min(...contorno.map((a, i) => distanza(q, a, contorno[(i + 1) % contorno.length]!)))

/** I centri dei quadratini di lato `passo`, sopra il prato, che stanno in almeno una sagoma. */
function griglia(sagome: readonly Sagoma[], passo: number): Punto[] {
  const estremi = (asse: 'x' | 'y') => {
    const valori = sagome.flatMap(({ da, a, raggio }) => [da[asse] - raggio, da[asse] + raggio, a[asse] - raggio, a[asse] + raggio])
    return [Math.min(...valori), Math.max(...valori)] as const
  }
  const [sinistra, destra] = estremi('x')
  const [basso, alto] = estremi('y')
  const punti: Punto[] = []
  for (let x = sinistra + passo / 2; x < destra; x += passo)
    for (let y = Math.max(0, basso) + passo / 2; y < alto; y += passo)
      if (sagome.some((s) => oltreLaSagoma({ x, y }, s) <= 0)) punti.push({ x, y })
  return punti
}

/** Quota della sagoma coperta dalla figura, in percentuale. */
export function copertura(sagoma: Sagoma, figura: readonly (readonly Punto[])[]): number {
  const punti = griglia([sagoma], PASSO_COPERTURA)
  return (100 * punti.filter((q) => figura.some((c) => dentroIlContorno(q, c))).length) / punti.length
}

/** Quanto il punto più esterno della figura sporge dalla sagoma: la sagoma è convessa, quindi bastano i vertici. */
export const sporgenza = (sagoma: Sagoma, figura: readonly (readonly Punto[])[]) =>
  Math.max(...figura.flat().map((q) => oltreLaSagoma(q, sagoma)))

/** Dove può stare il centro di un pallone tutto dentro le sagome, e sopra il prato, che non tocca nessuna figura. */
export function varchi(sagome: readonly Sagoma[], figure: readonly (readonly Punto[])[]): Punto[] {
  const bordo = Array.from({ length: 32 }, (_, i) => {
    const angolo = (i / 32) * 2 * Math.PI
    return { x: RAGGIO_PALLONE * Math.cos(angolo), y: RAGGIO_PALLONE * Math.sin(angolo) }
  })
  return griglia(sagome, PASSO_VARCHI).filter(
    (q) =>
      q.y >= RAGGIO_PALLONE &&
      bordo.every(({ x, y }) => sagome.some((s) => oltreLaSagoma({ x: q.x + x, y: q.y + y }, s) <= 0)) &&
      !figure.some((c) => dentroIlContorno(q, c) || dalContorno(q, c) < RAGGIO_PALLONE),
  )
}

type Posa = { capsula: { da: Punto & { z: number }; a: Punto & { z: number }; raggio: number }; posa: number; preparazione: number }

const verticale = (da: number, a: number, raggio: number): Posa['capsula'] => ({ da: { x: 0, y: da, z: 0 }, a: { x: 0, y: a, z: 0 }, raggio })
const inclinata = (angolo: number, y: number, davanti = 1.4): Posa['capsula'] => {
  const punto = (d: number) => ({ x: 1.5 + d * Math.sin(angolo), y: Math.max(0.15, y + d * Math.cos(angolo)), z: 0 })
  return { da: punto(-0.8), a: punto(davanti), raggio: 0.2 }
}

/**
 * Le pose di architettura §2 con la quota che copriva la figura della 1.0.12 e quella minima di S17.7: 5 punti in meno,
 * tranne per chi è rimasto al centro (D62).
 */
export const POSE: (Posa & { nome: string; prima: number; minima: number })[] = [
  { nome: 'in piedi', capsula: verticale(0.15, 1.9, 0.2), posa: 0, preparazione: 0, prima: 96.9, minima: 91.9 },
  { nome: 'piegato', capsula: verticale(0.15, 1.66, 0.2), posa: 0, preparazione: 1, prima: 90.7, minima: 85.7 },
  { nome: 'tuffo a metà posa', capsula: inclinata(0.5, 1, 1.175), posa: 0.5, preparazione: 0.3, prima: 96.7, minima: 91.7 },
  { nome: 'tuffo inclinato', capsula: inclinata(1.05, 1.2), posa: 1, preparazione: 0, prima: 95.5, minima: 90.5 },
  { nome: 'tuffo orizzontale', capsula: inclinata(1.5, 0.9), posa: 1, preparazione: 0, prima: 95.6, minima: 90.6 },
  { nome: 'tuffo raso', capsula: inclinata(1.7, 0.25), posa: 1, preparazione: 0, prima: 96.2, minima: 91.2 },
  { nome: 'al centro a metà movimento', capsula: verticale(0.125, 2.1, 0.25), posa: 0.5, preparazione: 0, prima: 99, minima: 80 },
  { nome: 'al centro a braccia alzate', capsula: verticale(0.1, 2.3, 0.3), posa: 1, preparazione: 0, prima: 95.7, minima: 65 },
]
/** Quota coperta da ogni giocatore della 1.0.12, e minima di S17.7. */
export const GIOCATORE = { prima: 85.6, minima: 80.6 }

/** Quattro giocatori fianco a fianco, visti di fronte. */
export const FILA = [0, 0.5, 1, 1.5].map((x) => ({
  piedi: { x, y: 0, z: 0 },
  sagoma: { da: { x, y: 0.25 }, a: { x, y: 1.55 }, raggio: 0.25 },
}))
