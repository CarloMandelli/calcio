import { pianificaPortiere, portiereAl, type ArrivoPrevisto, type PianoPortiere, type Zona } from '../../src/avversari/portiere'
import type { Comando } from '../../src/comune/tipi'
import { lancia } from '../../src/fisica/lancio'
import type { Scenario } from '../../src/simulazione/scenario'

/** Il movimento che il portiere decide per quel tiro. `arrivo`, se è già noto, evita di ricalcolarlo a ogni seed. */
export function pianoPer(s: Scenario, c: Comando, arrivo?: ArrivoPrevisto): PianoPortiere {
  return pianificaPortiere(s.modalita, s.portiere, lancia(s.modalita, s.partenza, c), arrivo)
}

/**
 * Zona scelta, letta dal corpo a tuffo finito: chi resta al centro è verticale, chi si tuffa si inclina. Non si guarda
 * l'istantanea finale del tiro, che può arrivare a metà del tuffo.
 */
export function zonaScelta(piano: PianoPortiere): Zona {
  const { da, a } = portiereAl(piano, 10).capsula
  if (Math.abs(a.x - da.x) < 0.1) return 'centro'
  return a.x < da.x ? 'sinistra' : 'destra'
}

/** Arrivo sulla linea di porta senza ostacoli: tra i pali e sotto la traversa, centrale o angolato secondo la spec (S5). */
export function descriviArrivo({ x, y }: { x: number; y: number }) {
  const lontano = Math.abs(x)
  const inPorta = lontano < 3.66 && y < 2.44
  return { centrale: inPorta && lontano <= 1, angolato: inPorta && lontano > 2.5 }
}

/** Zona in cui arriva il pallone (D27). Scritta qui e non importata: è la regola che si prova. */
export function zonaGiusta({ modalita, portiere }: Scenario, x: number): Zona {
  const distanza = modalita === 'punizioni' ? x - portiere.posizione.x : x
  if (Math.abs(distanza) <= 1) return 'centro'
  return distanza < 0 ? 'sinistra' : 'destra'
}
