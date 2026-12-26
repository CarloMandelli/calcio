import { describe, expect, it } from 'vitest'
import { creaScenario } from '../../src/simulazione/scenario'
import { simulaTiro } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'

describe('S5.5 angoli della porta senza portiere', () => {
  const risultati = comandiGriglia().map((c) => simulaTiro(creaScenario('rigori', 1), c, { portiere: false }))

  // Porta 7,32 × 2,44 m: riquadri di 1 × 1 m.
  it.each([
    { angolo: 'basso a sinistra', lato: -1, minima: 0, massima: 1 },
    { angolo: 'basso a destra', lato: 1, minima: 0, massima: 1 },
    { angolo: 'alto a sinistra', lato: -1, minima: 1.44, massima: 2.44 },
    { angolo: 'alto a destra', lato: 1, minima: 1.44, massima: 2.44 },
  ])('almeno una combinazione segna in $angolo', ({ lato, minima, massima }) => {
    const dentro = risultati.filter(
      ({ esito, arrivo: { x, y } }) =>
        esito === 'Gol' && x * lato >= 2.66 && x * lato <= 3.66 && y >= minima && y <= massima,
    )
    expect(dentro.length).toBeGreaterThan(0)
  })

  it('almeno una combinazione manda fuori', () => {
    expect(risultati.filter((r) => r.esito === 'Fuori').length).toBeGreaterThan(0)
  })
})
