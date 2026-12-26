import { estraiPortiere, type SceltePortiere } from '../avversari/portiere'
import { creaCasuale } from '../comune/casuale'
import type { Modalita, Vec3 } from '../comune/tipi'
import { PARTENZA_RIGORE } from '../fisica/costanti'

/** Tutto ciò che è deciso prima del tiro: qui finiscono tutte le estrazioni casuali. */
export type Scenario = { modalita: Modalita; seed: number; partenza: Vec3; portiere: SceltePortiere }

export function creaScenario(modalita: Modalita, seed: number): Scenario {
  const casuale = creaCasuale(seed)
  return { modalita, seed, partenza: { ...PARTENZA_RIGORE }, portiere: estraiPortiere(casuale) }
}
