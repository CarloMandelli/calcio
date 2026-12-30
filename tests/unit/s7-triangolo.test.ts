import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { istantaneaIniziale } from '../../src/simulazione/tiro'
import { ALTEZZA, disegnaPerFinta, LARGHEZZA } from '../supporto/canvas-finto'
import { PARTENZE } from '../supporto/punizioni'

beforeEach(() => vi.stubGlobal('window', { devicePixelRatio: 1 }))
afterEach(() => vi.unstubAllGlobals())

it.each(PARTENZE)('S7.8 il triangolo sta dal lato del pallone uscito e sparisce quando rientra: punizione da $zona', ({ partenza }) => {
  const scenario = creaScenario('punizioni', 0, partenza)
  const ferma = istantaneaIniziale(scenario)
  const p = creaProiezione('punizioni', partenza, LARGHEZZA, ALTEZZA)
  const r = Math.hypot(partenza.x, partenza.z)
  /** 12 m davanti a chi calcia, `lato` metri a destra della visuale. */
  const a = (lato: number) => ({ x: (-partenza.x * 12 + partenza.z * lato) / r + partenza.x, y: 1, z: partenza.z - (partenza.z * 12 + partenza.x * lato) / r })
  const triangolo = (lato: number) => disegnaPerFinta(scenario, { ...ferma, pallone: { ...ferma.pallone, posizione: a(lato) } }).triangolo

  for (const lato of [-7, 7]) {
    const { x, y } = p.proietta(a(lato))
    expect(lato < 0 ? x < -10 : x > LARGHEZZA + 10).toBe(true)
    // Largo 16 px, a 8 px dal bordo
    expect(triangolo(lato)!.x).toBe(lato < 0 ? 16 : LARGHEZZA - 16)
    expect(triangolo(lato)!.y).toBeCloseTo(y, 9)
    // Rientrato, anche solo in parte
    expect(triangolo(lato / 2)).toBeNull()
  }
  expect(triangolo(0)).toBeNull()
})
