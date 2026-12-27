import { describe, expect, it } from 'vitest'
import { creaScia } from '../../src/rendering/scia'

const punto = (z: number) => ({ x: 0, y: 1, z })

describe('scia del pallone', () => {
  it('conserva gli ultimi 0,4 s, dal punto più vecchio al più recente', () => {
    const scia = creaScia()
    for (let i = 0; i < 60; i++) {
      scia.invecchia(0.02)
      scia.aggiungi(punto(i))
    }
    const punti = scia.punti()
    expect(punti.at(-1)).toEqual({ posizione: punto(59), eta: 0 })
    expect(punti.map((p) => p.posizione.z)).toEqual(Array.from({ length: punti.length }, (_, i) => 60 - punti.length + i))
    expect(punti[0]!.eta).toBeLessThan(0.4)
    expect(punti[0]!.eta).toBeGreaterThan(0.37)
  })

  it('senza nuovi punti si spegne da sola in 0,4 s, e si può svuotare subito', () => {
    const scia = creaScia()
    scia.aggiungi(punto(1))
    scia.invecchia(0.39)
    expect(scia.punti()).toHaveLength(1)
    scia.invecchia(0.02)
    expect(scia.punti()).toEqual([])
    scia.aggiungi(punto(2))
    scia.svuota()
    expect(scia.punti()).toEqual([])
  })
})
