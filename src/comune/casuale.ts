/** Restituisce a ogni chiamata un valore in [0, 1). */
export type Casuale = () => number

/** Sparge i bit di un intero a 32 bit: seed consecutivi danno sequenze senza legami tra loro. */
function rimescola(seed: number): number {
  let h = (seed ^ 0x9e3779b9) >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}

/** Generatore mulberry32; `seed` è un intero tra 0 e 4294967295. */
export function creaCasuale(seed: number): Casuale {
  let stato = rimescola(seed)
  return () => {
    stato = (stato + 0x6d2b79f5) >>> 0
    let t = Math.imul(stato ^ (stato >>> 15), stato | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
