import { describe, expect, it } from 'vitest'
import { pianificaPortiere, portiereAl } from '../../src/avversari/portiere'
import { leggiSeed, mescola } from '../../src/comune/casuale'
import { lancia } from '../../src/fisica/lancio'
import { statoIniziale } from '../../src/gioco/stato'
import { creaScenario } from '../../src/simulazione/scenario'
import { istantaneaIniziale } from '../../src/simulazione/tiro'

describe('Seed', () => {
  it.each([
    ['0', 0],
    ['42', 42],
    ['4294967295', 4294967295],
    ['4294967296', null],
    ['-1', null],
    ['1.5', null],
    ['1e3', null],
    ['0x10', null],
    [' 7', null],
    ['', null],
    ['abc', null],
    [null, null],
  ])('leggiSeed(%j) è %j', (testo, atteso) => {
    expect(leggiSeed(testo)).toBe(atteso)
  })

  it('mescola è ripetibile e separa tiri e serie vicini', () => {
    expect(mescola(42, 3)).toBe(mescola(42, 3))
    const seed = new Set<number>()
    for (let serie = 0; serie < 100; serie++) {
      for (let indice = 0; indice < 20; indice++) {
        const s = mescola(serie, indice)
        expect(Number.isInteger(s) && s >= 0 && s <= 4294967295).toBe(true)
        seed.add(s)
      }
    }
    expect(seed.size).toBe(2000)
  })
})

describe('D15 stato iniziale', () => {
  it('è un rigore pronto da tirare, con punto al centro', () => {
    expect(statoIniziale(42)).toEqual({
      fase: 'mira',
      modalita: 'rigori',
      seedSerie: 42,
      indice: 0,
      tiro: 1,
      gol: 0,
      esito: null,
      uscita: null,
      comando: { u: 0, v: 0, potenza: 0 },
      scenario: creaScenario('rigori', mescola(42, 0)),
    })
  })

  it('lo stesso seed prepara lo stesso tiro, seed diversi tiri diversi', () => {
    expect(statoIniziale(42).scenario).toEqual(statoIniziale(42).scenario)
    expect(statoIniziale(42).scenario.portiere).not.toEqual(statoIniziale(43).scenario.portiere)
  })

  it('prima del tiro il portiere è dove la simulazione lo fa partire', () => {
    const { scenario } = statoIniziale(42)
    const pallone = lancia('rigori', scenario.partenza, { u: 0.4, v: -0.3, potenza: 0.7 })
    const { portiere, pallone: fermo } = istantaneaIniziale(scenario)
    expect(fermo.posizione).toEqual(scenario.partenza)
    const { centro, capsula } = portiereAl(pianificaPortiere('rigori', scenario.portiere, pallone), 0)
    expect(portiere?.centro).toEqual(centro)
    expect(portiere?.capsula.raggio).toBe(capsula.raggio)
    for (const estremo of ['da', 'a'] as const) {
      expect(portiere?.capsula[estremo].x).toBeCloseTo(capsula[estremo].x, 9)
      expect(portiere?.capsula[estremo].y).toBeCloseTo(capsula[estremo].y, 9)
    }
  })
})
