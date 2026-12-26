import { mescola } from '../comune/casuale'
import type { Comando, Esito, Modalita } from '../comune/tipi'
import { creaScenario, type Scenario } from '../simulazione/scenario'

export type Fase = 'mira' | 'carica' | 'volo' | 'esito'

export type StatoGioco = {
  fase: Fase
  modalita: Modalita
  seedSerie: number
  /** Numero del tiro, da 1. */
  tiro: number
  gol: number
  esito: Esito | null
  comando: Comando
  /** Il tiro preparato. */
  scenario: Scenario
}

export type EventoGioco = {
  /** Scelta del punto di impatto, già riportato entro la zona valida. */
  tipo: 'punto'
  u: number
  v: number
}

/** Prototipo (D15): si parte da un rigore pronto da tirare. */
export function statoIniziale(seedSerie: number): StatoGioco {
  const modalita = 'rigori'
  return {
    fase: 'mira',
    modalita,
    seedSerie,
    tiro: 1,
    gol: 0,
    esito: null,
    comando: { u: 0, v: 0, potenza: 0 },
    scenario: creaScenario(modalita, mescola(seedSerie, 0)),
  }
}

export function riduci(stato: StatoGioco, evento: EventoGioco): StatoGioco {
  if (stato.fase !== 'mira') return stato
  return { ...stato, comando: { ...stato.comando, u: evento.u, v: evento.v } }
}
