import type { Vec3 } from '../../src/comune/tipi'
import { avanza, type Pallone } from '../../src/fisica/pallone'

export const PASSO = 1 / 240

export type Volo = {
  /** Posizioni a ogni passo, dalla partenza al primo passo oltre la linea. */
  traiettoria: Vec3[]
  /** Stato interpolato quando il centro del pallone è sulla linea di porta (z = 0). */
  arrivo: { posizione: Vec3; velocita: number; tempo: number }
}

/** Fa volare il pallone, senza terreno né ostacoli, fino alla linea di porta. */
export function volaFinoAllaLinea(p: Pallone, opzioni?: { aria: boolean }): Volo {
  const traiettoria = [{ ...p.posizione }]
  for (let passo = 1; passo * PASSO <= 5; passo++) {
    const prima = { ...p.posizione }
    const velocitaPrima = Math.hypot(p.velocita.x, p.velocita.y, p.velocita.z)
    avanza(p, PASSO, opzioni)
    const dopo = { ...p.posizione }
    traiettoria.push(dopo)
    if (dopo.z <= 0) {
      const f = prima.z / (prima.z - dopo.z)
      const velocitaDopo = Math.hypot(p.velocita.x, p.velocita.y, p.velocita.z)
      return {
        traiettoria,
        arrivo: {
          posizione: { x: prima.x + (dopo.x - prima.x) * f, y: prima.y + (dopo.y - prima.y) * f, z: 0 },
          velocita: velocitaPrima + (velocitaDopo - velocitaPrima) * f,
          tempo: (passo - 1 + f) * PASSO,
        },
      }
    }
  }
  throw new Error('Il pallone non raggiunge la linea di porta entro 5 s')
}
