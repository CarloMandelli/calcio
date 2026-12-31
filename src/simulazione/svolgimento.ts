import type { PianoPortiere } from '../avversari/portiere'
import type { Comando, Vec3 } from '../comune/tipi'
import type { Scenario } from './scenario'
import { creaTiro, type ContattoAvvenuto, type Istantanea, type OpzioniTiro } from './tiro'

/** Un tiro simulato per intero prima di mostrarlo: serve solo al disegno. */
export type Svolgimento = {
  finale: Istantanea
  contatti: readonly ContattoAvvenuto[]
  piano: PianoPortiere | null
  /** Centro del pallone a ogni passo, dalla partenza all'esito. */
  percorso: readonly Vec3[]
}

export function svolgi(s: Scenario, c: Comando, opzioni?: OpzioniTiro): Svolgimento {
  return svolgiTiro(creaTiro(s, c, opzioni))
}

/** Porta a termine un tiro non ancora cominciato. */
export function svolgiTiro(tiro: ReturnType<typeof creaTiro>): Svolgimento {
  const percorso = [tiro.pallone()]
  while (!tiro.finito()) {
    tiro.passo()
    percorso.push(tiro.pallone())
  }
  return { finale: tiro.istantanea(), contatti: tiro.contatti(), piano: tiro.piano, percorso }
}
