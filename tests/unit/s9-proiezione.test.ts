import { describe, expect, it } from 'vitest'
import { ALTEZZA_PORTA, LARGHEZZA_PORTA, PARTENZA_RIGORE, RAGGIO_PALLONE } from '../../src/fisica/costanti'
import { creaProiezione } from '../../src/rendering/proiezione'

const suolo = (x: number, z: number) => ({ x, y: 0, z })

function attesoEntro(valore: number, atteso: number, tolleranza: number) {
  expect(Math.abs(valore - atteso), `${valore} contro ${atteso}`).toBeLessThanOrEqual(tolleranza)
}

describe('Inquadratura del rigore: tabella di design §4', () => {
  const casi = [
    { larghezza: 360, altezza: 368, orizzonte: 111, traversa: 87, linea: 180, pallone: 331, porta: 280 },
    { larghezza: 390, altezza: 540, orizzonte: 226, traversa: 200, linea: 301, pallone: 465, porta: 303 },
  ]
  it.each(casi)('scena $larghezza × $altezza', ({ larghezza, altezza, orizzonte, traversa, linea, pallone, porta }) => {
    const p = creaProiezione('rigori', PARTENZA_RIGORE, larghezza, altezza)
    attesoEntro(p.yOrizzonte, orizzonte, 2)
    attesoEntro(p.proietta({ x: 0, y: ALTEZZA_PORTA, z: 0 }).y, traversa, 2)
    attesoEntro(p.proietta(suolo(0, 0)).y, linea, 2)
    attesoEntro(p.proietta(suolo(0, PARTENZA_RIGORE.z)).y, pallone, 2)
    const sinistra = p.proietta(suolo(-LARGHEZZA_PORTA / 2, 0)).x
    const destra = p.proietta(suolo(LARGHEZZA_PORTA / 2, 0)).x
    attesoEntro(destra - sinistra, porta, 2)
    attesoEntro((sinistra + destra) / 2, larghezza / 2, 1e-9)
  })

  it('a scala 1 il pallone fermo ha un diametro di 27 px', () => {
    const p = creaProiezione('rigori', PARTENZA_RIGORE, 360, 368)
    attesoEntro(2 * RAGGIO_PALLONE * p.scala(PARTENZA_RIGORE), 27, 0.5)
  })
})

describe('Proiezione', () => {
  it('da una partenza laterale pallone e centro porta restano sulla verticale centrale', () => {
    const partenza = { x: 9, y: RAGGIO_PALLONE, z: 20 }
    const p = creaProiezione('rigori', partenza, 360, 368)
    expect(p.proietta(partenza).x).toBeCloseTo(180, 9)
    expect(p.proietta(suolo(0, 0)).x).toBeCloseTo(180, 9)
    expect(p.profondita(partenza)).toBeCloseTo(5, 9)
    expect(p.profondita(suolo(0, 0))).toBeCloseTo(5 + Math.hypot(9, 20), 9)
    // La destra dello schermo è la destra di chi guarda la porta.
    expect(p.proietta(suolo(1, 0)).x).toBeGreaterThan(180)
  })

  it('ritaglia ciò che sta a meno di 1 m dalla visuale', () => {
    const p = creaProiezione('rigori', PARTENZA_RIGORE, 360, 368)
    // La visuale è a z = 16: il rettangolo le passa sotto e si ferma a z = 15.
    const punti = p.proiettaPoligono([suolo(-1, 10), suolo(1, 10), suolo(1, 20), suolo(-1, 20)])
    const limite = p.proietta(suolo(1, 15))
    expect(punti).toHaveLength(4)
    expect(Math.max(...punti.map(({ y }) => y))).toBeCloseTo(limite.y, 9)
    expect(Math.max(...punti.map(({ x }) => x))).toBeCloseTo(limite.x, 9)
    expect(p.proiettaPoligono([suolo(-1, 17), suolo(1, 17), suolo(0, 20)])).toEqual([])
  })
})
