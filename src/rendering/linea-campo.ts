import type { Proiezione, Punto } from './proiezione'

/**
 * Contorni, da riempire insieme, di una linea a terra parallela alla porta, centrata e lunga `2 · meta`. `lontano` è la
 * `z` del suo bordo lontano, che resta dov'è: ciò che manca allo spessore minimo, in px, va verso chi calcia (design §4).
 */
export function lineaFrontale(p: Proiezione, meta: number, lontano: number, larghezza: number, minimo: number): Punto[][] {
  const lungo = (z: number) => [{ x: -meta, y: 0, z }, { x: meta, y: 0, z }]
  const [a, b] = p.proiettaPoligono(lungo(lontano))
  const [c, d] = p.proiettaPoligono(lungo(lontano + larghezza))
  if (!a || !b || !c || !d) return []
  // Vista di lato la linea è inclinata: lo spessore si misura di traverso, non in verticale
  const lunghezza = Math.hypot(b.x - a.x, b.y - a.y)
  const giu = { x: -(b.y - a.y) / lunghezza, y: (b.x - a.x) / lunghezza }
  const spessori = [c, d].map((q) => (q.x - a.x) * giu.x + (q.y - a.y) * giu.y)

  const vera = p.proiettaPoligono([...lungo(lontano), ...lungo(lontano + larghezza).reverse()])
  const scarto = { x: giu.x * minimo, y: giu.y * minimo }
  const minima = [a, b, { x: b.x + scarto.x, y: b.y + scarto.y }, { x: a.x + scarto.x, y: a.y + scarto.y }]
  // Un contorno solo quando basta: due bordi sovrapposti risulterebbero più marcati
  if (spessori.every((s) => s >= minimo)) return [vera]
  if (spessori.every((s) => s <= minimo)) return [minima]
  // Vista di lato può bastare solo dalla parte vicina
  return [vera, minima]
}
