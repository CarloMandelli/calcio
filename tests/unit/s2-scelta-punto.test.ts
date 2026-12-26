import { describe, expect, it } from 'vitest'
import { riduci, statoIniziale, type Fase } from '../../src/gioco/stato'
import { descriviEffetto } from '../../src/rendering/effetto'

describe('riga dell\'effetto (design §5)', () => {
  it.each([
    [0.8, 'Va a sinistra'],
    [0.101, 'Va a sinistra'],
    [0.1, 'Va al centro'],
    [0, 'Va al centro'],
    [-0.1, 'Va al centro'],
    [-0.101, 'Va a destra'],
    [-0.8, 'Va a destra'],
  ])('con u = %f comincia con "%s"', (u, atteso) => {
    expect(descriviEffetto(u, 0)).toBe(`${atteso}, basso`)
  })

  it.each([
    [0.8, 'raso'],
    [0.201, 'raso'],
    [0.2, 'basso'],
    [0, 'basso'],
    [-0.2, 'basso'],
    [-0.201, 'medio'],
    [-0.5, 'medio'],
    [-0.501, 'alto'],
    [-0.8, 'alto'],
  ])('con v = %f finisce con "%s"', (v, atteso) => {
    expect(descriviEffetto(0, v)).toBe(`Va al centro, ${atteso}`)
  })
})

describe('S2.3 scelta del punto', () => {
  it('in mira cambia solo il punto, ogni volta che serve', () => {
    const iniziale = statoIniziale(42)
    const primo = riduci(iniziale, { tipo: 'punto', u: 0.3, v: -0.4 })
    expect(primo).toEqual({ ...iniziale, comando: { u: 0.3, v: -0.4, potenza: 0 } })
    expect(riduci(primo, { tipo: 'punto', u: -0.1, v: 0.2 }).comando).toEqual({ u: -0.1, v: 0.2, potenza: 0 })
    expect(iniziale.comando).toEqual({ u: 0, v: 0, potenza: 0 })
  })

  it.each<Fase>(['carica', 'volo', 'esito'])('in fase %s il punto non cambia', (fase) => {
    const stato = { ...statoIniziale(42), fase }
    expect(riduci(stato, { tipo: 'punto', u: 0.3, v: -0.4 })).toBe(stato)
  })
})
