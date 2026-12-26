import type { Modalita, Vec3 } from '../comune/tipi'
import { PARTENZA_RIGORE } from '../fisica/costanti'

/** Tutto ciò che è deciso prima del tiro. Senza portiere né barriera il seed non cambia ancora nulla. */
export type Scenario = { modalita: Modalita; seed: number; partenza: Vec3 }

export function creaScenario(modalita: Modalita, seed: number): Scenario {
  return { modalita, seed, partenza: { ...PARTENZA_RIGORE } }
}
