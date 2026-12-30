import type { Punto } from './proiezione'

/** Un punto della scia sullo schermo, in px, con la mezza larghezza che la scia ha lì. */
export type PuntoNastro = Punto & { meta: number }

export type TrattoNastro = {
  /** Indici, nell'elenco ricevuto, dei punti che il tratto unisce. */
  da: number
  a: number
  /** Il quadrilatero del tratto e, dopo un rimbalzo, il cuneo che lo unisce al precedente. */
  contorni: Punto[][]
}

/** Tra punti più vicini di così, in px, la direzione è casuale. */
const LUNGHEZZA_MINIMA = 1
/** Coseno di 60°: oltre, il cambio di direzione è un rimbalzo. */
const COSENO_RIMBALZO = 0.5

/** La scia come nastro continuo (design §4), dal punto più vecchio al più recente. */
export function nastro(punti: readonly PuntoNastro[]): TrattoNastro[] {
  const tenuti: number[] = []
  punti.forEach((q, i) => {
    const ultimo = punti[tenuti.at(-1) ?? -1]
    if (!ultimo || Math.hypot(q.x - ultimo.x, q.y - ultimo.y) >= LUNGHEZZA_MINIMA) tenuti.push(i)
  })
  const direzioni = tenuti.slice(1).map((a, i) => {
    const [p, q] = [punti[tenuti[i]!]!, punti[a]!]
    return unitario({ x: q.x - p.x, y: q.y - p.y })
  })

  return direzioni.map((d, i) => {
    const [da, a] = [tenuti[i]!, tenuti[i + 1]!]
    const [p, q] = [punti[da]!, punti[a]!]
    const prima = direzioni[i - 1]
    const dopo = direzioni[i + 1]
    const [p1, p2] = lati(p, prima && !eRimbalzo(prima, d) ? media(prima, d) : d)
    const [q1, q2] = lati(q, dopo && !eRimbalzo(d, dopo) ? media(d, dopo) : d)
    const contorni = [[p1, q1, q2, p2]]
    if (prima && eRimbalzo(prima, d)) {
      const esterno = prima.x * d.y - prima.y * d.x > 0 ? 1 : 0
      contorni.push([{ x: p.x, y: p.y }, lati(p, prima)[esterno], lati(p, d)[esterno]])
    }
    return { da, a, contorni }
  })
}

const eRimbalzo = (d1: Punto, d2: Punto) => d1.x * d2.x + d1.y * d2.y < COSENO_RIMBALZO

const unitario = ({ x, y }: Punto): Punto => {
  const lunghezza = Math.hypot(x, y)
  return { x: x / lunghezza, y: y / lunghezza }
}

const media = (d1: Punto, d2: Punto) => unitario({ x: d1.x + d2.x, y: d1.y + d2.y })

/** I due vertici a mezza larghezza dal punto, di traverso alla direzione. */
function lati({ x, y, meta }: PuntoNastro, d: Punto): [Punto, Punto] {
  return [
    { x: x - d.y * meta, y: y + d.x * meta },
    { x: x + d.y * meta, y: y - d.x * meta },
  ]
}
