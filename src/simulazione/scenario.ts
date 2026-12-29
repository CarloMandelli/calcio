import { estraiBarriera, type Barriera } from '../avversari/barriera'
import { estraiPortiere, type SceltePortiere } from '../avversari/portiere'
import { creaCasuale, type Casuale } from '../comune/casuale'
import type { Modalita, Vec3 } from '../comune/tipi'
import { DISTANZA_PUNIZIONE, PARTENZA_RIGORE, RAGGIO_PALLONE, ZONE_PUNIZIONE } from '../fisica/costanti'

export type ScenarioRigore = { modalita: 'rigori'; seed: number; partenza: Vec3; portiere: SceltePortiere }

/** Manca il portiere (#14): per ora si simulano solo i tiri senza. */
export type ScenarioPunizione = { modalita: 'punizioni'; seed: number; partenza: Vec3; barriera: Barriera; portiere: null }

/** Tutto ciò che è deciso prima del tiro: qui finiscono tutte le estrazioni casuali. */
export type Scenario = ScenarioRigore | ScenarioPunizione

/** Con `partenza` il pallone è fermo lì per ogni seed (S8.2); le altre estrazioni non cambiano. */
export function creaScenario(modalita: 'rigori', seed: number, partenza?: Readonly<Vec3>): ScenarioRigore
export function creaScenario(modalita: 'punizioni', seed: number, partenza?: Readonly<Vec3>): ScenarioPunizione
export function creaScenario(modalita: Modalita, seed: number, partenza?: Readonly<Vec3>): Scenario {
  const casuale = creaCasuale(seed)
  if (modalita === 'rigori') {
    return { modalita, seed, partenza: { ...(partenza ?? PARTENZA_RIGORE) }, portiere: estraiPortiere(casuale) }
  }
  // Si estrae anche con una partenza fissa: la barriera usa i valori successivi.
  const estratta = estraiPartenza(casuale)
  const effettiva = { ...(partenza ?? estratta) }
  return { modalita, seed, partenza: effettiva, barriera: estraiBarriera(casuale, effettiva), portiere: null }
}

/** Estrae sempre tre valori, nello stesso ordine: zona, distanza dalla linea, `x`. */
function estraiPartenza(casuale: Casuale): Vec3 {
  const zona = ZONE_PUNIZIONE[Math.floor(casuale() * ZONE_PUNIZIONE.length)]!
  const uniforme = ({ minima, massima }: { minima: number; massima: number }) => minima + (massima - minima) * casuale()
  const z = uniforme(DISTANZA_PUNIZIONE)
  return { x: uniforme(zona), y: RAGGIO_PALLONE, z }
}
