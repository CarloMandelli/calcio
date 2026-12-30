import type { Vec3 } from '../../src/comune/tipi'
import { sommaScalata } from '../../src/comune/vettori'
import { creaRete, type Tocco } from '../../src/rendering/rete'
import { MISURE } from './misure'

const rete = creaRete(MISURE)
/** Scatola diritta della 1.0.1, scritta qui: assi di pali e traversa e profondità. */
export const [X, Y, P] = [3.72, 2.5, 1.5]
const PASSO = 0.1
/** Più lontano di così dal pallone, in m, la superficie non si guarda. */
const INTORNO = 1.1

/** Valori da `da` ad `a`, a circa 0,1 m l'uno dall'altro, estremi compresi. */
export const quote = (da: number, a: number) => {
  const n = Math.round(Math.abs(a - da) / PASSO)
  return Array.from({ length: n + 1 }, (_, i) => da + ((a - da) * i) / n)
}

/** Fianchi, tetto e fondo a riposo, ognuno come griglia di punti: gli spigoli sono in comune. */
const SUPERFICI: Vec3[][][] = [
  ...[-X, X].map((x) => quote(0, Y).map((y) => quote(0, -P).map((z) => ({ x, y, z })))),
  quote(-X, X).map((x) => quote(0, -P).map((z) => ({ x, y: Y, z }))),
  quote(-X, X).map((x) => quote(0, Y).map((y) => ({ x, y, z: -P }))),
].map((griglia) => griglia.map((riga) => riga.map(rete.riposo)))

export type Spazi = { fianco: number; tetto: number; fondo: number }

/**
 * Metri dal centro `q` del pallone alla rete com'è `t` secondi dopo l'esito, di lato, in alto e dietro. Negativi se di là
 * la rete non c'è, cioè se il centro ne è uscito: allora dicono di quanto. La rete è una superficie continua, senza buchi
 * nemmeno negli angoli, dove ogni lato finisce sul successivo.
 */
export function spaziNellaRete(q: Vec3, tocchi: readonly Tocco[], t: number): Spazi {
  const attivi = tocchi.filter((tocco) => rete.spinta(tocco, t) > 0)
  const triangoli: [Vec3, Vec3, Vec3][] = []
  for (const griglia of SUPERFICI) {
    const mossa = griglia.map((riga) =>
      riga.map((r) => {
        if (Math.abs(r.x - q.x) > INTORNO || Math.abs(r.y - q.y) > INTORNO || Math.abs(r.z - q.z) > INTORNO) return null
        return attivi.length > 0 ? sommaScalata(r, rete.spostamento(r, attivi, t), 1) : r
      }),
    )
    for (let i = 1; i < mossa.length; i++) {
      for (let j = 1; j < mossa[i]!.length; j++) {
        const [a, b, c, d] = [mossa[i - 1]![j - 1]!, mossa[i]![j - 1]!, mossa[i]![j]!, mossa[i - 1]![j]!]
        if (a && b && c && d) triangoli.push([a, b, c], [a, c, d])
      }
    }
  }
  /** Lungo la retta che passa per il pallone parallela a `asse`: distanze dalla rete, positive nel verso dato. */
  const distanza = (asse: 'x' | 'y' | 'z', verso: number) => {
    const [u, v] = (['x', 'y', 'z'] as const).filter((n) => n !== asse) as ['x' | 'y' | 'z', 'x' | 'y' | 'z']
    let [davanti, dietro] = [Infinity, -Infinity]
    for (const [a, b, c] of triangoli) {
      const area = (b[u] - a[u]) * (c[v] - a[v]) - (c[u] - a[u]) * (b[v] - a[v])
      if (Math.abs(area) < 1e-12) continue
      const kb = ((q[u] - a[u]) * (c[v] - a[v]) - (c[u] - a[u]) * (q[v] - a[v])) / area
      const kc = ((b[u] - a[u]) * (q[v] - a[v]) - (q[u] - a[u]) * (b[v] - a[v])) / area
      if (kb < -1e-9 || kc < -1e-9 || kb + kc > 1 + 1e-9) continue
      const s = verso * (a[asse] + kb * (b[asse] - a[asse]) + kc * (c[asse] - a[asse]) - q[asse])
      if (s > 0) davanti = Math.min(davanti, s)
      else dietro = Math.max(dietro, s)
    }
    return davanti < Infinity ? davanti : dietro
  }
  // Vicino al centro della porta i fianchi sono fuori dall'intorno: di lato non c'è nulla da controllare
  const versoLato = Math.sign(q.x) || 1
  const lontano = X - Math.abs(q.x) > INTORNO - 0.2
  return {
    fianco: lontano ? INTORNO - 0.2 : distanza('x', versoLato),
    tetto: Y - q.y > INTORNO - 0.4 ? INTORNO - 0.4 : distanza('y', 1),
    fondo: P + q.z > INTORNO - 0.4 ? INTORNO - 0.4 : distanza('z', -1),
  }
}
