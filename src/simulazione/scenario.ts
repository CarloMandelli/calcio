import { estraiBarriera, type Barriera } from '../avversari/barriera'
import { DISTANZA_PORTIERE_PUNIZIONI } from '../avversari/parametri'
import { estraiPortiere, type SceltePortiere } from '../avversari/portiere'
import { creaCasuale, type Casuale } from '../comune/casuale'
import type { Modalita, Vec3 } from '../comune/tipi'
import { DISTANZA_PUNIZIONE, PARTENZA_RIGORE, RAGGIO_PALLONE, ZONE_PUNIZIONE } from '../fisica/costanti'

export type ScenarioRigore = { modalita: 'rigori'; seed: number; partenza: Vec3; portiere: SceltePortiere }

export type ScenarioPunizione = { modalita: 'punizioni'; seed: number; partenza: Vec3; barriera: Barriera; portiere: SceltePortiere }

/** Tutto ciò che è deciso prima del tiro: qui finiscono tutte le estrazioni casuali. */
export type Scenario = ScenarioRigore | ScenarioPunizione

/** Con `partenza` il pallone è fermo lì per ogni seed (S8.2); le altre estrazioni non cambiano. */
export function creaScenario(modalita: 'rigori', seed: number, partenza?: Readonly<Vec3>): ScenarioRigore
export function creaScenario(modalita: 'punizioni', seed: number, partenza?: Readonly<Vec3>): ScenarioPunizione
export function creaScenario(modalita: Modalita, seed: number, partenza?: Readonly<Vec3>): Scenario
export function creaScenario(modalita: Modalita, seed: number, partenza?: Readonly<Vec3>): Scenario {
  const casuale = creaCasuale(seed)
  if (modalita === 'rigori') {
    return { modalita, seed, partenza: { ...(partenza ?? PARTENZA_RIGORE) }, portiere: estraiPortiere(casuale) }
  }
  // Si estrae anche con una partenza fissa: la barriera usa i valori successivi.
  const estratta = estraiPartenza(casuale)
  const effettiva = { ...(partenza ?? estratta) }
  const barriera = estraiBarriera(casuale, effettiva)
  // Il portiere copre la metà di porta lasciata libera dalla barriera.
  const xPortiere = -barriera.palo * uniforme(casuale, DISTANZA_PORTIERE_PUNIZIONI)
  return { modalita, seed, partenza: effettiva, barriera, portiere: estraiPortiere(casuale, xPortiere) }
}

function uniforme(casuale: Casuale, { minima, massima }: { minima: number; massima: number }): number {
  return minima + (massima - minima) * casuale()
}

/** Estrae sempre tre valori, nello stesso ordine: zona, distanza dalla linea, `x`. */
function estraiPartenza(casuale: Casuale): Vec3 {
  const zona = ZONE_PUNIZIONE[Math.floor(casuale() * ZONE_PUNIZIONE.length)]!
  const z = uniforme(casuale, DISTANZA_PUNIZIONE)
  return { x: uniforme(casuale, zona), y: RAGGIO_PALLONE, z }
}
