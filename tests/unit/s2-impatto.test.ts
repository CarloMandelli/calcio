import { describe, expect, it } from 'vitest'
import { PARTENZA_RIGORE } from '../../src/fisica/costanti'
import { lancia, puntoValido } from '../../src/fisica/lancio'
import { volaFinoAllaLinea } from '../supporto/volo'

describe('S2.2 punto valido entro l\'80% del raggio', () => {
  it.each([
    [0, 0],
    [0.3, -0.4],
    [-0.5, 0.6],
    [0.8, 0],
    [0, -0.8],
    [-0.799, 0],
  ])('lascia invariato (%f, %f)', (u, v) => {
    expect(puntoValido(u, v)).toEqual({ u, v })
  })

  it.each([
    [0.801, 0],
    [0, 1],
    [-1, 0],
    [0.7, 0.7],
    [-0.6, 0.9],
    [0.8, -0.8],
    [-3, -4],
  ])('riporta (%f, %f) al punto del bordo più vicino', (u, v) => {
    const p = puntoValido(u, v)
    expect(Math.hypot(p.u, p.v)).toBeCloseTo(0.8, 12)

    // Ricerca esaustiva: nessun punto del bordo è più vicino al tocco.
    const scelta = Math.hypot(u - p.u, v - p.v)
    let minima = Infinity
    for (let i = 0; i < 36000; i++) {
      const a = (i / 36000) * 2 * Math.PI
      minima = Math.min(minima, Math.hypot(u - 0.8 * Math.cos(a), v - 0.8 * Math.sin(a)))
    }
    expect(scelta).toBeLessThanOrEqual(minima + 1e-9)
  })
})

describe('S2.4 direzione verso il centro della porta', () => {
  const potenze = [0.1, 0.55, 1]

  it.each(potenze)('un colpo centrale al %f di potenza arriva al centro, da ogni partenza', (potenza) => {
    for (const x of [-4, 0, 4]) {
      const { arrivo } = volaFinoAllaLinea(lancia('rigori', { ...PARTENZA_RIGORE, x }, { u: 0, v: 0, potenza }))
      expect(Math.abs(arrivo.posizione.x)).toBeLessThan(1e-9)
    }
  })

  it.each(potenze)('al %f di potenza solo lo spostamento laterale del punto devia il tiro di lato', (potenza) => {
    const arrivoX = (u: number, v: number) =>
      volaFinoAllaLinea(lancia('rigori', PARTENZA_RIGORE, { u, v, potenza })).arrivo.posizione.x

    for (const v of [-0.8, -0.4, 0.4, 0.8]) expect(Math.abs(arrivoX(0, v))).toBeLessThan(1e-9)

    const deviazioni = [0.2, 0.4, 0.6, 0.8].map((u) => Math.abs(arrivoX(u, 0)))
    let precedente = 0
    for (const d of deviazioni) {
      expect(d).toBeGreaterThan(precedente + 0.1)
      precedente = d
    }
  })
})
