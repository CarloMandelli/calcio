import { creaCasuale } from '../../src/comune/casuale'
import type { Comando } from '../../src/comune/tipi'
import { IMPATTO_MASSIMO, POTENZA_MINIMA } from '../../src/fisica/costanti'
import { puntoValido } from '../../src/fisica/lancio'
import { potenzaDopo } from '../../src/gioco/potenza'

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

/** Combinazioni fuori griglia (S8.4): punti uniformi nel cerchio valido e potenze uniformi dal 10 al 100%. */
export function comandiFuoriGriglia(quanti: number, seed: number): Comando[] {
  const casuale = creaCasuale(seed)
  return Array.from({ length: quanti }, () => {
    const raggio = IMPATTO_MASSIMO * Math.sqrt(casuale())
    const angolo = 2 * Math.PI * casuale()
    const potenza = POTENZA_MINIMA + (1 - POTENZA_MINIMA) * casuale()
    return { u: raggio * Math.cos(angolo), v: raggio * Math.sin(angolo), potenza }
  })
}

/** Un tiro come lo farebbe un giocatore: punto a due decimali nel cerchio valido, pressione di 200-1199 ms interi. */
export function comandoComeNelGioco(casuale: () => number): Comando {
  const raggio = 0.8 * Math.sqrt(casuale())
  const angolo = 2 * Math.PI * casuale()
  const aDueDecimali = (n: number) => Math.round(100 * n) / 100
  const punto = puntoValido(aDueDecimali(raggio * Math.cos(angolo)), aDueDecimali(raggio * Math.sin(angolo)))
  return { ...punto, potenza: potenzaDopo(200 + Math.floor(1000 * casuale())) }
}
