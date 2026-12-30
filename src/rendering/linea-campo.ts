import type { Proiezione, Punto } from './proiezione'

/**
 * Contorni, da riempire insieme, di una linea a terra parallela alla porta, centrata e lunga `2 · meta`. `lontano` è la
 * `z` del suo bordo lontano, che resta dov'è: ciò che manca allo spessore minimo, in px, va verso chi calcia (design §4).
 */
export function lineaFrontale(p: Proiezione, meta: number, lontano: number, larghezza: number, minimo: number): Punto[][] {
  const [a, b] = p.proiettaPoligono([
    { x: -meta, y: 0, z: lontano },
    { x: meta, y: 0, z: lontano },
  ])
  if (!a || !b) return []
  const vera = p.proiettaPoligono([
    { x: -meta, y: 0, z: lontano },
    { x: meta, y: 0, z: lontano },
    { x: meta, y: 0, z: lontano + larghezza },
    { x: -meta, y: 0, z: lontano + larghezza },
  ])
  // Vista di lato la linea è inclinata: lo spessore si misura di traverso, non in verticale
  const lunghezza = Math.hypot(b.x - a.x, b.y - a.y)
  const giu = { x: (-(b.y - a.y) / lunghezza) * minimo, y: ((b.x - a.x) / lunghezza) * minimo }
  const minima = [a, b, { x: b.x + giu.x, y: b.y + giu.y }, { x: a.x + giu.x, y: a.y + giu.y }]
  return [vera, minima]
}
