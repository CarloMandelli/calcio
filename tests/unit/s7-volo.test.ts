import { describe, expect, it } from 'vitest'
import type { Comando, Esito } from '../../src/comune/tipi'
import { DT } from '../../src/fisica/costanti'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, creaVolo, simulaTiro, type Istantanea } from '../../src/simulazione/tiro'

const TIRI: { seed: number; comando: Comando }[] = []
for (let seed = 0; seed < 12; seed++) {
  for (const [u, v, potenza] of [
    [0, 0, 0.3],
    [0.5, -0.3, 0.7],
    [-0.6, -0.4, 1],
    [0.55, 0, 0.5],
    [-0.2, -0.75, 0.6],
  ] as const) {
    TIRI.push({ seed, comando: { u, v, potenza } })
  }
}

const RITMI: Record<string, (fotogramma: number) => number> = {
  '60 al secondo': () => 1 / 60,
  '30 al secondo': () => 1 / 30,
  '120 al secondo': () => 1 / 120,
  irregolari: (i) => [0.004, 0.031, 0, 0.0167, 0.09][i % 5]!,
}

describe('S7.3 S4.8 il tiro mostrato è quello di simulaTiro', () => {
  it.each(Object.keys(RITMI))('con fotogrammi %s', (ritmo) => {
    const esiti = new Set<Esito>()
    for (const { seed, comando } of TIRI) {
      const scenario = creaScenario('rigori', seed)
      const volo = creaVolo(creaTiro(scenario, comando))
      let ultima = volo.avanza(0)
      for (let i = 0; ultima.esito === null; i++) ultima = volo.avanza(RITMI[ritmo]!(i))
      const { esito, tempo, arrivo, ultimoContatto, uscita } = ultima
      expect({ esito, tempo, arrivo, ultimoContatto, uscita }).toEqual(simulaTiro(scenario, comando))
      expect(tempo).toBeLessThanOrEqual(6)
      esiti.add(esito!)
      // A tiro finito tutto resta fermo
      expect(volo.avanza(1)).toEqual(ultima)
    }
    expect(esiti.size).toBeGreaterThanOrEqual(3)
  })
})

it('tra un passo e l\'altro pallone e portiere sono sul segmento che unisce le due posizioni', () => {
  const scenario = creaScenario('rigori', 3)
  const comando = { u: 0.5, v: -0.3, potenza: 0.7 }
  const passi: Istantanea[] = []
  const tiro = creaTiro(scenario, comando)
  for (let i = 0; i <= 60; i++) {
    passi.push(tiro.istantanea())
    tiro.passo()
  }
  const volo = creaVolo(creaTiro(scenario, comando))
  const secondi = 0.0071
  const preparazioni = new Set<number>()
  // Il disegno segue la simulazione con un passo di ritardo
  for (let i = 1; i <= 30; i++) {
    const { pallone, portiere } = volo.avanza(secondi)
    const passo = (i * secondi) / DT - 1
    const a = passi[Math.floor(passo)]!
    const b = passi[Math.floor(passo) + 1]!
    const t = passo - Math.floor(passo)
    for (const [letto, da, fino] of [
      [pallone.posizione, a.pallone.posizione, b.pallone.posizione],
      [portiere!.centro, a.portiere!.centro, b.portiere!.centro],
      [portiere!.capsula.a, a.portiere!.capsula.a, b.portiere!.capsula.a],
    ] as const) {
      for (const asse of ['x', 'y', 'z'] as const) {
        expect(letto[asse], `fotogramma ${i}, ${asse}`).toBeCloseTo(da[asse] + (fino[asse] - da[asse]) * t, 9)
      }
    }
    const [posaPrima, posaDopo] = [a.portiere!.posa, b.portiere!.posa]
    expect(portiere!.posa, `fotogramma ${i}, posa`).toBeCloseTo(posaPrima + (posaDopo - posaPrima) * t, 9)
    const [piegaPrima, piegaDopo] = [a.portiere!.preparazione, b.portiere!.preparazione]
    expect(portiere!.preparazione, `fotogramma ${i}, preparazione`).toBeCloseTo(piegaPrima + (piegaDopo - piegaPrima) * t, 9)
    preparazioni.add(portiere!.preparazione)
  }
  expect(preparazioni.size).toBeGreaterThan(5)
})
