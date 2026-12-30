import { describe, expect, it } from 'vitest'
import type { Modalita, Vec3 } from '../../src/comune/tipi'
import { lineaFrontale } from '../../src/rendering/linea-campo'
import { creaProiezione, type Punto } from '../../src/rendering/proiezione'

/** Un punto dentro un contorno convesso. */
function dentro(contorno: Punto[], q: Punto): boolean {
  const versi = contorno.map((a, i) => {
    const b = contorno[(i + 1) % contorno.length]!
    return Math.sign((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x))
  })
  return versi.every((s) => s >= 0) || versi.every((s) => s <= 0)
}

const VISTE: { modalita: Modalita; partenza: Vec3 }[] = [
  { modalita: 'rigori', partenza: { x: 0, y: 0.11, z: 11 } },
  { modalita: 'punizioni', partenza: { x: -12, y: 0.11, z: 25 } },
  { modalita: 'punizioni', partenza: { x: 12, y: 0.11, z: 25 } },
  { modalita: 'punizioni', partenza: { x: 0, y: 0.11, z: 18 } },
]
// Misure scritte qui: metà lunghezza, bordo lontano e spessore minimo in px
const LINEE = [
  { nome: 'linea di porta', meta: 200, lontano: 0, minimo: 1.5 },
  { nome: 'area piccola', meta: 9.16, lontano: 5.38, minimo: 1 },
  { nome: 'area di rigore', meta: 20.16, lontano: 16.38, minimo: 1 },
]

describe.each(VISTE)('Spessore delle linee a 320 × 568, $modalita da ($partenza.x; $partenza.z): design §4', ({ modalita, partenza }) => {
  const p = creaProiezione(modalita, partenza, 320, 320)

  it.each(LINEE)('$nome: almeno $minimo px, verso chi calcia; il bordo lontano resta dov\'è', ({ meta, lontano, minimo, nome }) => {
    const contorni = lineaFrontale(p, meta, lontano, 0.12, minimo)
    let visti = 0
    for (let i = 0; i <= 400; i++) {
      const q = { x: -meta + (2 * meta * i) / 400, y: 0, z: lontano }
      if (p.profondita(q) < 1) continue
      const [a, vicino] = [p.proietta(q), p.proietta({ ...q, x: q.x + 0.01 })]
      if (a.x < 0 || a.x > 320 || a.y < 0 || a.y > 320) continue
      visti++
      const l = Math.hypot(vicino.x - a.x, vicino.y - a.y)
      // Di traverso alla linea, verso il basso dello schermo
      const verso = { x: -(vicino.y - a.y) / l, y: (vicino.x - a.x) / l }
      const coperto = (d: number) => contorni.some((c) => dentro(c, { x: a.x + verso.x * d, y: a.y + verso.y * d }))
      // Alle estremità la striscia finisce di netto
      if (i === 0 || i === 400) continue
      for (const d of [0.01, minimo / 2, minimo - 0.01]) expect(coperto(d), `${d} px sotto, x ${q.x}`).toBe(true)
      for (const d of [-0.01, -0.5]) expect(coperto(d), `${-d} px sopra, x ${q.x}`).toBe(false)
      // Dove basta lo spessore vero, 0,12 m, non si aggiunge nulla
      const vero = p.proietta({ ...q, z: lontano + 0.12 })
      const spessore = (vero.x - a.x) * verso.x + (vero.y - a.y) * verso.y
      expect(coperto(Math.max(spessore, minimo) + 0.05), `troppo spessa, x ${q.x}`).toBe(false)
    }
    // Nel rigore il limite dell'area è dietro la visuale
    if (modalita === 'rigori' && nome === 'area di rigore') expect({ visti, contorni }).toEqual({ visti: 0, contorni: [] })
    else expect(visti).toBeGreaterThan(5)
  })
})
