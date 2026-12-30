import type { Comando } from '../../src/comune/tipi'
import { DT } from '../../src/fisica/costanti'
import { creaFineTiro, DURATA_MOVIMENTO, type FineTiro } from '../../src/rendering/fine-tiro'
import { creaScia, type PuntoScia } from '../../src/rendering/scia'
import type { Scenario } from '../../src/simulazione/scenario'
import { creaTiro, creaVolo, type Istantanea } from '../../src/simulazione/tiro'
import { MISURE } from './misure'

const FOTOGRAMMA = 1 / 60

export type FotogrammaScia = { istantanea: Istantanea; scia: readonly PuntoScia[]; tempoFine: number }

/** I fotogrammi di un tiro a 60 al secondo, con la scia che main.ts passa al disegno, finché si spegne. */
export function fotogrammiScia(scenario: Scenario, comando: Comando): FotogrammaScia[] {
  const volo = creaVolo(creaTiro(scenario, comando))
  const scia = creaScia()
  const fotogrammi: FotogrammaScia[] = []
  let istantanea = volo.avanza(0)
  let movimento: FineTiro | null = null
  let tempo = 0
  scia.aggiungi(istantanea.pallone.posizione)
  do {
    tempo += FOTOGRAMMA
    if (!movimento) {
      istantanea = volo.avanza(FOTOGRAMMA)
      if (istantanea.esito !== null) movimento = creaFineTiro(istantanea, MISURE)
    }
    const tempoFine = Math.max(0, tempo - DT - istantanea.tempo)
    scia.invecchia(FOTOGRAMMA)
    if (!movimento) scia.aggiungi(istantanea.pallone.posizione)
    else if (tempoFine < Math.min(movimento.durata, DURATA_MOVIMENTO)) scia.aggiungi(movimento.posizione(tempoFine))
    fotogrammi.push({ istantanea, scia: [...scia.punti()], tempoFine: movimento ? tempoFine : 0 })
  } while (scia.punti().length > 0)
  return fotogrammi
}
