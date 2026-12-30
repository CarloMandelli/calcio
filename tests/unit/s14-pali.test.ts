import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { istantaneaIniziale } from '../../src/simulazione/tiro'
import { ALTEZZA, disegnaPerFinta, LARGHEZZA } from '../supporto/canvas-finto'
import { PARTENZE } from '../supporto/punizioni'

const v = (x: number, z: number) => ({ x, y: 0, z })
const SCENARI = [
  { nome: 'rigore', scenario: creaScenario('rigori', 0) },
  ...PARTENZE.map(({ zona, partenza }) => ({ nome: `punizione, ${zona}`, scenario: creaScenario('punizioni', 0, partenza) })),
  // Le zone di lato più vicina e più lontana: dalla prima l'ombra è vista quasi di taglio
  ...[v(-12, 18), v(12, 25)].map(({ x, z }) => ({ nome: `punizione da ${x}; ${z}`, scenario: creaScenario('punizioni', 0, { x, y: 0.11, z }) })),
]

beforeEach(() => void vi.stubGlobal('window', { devicePixelRatio: 2 }))
afterEach(() => void vi.unstubAllGlobals())

describe.each(SCENARI)('$nome', ({ scenario }) => {
  const p = creaProiezione(scenario.modalita, scenario.partenza, LARGHEZZA, ALTEZZA)
  const iniziale = istantaneaIniziale(scenario)
  const forme = (esito: 'Palo' | 'Parata' | null = null) => disegnaPerFinta(scenario, { ...iniziale, esito }).forme

  it('S14.2 ogni ombra parte dalla base del palo, va 1,4 m a destra e 1,4 m indietro ed è spessa almeno 1,5 px', () => {
    const ombre = forme().filter((f) => f.colore === '#0A2815')
    expect(ombre).toHaveLength(2)
    for (const [i, { punti, opacita, tipo }] of ombre.entries()) {
      expect({ tipo, opacita, vertici: punti.length }).toEqual({ tipo: 'fondo', opacita: 0.5, vertici: 4 })
      const palo = i === 0 ? -3.72 : 3.72
      const [a1, a2, b2, b1] = punti as [(typeof punti)[0], (typeof punti)[0], (typeof punti)[0], (typeof punti)[0]]
      for (const [x, y, atteso] of [
        [(a1.x + a2.x) / 2, (a1.y + a2.y) / 2, p.proietta(v(palo, 0))],
        [(b1.x + b2.x) / 2, (b1.y + b2.y) / 2, p.proietta(v(palo + 1.4, -1.4))],
      ] as const) {
        expect(x).toBeCloseTo(atteso.x, 6)
        expect(y).toBeCloseTo(atteso.y, 6)
      }
      for (const [q, r] of [[a1, a2], [b1, b2]] as const) {
        const spessore = Math.hypot(q.x - r.x, q.y - r.y)
        expect(spessore).toBeGreaterThanOrEqual(1.5 - 1e-9)
        expect(spessore).toBeLessThan(5)
      }
    }
  })

  it('le ombre dei pali stanno sotto le linee del campo e sono identiche con ogni esito', () => {
    const disegni = forme()
    const ultimaOmbra = disegni.map((f) => f.colore).lastIndexOf('#0A2815')
    const primaLinea = disegni.findIndex((f) => f.tipo === 'fondo' && f.colore === '#FFFFFF')
    expect(ultimaOmbra).toBeLessThan(primaLinea)
    const ombre = (esito: 'Palo' | null) => forme(esito).filter((f) => f.colore === '#0A2815')
    expect(ombre('Palo')).toEqual(ombre(null))
  })

  it.each([
    ['Palo', ['#FFC53D', '#D99A1E', '#A87212']],
    [null, ['#FFFFFF', '#B9C6D3', '#7F8FA1']],
  ] as const)('S14.1 S14.3 S14.4 con esito %s tre fasce, scure a destra e in basso, sull\'asse di sempre', (esito, tinte) => {
    const tratti = forme(esito).filter((f) => f.tipo === 'tratto' && f.spessore < 7 && f.contorni[0]!.length >= 3)
    const [luce, passaggio, ombra] = tinte.map((colore) => tratti.find((f) => f.colore === colore)!) as [(typeof tratti)[0], (typeof tratti)[0], (typeof tratti)[0]]
    const spessore = Math.max(3, 0.12 * p.scala(v(0, 0)))
    expect(luce.spessore).toBeCloseTo(spessore, 9)
    const asse = [v(-3.72, 0), { ...v(-3.72, 0), y: 2.5 }, { ...v(3.72, 0), y: 2.5 }, v(3.72, 0)].map((q) => p.proietta(q))
    luce.punti.forEach((q, i) => expect(Math.hypot(q.x - asse[i]!.x, q.y - asse[i]!.y)).toBeLessThan(1e-6))

    // Quote dello spessore occupate da ciascuna fascia, uguali sui due pali e, dall'alto, sulla traversa
    const quote = ({ contorni, spessore: s }: typeof ombra) => {
      const [sinistro, destro] = contorni
      const scarti = [sinistro![0]!.x - asse[0]!.x, destro![0]!.x - asse[3]!.x, sinistro![2]!.y - asse[2]!.y]
      for (const scarto of scarti) expect(scarto).toBeCloseTo(scarti[0]!, 9)
      return [0.5 + (scarti[0]! - s / 2) / spessore, 0.5 + (scarti[0]! + s / 2) / spessore]
    }
    expect(quote(ombra)[0]).toBeCloseTo(0.8, 9)
    expect(quote(ombra)[1]).toBeCloseTo(1, 9)
    expect(quote(passaggio)[0]).toBeCloseTo(0.68, 9)
    expect(quote(passaggio)[1]).toBeGreaterThanOrEqual(0.8)
  })
})
