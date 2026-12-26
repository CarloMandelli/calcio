import type { Comando } from '../../src/comune/tipi'
import { puntoValido } from '../../src/fisica/lancio'

/** Griglia della spec (S8): 9 × 9 punti, riportati nel cerchio valido e senza doppioni, per 10 potenze. */
export function comandiGriglia(): Comando[] {
  const comandi = new Map<string, Comando>()
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++)
      for (let k = 1; k <= 10; k++) {
        const { u, v } = puntoValido(i / 5, j / 5)
        comandi.set(`${u.toFixed(9)} ${v.toFixed(9)} ${k}`, { u, v, potenza: k / 10 })
      }
  return [...comandi.values()]
}
