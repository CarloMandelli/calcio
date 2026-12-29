import { mescola } from '../comune/casuale'
import type { Comando, Esito, ModalitaGiocabile, Uscita } from '../comune/tipi'
import { creaScenario, type ScenarioRigore } from '../simulazione/scenario'
import { siAnnulla } from './potenza'

export type Fase = 'mira' | 'carica' | 'volo' | 'esito'

export type StatoGioco = {
  fase: Fase
  modalita: ModalitaGiocabile
  seedSerie: number
  /** Quanti tiri sono stati preparati prima di questo: con il seed della serie dà il seed del tiro. */
  indice: number
  /** Numero del tiro, da 1. */
  tiro: number
  gol: number
  esito: Esito | null
  /** Dov'è finito il pallone, solo con esito "Fuori": lo decide la simulazione. */
  uscita: Uscita | null
  comando: Comando
  /** Il tiro preparato. */
  scenario: ScenarioRigore
}

export type EventoGioco =
  /** Scelta del punto di impatto, già riportato entro la zona valida. */
  | { tipo: 'punto'; u: number; v: number }
  /** "Tira" premuto. */
  | { tipo: 'premi' }
  /** La potenza raggiunta mentre "Tira" è premuto. */
  | { tipo: 'potenza'; potenza: number }
  /** "Tira" rilasciato, con il dito sul pulsante oppure no. */
  | { tipo: 'rilascia'; potenza: number; dentro: boolean }
  /** La pressione è finita senza un rilascio. */
  | { tipo: 'interrompi' }
  /** Il tiro è finito. */
  | { tipo: 'concludi'; esito: Esito; uscita: Uscita | null }
  /** "Riprova" toccato. */
  | { tipo: 'riprova' }

/** Prototipo (D15): si parte da un rigore pronto da tirare. */
export function statoIniziale(seedSerie: number): StatoGioco {
  return rigorePronto(seedSerie, 0)
}

function rigorePronto(seedSerie: number, indice: number): StatoGioco {
  const modalita = 'rigori'
  return {
    fase: 'mira',
    modalita,
    seedSerie,
    indice,
    tiro: 1,
    gol: 0,
    esito: null,
    uscita: null,
    comando: { u: 0, v: 0, potenza: 0 },
    scenario: creaScenario(modalita, mescola(seedSerie, indice)),
  }
}

export function riduci(stato: StatoGioco, evento: EventoGioco): StatoGioco {
  switch (evento.tipo) {
    case 'punto':
      if (stato.fase !== 'mira') return stato
      return { ...stato, comando: { ...stato.comando, u: evento.u, v: evento.v } }
    case 'premi':
      return stato.fase === 'mira' ? conPotenza(stato, 'carica', 0) : stato
    case 'potenza':
      return stato.fase === 'carica' ? conPotenza(stato, 'carica', evento.potenza) : stato
    case 'rilascia':
      if (stato.fase !== 'carica') return stato
      return evento.dentro && !siAnnulla(evento.potenza)
        ? conPotenza(stato, 'volo', evento.potenza)
        : conPotenza(stato, 'mira', 0)
    case 'interrompi':
      return stato.fase === 'carica' ? conPotenza(stato, 'mira', 0) : stato
    case 'concludi':
      return stato.fase === 'volo' ? { ...stato, fase: 'esito', esito: evento.esito, uscita: evento.uscita } : stato
    case 'riprova':
      // Prototipo (D15): un nuovo rigore, senza punteggio né serie
      return stato.fase === 'esito' ? rigorePronto(stato.seedSerie, stato.indice + 1) : stato
  }
}

function conPotenza(stato: StatoGioco, fase: Fase, potenza: number): StatoGioco {
  return { ...stato, fase, comando: { ...stato.comando, potenza } }
}
